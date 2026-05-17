import { useState } from "react";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import {
  useListAppointments, useCreateAppointment, useUpdateAppointment, useDeleteAppointment,
  useListPatients, useListDoctors,
  getListAppointmentsQueryKey, getListPatientsQueryKey, getListDoctorsQueryKey
} from "@workspace/api-client-react";
import type { Appointment } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, Search, Edit, Trash2, Calendar } from "lucide-react";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const aptSchema = z.object({
  patientId: z.coerce.number().min(1, "Patient required"),
  doctorId: z.coerce.number().min(1, "Doctor required"),
  date: z.string().min(1, "Date required"),
  time: z.string().min(1, "Time required"),
  status: z.enum(["scheduled", "completed", "cancelled", "no-show"]),
  notes: z.string().optional(),
});
type AptForm = z.infer<typeof aptSchema>;

const statusColors: Record<string, string> = {
  scheduled: "bg-blue-50 text-blue-700 border-blue-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  "no-show": "bg-orange-50 text-orange-700 border-orange-200",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${statusColors[status] || "bg-gray-50 text-gray-600 border-gray-200"}`}>
      {status}
    </span>
  );
}

function AppointmentFormDialog({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: Appointment }) {
  const qc = useQueryClient();
  const createMutation = useCreateAppointment();
  const updateMutation = useUpdateAppointment();
  const { data: patients } = useListPatients({}, { query: { queryKey: getListPatientsQueryKey({}) } });
  const { data: doctors } = useListDoctors({}, { query: { queryKey: getListDoctorsQueryKey({}) } });

  const { handleSubmit, control, register, reset, formState: { errors } } = useForm<AptForm>({
    resolver: zodResolver(aptSchema),
    defaultValues: initial ? {
      patientId: initial.patientId,
      doctorId: initial.doctorId,
      date: initial.date,
      time: initial.time,
      status: initial.status as AptForm["status"],
      notes: initial.notes ?? "",
    } : { status: "scheduled" },
  });

  const onSubmit = async (data: AptForm) => {
    try {
      if (initial) {
        await updateMutation.mutateAsync({ id: initial.id, data });
        toast.success("Appointment updated");
      } else {
        await createMutation.mutateAsync({ data });
        toast.success("Appointment booked");
      }
      qc.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
      onClose(); reset();
    } catch {
      toast.error("Failed to save appointment");
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { onClose(); reset(); } }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit Appointment" : "Book Appointment"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <div className="space-y-1">
            <Label>Patient</Label>
            <Controller name="patientId" control={control} render={({ field }) => (
              <Select value={String(field.value || "")} onValueChange={(v) => field.onChange(Number(v))}>
                <SelectTrigger><SelectValue placeholder="Select patient" /></SelectTrigger>
                <SelectContent>
                  {(patients?.patients ?? []).map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>{p.fullName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )} />
            {errors.patientId && <p className="text-xs text-destructive">{errors.patientId.message}</p>}
          </div>
          <div className="space-y-1">
            <Label>Doctor</Label>
            <Controller name="doctorId" control={control} render={({ field }) => (
              <Select value={String(field.value || "")} onValueChange={(v) => field.onChange(Number(v))}>
                <SelectTrigger><SelectValue placeholder="Select doctor" /></SelectTrigger>
                <SelectContent>
                  {(doctors ?? []).map((d) => (
                    <SelectItem key={d.id} value={String(d.id)}>{d.name} — {d.specialization}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )} />
            {errors.doctorId && <p className="text-xs text-destructive">{errors.doctorId.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Date</Label>
              <Input type="date" {...register("date")} />
              {errors.date && <p className="text-xs text-destructive">{errors.date.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Time</Label>
              <Input type="time" {...register("time")} />
              {errors.time && <p className="text-xs text-destructive">{errors.time.message}</p>}
            </div>
          </div>
          <div className="space-y-1">
            <Label>Status</Label>
            <Controller name="status" control={control} render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="no-show">No-show</SelectItem>
                </SelectContent>
              </Select>
            )} />
          </div>
          <div className="space-y-1">
            <Label>Notes</Label>
            <Textarea placeholder="Any notes about this appointment..." rows={3} {...register("notes")} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => { onClose(); reset(); }}>Cancel</Button>
            <Button type="submit" disabled={isPending}>{isPending ? "Saving..." : initial ? "Update" : "Book Appointment"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function AppointmentsPage() {
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editApt, setEditApt] = useState<Appointment | undefined>();
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const qc = useQueryClient();
  const deleteMutation = useDeleteAppointment();

  const params = { status: statusFilter || undefined };
  const { data: appointments, isLoading } = useListAppointments(params, {
    query: { queryKey: getListAppointmentsQueryKey(params) },
  });

  const filtered = (appointments ?? []).filter((a) =>
    !search || a.patientName?.toLowerCase().includes(search.toLowerCase()) || a.doctorName?.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteMutation.mutateAsync({ id: deleteId });
      toast.success("Appointment cancelled");
      qc.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
    } catch {
      toast.error("Failed to cancel appointment");
    }
    setDeleteId(null);
  };

  return (
    <DashboardLayout title="Appointments">
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
          <div className="flex gap-3 flex-1 max-w-lg">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input type="search" placeholder="Search by patient or doctor..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={statusFilter || "all"} onValueChange={(v) => setStatusFilter(v === "all" ? "" : v)}>
              <SelectTrigger className="w-36"><SelectValue placeholder="All statuses" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
                <SelectItem value="no-show">No-show</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={() => { setEditApt(undefined); setDialogOpen(true); }}>
            <Plus className="h-4 w-4 mr-2" />Book Appointment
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
                    <th className="px-5 py-3 text-left text-muted-foreground font-medium">Doctor</th>
                    <th className="px-5 py-3 text-left text-muted-foreground font-medium">Date</th>
                    <th className="px-5 py-3 text-left text-muted-foreground font-medium">Time</th>
                    <th className="px-5 py-3 text-left text-muted-foreground font-medium">Status</th>
                    <th className="px-5 py-3 text-left text-muted-foreground font-medium">Notes</th>
                    <th className="px-5 py-3 text-right text-muted-foreground font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((a) => (
                    <tr key={a.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3 font-medium">{a.patientName}</td>
                      <td className="px-5 py-3">
                        <div>{a.doctorName}</div>
                        <div className="text-xs text-muted-foreground">{a.doctorSpecialization}</div>
                      </td>
                      <td className="px-5 py-3">{a.date}</td>
                      <td className="px-5 py-3">{a.time}</td>
                      <td className="px-5 py-3"><StatusBadge status={a.status} /></td>
                      <td className="px-5 py-3 text-muted-foreground max-w-[180px] truncate">{a.notes || "—"}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => { setEditApt(a); setDialogOpen(true); }}><Edit size={14} /></Button>
                          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => setDeleteId(a.id)}><Trash2 size={14} /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr><td colSpan={7} className="px-5 py-12 text-center text-muted-foreground">
                      <Calendar className="mx-auto mb-2 h-8 w-8 opacity-30" />
                      No appointments found
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <AppointmentFormDialog open={dialogOpen} onClose={() => setDialogOpen(false)} initial={editApt} />
      <AlertDialog open={deleteId !== null} onOpenChange={(o) => { if (!o) setDeleteId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Appointment</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove this appointment record.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">Cancel Appointment</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
