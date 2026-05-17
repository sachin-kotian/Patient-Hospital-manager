import { useState } from "react";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { useListDoctors, useCreateDoctor, useUpdateDoctor, useDeleteDoctor, getListDoctorsQueryKey } from "@workspace/api-client-react";
import type { Doctor } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, Search, Edit, Trash2, Stethoscope, Phone, Mail, Clock, Award } from "lucide-react";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const doctorSchema = z.object({
  name: z.string().min(2, "Name required"),
  specialization: z.string().min(2, "Specialization required"),
  qualification: z.string().min(2, "Qualification required"),
  experience: z.coerce.number().min(0).max(60),
  phone: z.string().min(7, "Phone required"),
  email: z.string().email("Invalid email"),
  workingHours: z.string().min(2, "Working hours required"),
  available: z.boolean().optional(),
});
type DoctorForm = z.infer<typeof doctorSchema>;

function DoctorFormDialog({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: Doctor }) {
  const qc = useQueryClient();
  const createMutation = useCreateDoctor();
  const updateMutation = useUpdateDoctor();

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<DoctorForm>({
    resolver: zodResolver(doctorSchema),
    defaultValues: initial ? {
      name: initial.name,
      specialization: initial.specialization,
      qualification: initial.qualification,
      experience: initial.experience,
      phone: initial.phone,
      email: initial.email,
      workingHours: initial.workingHours,
      available: initial.available,
    } : { available: true },
  });

  const onSubmit = async (data: DoctorForm) => {
    try {
      if (initial) {
        await updateMutation.mutateAsync({ id: initial.id, data });
        toast.success("Doctor updated successfully");
      } else {
        await createMutation.mutateAsync({ data });
        toast.success("Doctor added successfully");
      }
      qc.invalidateQueries({ queryKey: getListDoctorsQueryKey() });
      onClose();
      reset();
    } catch {
      toast.error("Failed to save doctor");
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { onClose(); reset(); } }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit Doctor" : "Add New Doctor"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-1">
              <Label>Full Name</Label>
              <Input placeholder="Dr. Jane Smith" {...register("name")} />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Specialization</Label>
              <Input placeholder="Cardiology" {...register("specialization")} />
              {errors.specialization && <p className="text-xs text-destructive">{errors.specialization.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Qualification</Label>
              <Input placeholder="MD, FACC" {...register("qualification")} />
              {errors.qualification && <p className="text-xs text-destructive">{errors.qualification.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Experience (years)</Label>
              <Input type="number" placeholder="10" {...register("experience")} />
              {errors.experience && <p className="text-xs text-destructive">{errors.experience.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Phone</Label>
              <Input placeholder="+1-555-1001" {...register("phone")} />
              {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input type="email" placeholder="doctor@hospital.com" {...register("email")} />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Working Hours</Label>
              <Input placeholder="Mon-Fri 8AM-4PM" {...register("workingHours")} />
              {errors.workingHours && <p className="text-xs text-destructive">{errors.workingHours.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Availability</Label>
              <Controller name="available" control={control} render={({ field }) => (
                <div className="flex items-center gap-3 h-10">
                  <Switch checked={field.value ?? true} onCheckedChange={field.onChange} />
                  <span className="text-sm text-muted-foreground">{field.value ? "Available" : "Unavailable"}</span>
                </div>
              )} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => { onClose(); reset(); }}>Cancel</Button>
            <Button type="submit" disabled={isPending}>{isPending ? "Saving..." : initial ? "Update Doctor" : "Add Doctor"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function DoctorsPage() {
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editDoctor, setEditDoctor] = useState<Doctor | undefined>();
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const qc = useQueryClient();
  const deleteMutation = useDeleteDoctor();

  const { data: doctors, isLoading } = useListDoctors({ search: search || undefined }, {
    query: { queryKey: getListDoctorsQueryKey({ search: search || undefined }) },
  });

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteMutation.mutateAsync({ id: deleteId });
      toast.success("Doctor removed");
      qc.invalidateQueries({ queryKey: getListDoctorsQueryKey() });
    } catch {
      toast.error("Failed to delete doctor");
    }
    setDeleteId(null);
  };

  return (
    <DashboardLayout title="Doctors">
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input type="search" placeholder="Search doctors..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Button onClick={() => { setEditDoctor(undefined); setDialogOpen(true); }}>
            <Plus className="h-4 w-4 mr-2" />Add Doctor
          </Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {(doctors ?? []).map((d) => (
              <div key={d.id} className="rounded-xl border bg-card p-5 flex flex-col gap-4 hover:shadow-sm transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-lg flex-shrink-0">
                      {d.name.split(" ").slice(-1)[0]?.charAt(0)}
                    </div>
                    <div>
                      <div className="font-semibold">{d.name}</div>
                      <div className="text-sm text-primary font-medium">{d.specialization}</div>
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${d.available ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-gray-50 text-gray-500 border-gray-200"}`}>
                    {d.available ? "Available" : "Unavailable"}
                  </span>
                </div>
                <div className="space-y-1.5 text-xs text-muted-foreground">
                  <div className="flex items-center gap-2"><Award size={12} /><span>{d.qualification} • {d.experience} yrs exp</span></div>
                  <div className="flex items-center gap-2"><Phone size={12} /><span>{d.phone}</span></div>
                  <div className="flex items-center gap-2"><Mail size={12} /><span>{d.email}</span></div>
                  <div className="flex items-center gap-2"><Clock size={12} /><span>{d.workingHours}</span></div>
                </div>
                <div className="flex gap-2 pt-1 border-t">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => { setEditDoctor(d); setDialogOpen(true); }}>
                    <Edit size={13} className="mr-1.5" />Edit
                  </Button>
                  <Button variant="outline" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20" onClick={() => setDeleteId(d.id)}>
                    <Trash2 size={13} />
                  </Button>
                </div>
              </div>
            ))}
            {(!doctors || doctors.length === 0) && (
              <div className="col-span-3 py-12 text-center text-muted-foreground">
                <Stethoscope className="mx-auto mb-2 h-8 w-8 opacity-30" />
                {search ? "No doctors match your search" : "No doctors added yet"}
              </div>
            )}
          </div>
        )}
      </div>

      <DoctorFormDialog open={dialogOpen} onClose={() => setDialogOpen(false)} initial={editDoctor} />

      <AlertDialog open={deleteId !== null} onOpenChange={(o) => { if (!o) setDeleteId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Doctor</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove this doctor from the system.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
