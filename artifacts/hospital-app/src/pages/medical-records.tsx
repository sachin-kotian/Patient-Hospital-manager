import { useState } from "react";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import {
  useListMedicalRecords, useCreateMedicalRecord, useUpdateMedicalRecord,
  useListPatients, useListDoctors,
  getListMedicalRecordsQueryKey, getListPatientsQueryKey, getListDoctorsQueryKey
} from "@workspace/api-client-react";
import type { MedicalRecord } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Edit, FileText, Search } from "lucide-react";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const recordSchema = z.object({
  patientId: z.coerce.number().min(1, "Patient required"),
  doctorId: z.coerce.number().min(1, "Doctor required"),
  diagnosis: z.string().min(2, "Diagnosis required"),
  prescription: z.string().optional(),
  medicines: z.string().optional(),
  testReports: z.string().optional(),
  followUpDate: z.string().optional(),
  doctorNotes: z.string().optional(),
});
type RecordForm = z.infer<typeof recordSchema>;

function RecordFormDialog({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: MedicalRecord }) {
  const qc = useQueryClient();
  const createMutation = useCreateMedicalRecord();
  const updateMutation = useUpdateMedicalRecord();
  const { data: patients } = useListPatients({}, { query: { queryKey: getListPatientsQueryKey({}) } });
  const { data: doctors } = useListDoctors({}, { query: { queryKey: getListDoctorsQueryKey({}) } });

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<RecordForm>({
    resolver: zodResolver(recordSchema),
    defaultValues: initial ? {
      patientId: initial.patientId,
      doctorId: initial.doctorId,
      diagnosis: initial.diagnosis,
      prescription: initial.prescription ?? "",
      medicines: initial.medicines ?? "",
      testReports: initial.testReports ?? "",
      followUpDate: initial.followUpDate ?? "",
      doctorNotes: initial.doctorNotes ?? "",
    } : {},
  });

  const onSubmit = async (data: RecordForm) => {
    try {
      if (initial) {
        await updateMutation.mutateAsync({ id: initial.id, data });
        toast.success("Record updated");
      } else {
        await createMutation.mutateAsync({ data });
        toast.success("Medical record created");
      }
      qc.invalidateQueries({ queryKey: getListMedicalRecordsQueryKey() });
      onClose(); reset();
    } catch {
      toast.error("Failed to save record");
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { onClose(); reset(); } }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit Medical Record" : "Add Medical Record"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Patient</Label>
              <Controller name="patientId" control={control} render={({ field }) => (
                <Select value={String(field.value || "")} onValueChange={(v) => field.onChange(Number(v))} disabled={!!initial}>
                  <SelectTrigger><SelectValue placeholder="Select patient" /></SelectTrigger>
                  <SelectContent>{(patients?.patients ?? []).map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.fullName}</SelectItem>)}</SelectContent>
                </Select>
              )} />
              {errors.patientId && <p className="text-xs text-destructive">{errors.patientId.message}</p>}
            </div>
            <div className="space-y-1">
              <Label>Doctor</Label>
              <Controller name="doctorId" control={control} render={({ field }) => (
                <Select value={String(field.value || "")} onValueChange={(v) => field.onChange(Number(v))} disabled={!!initial}>
                  <SelectTrigger><SelectValue placeholder="Select doctor" /></SelectTrigger>
                  <SelectContent>{(doctors ?? []).map((d) => <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>)}</SelectContent>
                </Select>
              )} />
              {errors.doctorId && <p className="text-xs text-destructive">{errors.doctorId.message}</p>}
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Diagnosis</Label>
              <Textarea placeholder="Primary diagnosis..." rows={2} {...register("diagnosis")} />
              {errors.diagnosis && <p className="text-xs text-destructive">{errors.diagnosis.message}</p>}
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Prescription</Label>
              <Textarea placeholder="Prescribed treatments..." rows={2} {...register("prescription")} />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Medicines</Label>
              <Textarea placeholder="Medication names, dosages..." rows={2} {...register("medicines")} />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Test Reports</Label>
              <Textarea placeholder="Lab results, imaging findings..." rows={2} {...register("testReports")} />
            </div>
            <div className="space-y-1">
              <Label>Follow-up Date</Label>
              <Input type="date" {...register("followUpDate")} />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Doctor Notes</Label>
              <Textarea placeholder="Additional clinical notes..." rows={3} {...register("doctorNotes")} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => { onClose(); reset(); }}>Cancel</Button>
            <Button type="submit" disabled={isPending}>{isPending ? "Saving..." : initial ? "Update Record" : "Add Record"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function MedicalRecordsPage() {
  const [patientSearch, setPatientSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<MedicalRecord | undefined>();

  const { data: records, isLoading } = useListMedicalRecords({}, { query: { queryKey: getListMedicalRecordsQueryKey({}) } });

  const filtered = (records ?? []).filter((r) =>
    !patientSearch || r.patientName?.toLowerCase().includes(patientSearch.toLowerCase())
  );

  return (
    <DashboardLayout title="Medical Records">
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input type="search" placeholder="Search by patient name..." value={patientSearch} onChange={(e) => setPatientSearch(e.target.value)} className="pl-9" />
          </div>
          <Button onClick={() => { setEditRecord(undefined); setDialogOpen(true); }}>
            <Plus className="h-4 w-4 mr-2" />Add Record
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-40 w-full rounded-xl" />)}</div>
        ) : (
          <div className="space-y-4">
            {filtered.map((rec) => (
              <div key={rec.id} className="rounded-xl border bg-card p-5">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="font-semibold text-base">{rec.patientName}</div>
                    <div className="text-sm text-muted-foreground">Dr. {rec.doctorName} • {new Date(rec.createdAt).toLocaleDateString()}</div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => { setEditRecord(rec); setDialogOpen(true); }}>
                    <Edit size={13} className="mr-1.5" />Edit
                  </Button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Diagnosis</div>
                    <div className="text-foreground">{rec.diagnosis}</div>
                  </div>
                  {rec.prescription && (
                    <div>
                      <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Prescription</div>
                      <div className="text-foreground">{rec.prescription}</div>
                    </div>
                  )}
                  {rec.medicines && (
                    <div>
                      <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Medicines</div>
                      <div className="text-foreground">{rec.medicines}</div>
                    </div>
                  )}
                  {rec.testReports && (
                    <div>
                      <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Test Reports</div>
                      <div className="text-foreground">{rec.testReports}</div>
                    </div>
                  )}
                  {rec.followUpDate && (
                    <div>
                      <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Follow-up Date</div>
                      <div className="text-foreground">{rec.followUpDate}</div>
                    </div>
                  )}
                  {rec.doctorNotes && (
                    <div className="col-span-2">
                      <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Doctor Notes</div>
                      <div className="text-muted-foreground">{rec.doctorNotes}</div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="py-12 text-center text-muted-foreground border rounded-xl bg-card">
                <FileText className="mx-auto mb-2 h-8 w-8 opacity-30" />
                {patientSearch ? "No records match your search" : "No medical records yet"}
              </div>
            )}
          </div>
        )}
      </div>

      <RecordFormDialog open={dialogOpen} onClose={() => setDialogOpen(false)} initial={editRecord} />
    </DashboardLayout>
  );
}
