import { useState } from "react";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { useListPatients, useCreatePatient, useUpdatePatient, useDeletePatient, getListPatientsQueryKey } from "@workspace/api-client-react";
import type { Patient } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, Search, Edit, Trash2, User, Phone, Mail, MapPin, Droplets } from "lucide-react";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const patientSchema = z.object({
  fullName: z.string().min(2, "Name required"),
  age: z.coerce.number().min(0).max(150),
  gender: z.enum(["male", "female", "other"]),
  phone: z.string().min(7, "Phone required"),
  email: z.string().email("Invalid email"),
  address: z.string().min(5, "Address required"),
  bloodGroup: z.string().min(1, "Blood group required"),
  dateOfBirth: z.string().min(1, "Date of birth required"),
  medicalHistory: z.string().optional(),
  emergencyContact: z.string().optional(),
});
type PatientForm = z.infer<typeof patientSchema>;

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

function PatientFormDialog({
  open, onClose, initial,
}: {
  open: boolean;
  onClose: () => void;
  initial?: Patient;
}) {
  const qc = useQueryClient();
  const createMutation = useCreatePatient();
  const updateMutation = useUpdatePatient();

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<PatientForm>({
    resolver: zodResolver(patientSchema),
    defaultValues: initial ? {
      fullName: initial.fullName,
      age: initial.age,
      gender: initial.gender as "male" | "female" | "other",
      phone: initial.phone,
      email: initial.email,
      address: initial.address,
      bloodGroup: initial.bloodGroup,
      dateOfBirth: initial.dateOfBirth,
      medicalHistory: initial.medicalHistory ?? "",
      emergencyContact: initial.emergencyContact ?? "",
    } : { gender: "male" },
  });

  const onSubmit = async (data: PatientForm) => {
    try {
      if (initial) {
        await updateMutation.mutateAsync({ id: initial.id, data });
        toast.success("Patient updated successfully");
      } else {
        await createMutation.mutateAsync({ data });
        toast.success("Patient registered successfully");
      }
      qc.invalidateQueries({ queryKey: getListPatientsQueryKey() });
      onClose();
      reset();
    } catch {
      toast.error("Failed to save patient");
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { onClose(); reset(); } }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit Patient" : "Register New Patient"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-1">
              <Label>Full Name</Label>
              <Input placeholder="John Smith" {...register("fullName")} />
              {errors.fullName && <p className="text-xs text-destructive">{errors.fullName.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Age</Label>
              <Input type="number" placeholder="35" {...register("age")} />
              {errors.age && <p className="text-xs text-destructive">{errors.age.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Gender</Label>
              <Controller name="gender" control={control} render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              )} />
            </div>
            <div className="space-y-1">
              <Label>Phone</Label>
              <Input placeholder="+1-555-0100" {...register("phone")} />
              {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input type="email" placeholder="patient@email.com" {...register("email")} />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Date of Birth</Label>
              <Input type="date" {...register("dateOfBirth")} />
              {errors.dateOfBirth && <p className="text-xs text-destructive">{errors.dateOfBirth.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Blood Group</Label>
              <Controller name="bloodGroup" control={control} render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger><SelectValue placeholder="Select blood group" /></SelectTrigger>
                  <SelectContent>
                    {bloodGroups.map((bg) => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}
                  </SelectContent>
                </Select>
              )} />
              {errors.bloodGroup && <p className="text-xs text-destructive">{errors.bloodGroup.message}</p>}
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Address</Label>
              <Input placeholder="123 Main St, City, State" {...register("address")} />
              {errors.address && <p className="text-xs text-destructive">{errors.address.message}</p>}
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Medical History</Label>
              <Textarea placeholder="Previous conditions, allergies, etc." rows={3} {...register("medicalHistory")} />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Emergency Contact</Label>
              <Input placeholder="Jane Smith: +1-555-0101" {...register("emergencyContact")} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => { onClose(); reset(); }}>Cancel</Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : initial ? "Update Patient" : "Register Patient"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function PatientsPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editPatient, setEditPatient] = useState<Patient | undefined>();
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const qc = useQueryClient();
  const deleteMutation = useDeletePatient();

  const { data, isLoading } = useListPatients({ search: search || undefined, page, limit: 15 }, {
    query: { queryKey: getListPatientsQueryKey({ search: search || undefined, page, limit: 15 }) },
  });

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteMutation.mutateAsync({ id: deleteId });
      toast.success("Patient deleted");
      qc.invalidateQueries({ queryKey: getListPatientsQueryKey() });
    } catch {
      toast.error("Failed to delete patient");
    }
    setDeleteId(null);
  };

  return (
    <DashboardLayout title="Patients">
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search patients..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9"
            />
          </div>
          <Button onClick={() => { setEditPatient(undefined); setDialogOpen(true); }}>
            <Plus className="h-4 w-4 mr-2" />Register Patient
          </Button>
        </div>

        <div className="rounded-xl border bg-card overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-3">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/40 border-b">
                    <th className="px-5 py-3 text-left text-muted-foreground font-medium">Patient</th>
                    <th className="px-5 py-3 text-left text-muted-foreground font-medium">Contact</th>
                    <th className="px-5 py-3 text-left text-muted-foreground font-medium">Blood</th>
                    <th className="px-5 py-3 text-left text-muted-foreground font-medium">Gender</th>
                    <th className="px-5 py-3 text-left text-muted-foreground font-medium">Registered</th>
                    <th className="px-5 py-3 text-right text-muted-foreground font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(data?.patients ?? []).map((p) => (
                    <tr key={p.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm flex-shrink-0">
                            {p.fullName.charAt(0)}
                          </div>
                          <div>
                            <div className="font-medium">{p.fullName}</div>
                            <div className="text-xs text-muted-foreground">Age {p.age}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="text-xs space-y-0.5">
                          <div className="flex items-center gap-1.5 text-muted-foreground"><Phone size={11} />{p.phone}</div>
                          <div className="flex items-center gap-1.5 text-muted-foreground"><Mail size={11} />{p.email}</div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                          <Droplets size={10} />{p.bloodGroup}
                        </span>
                      </td>
                      <td className="px-5 py-3 capitalize text-muted-foreground">{p.gender}</td>
                      <td className="px-5 py-3 text-muted-foreground">{new Date(p.registrationDate).toLocaleDateString()}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => { setEditPatient(p); setDialogOpen(true); }}>
                            <Edit size={14} />
                          </Button>
                          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => setDeleteId(p.id)}>
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {(!data?.patients || data.patients.length === 0) && (
                    <tr><td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">
                      <User className="mx-auto mb-2 h-8 w-8 opacity-30" />
                      {search ? "No patients match your search" : "No patients registered yet"}
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
          {data && data.total > 15 && (
            <div className="flex items-center justify-between px-5 py-3 border-t bg-muted/20 text-sm">
              <span className="text-muted-foreground">Showing {Math.min((page - 1) * 15 + 1, data.total)}–{Math.min(page * 15, data.total)} of {data.total}</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
                <Button variant="outline" size="sm" disabled={page * 15 >= data.total} onClick={() => setPage(p => p + 1)}>Next</Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <PatientFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        initial={editPatient}
      />

      <AlertDialog open={deleteId !== null} onOpenChange={(o) => { if (!o) setDeleteId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Patient</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove the patient and all their associated records. This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
