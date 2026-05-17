import { useState } from "react";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import {
  useListBills, useCreateBill, useUpdateBill,
  useListPatients,
  getListBillsQueryKey, getListPatientsQueryKey
} from "@workspace/api-client-react";
import type { Bill } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, CreditCard, Search, Edit } from "lucide-react";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const billSchema = z.object({
  patientId: z.coerce.number().min(1, "Patient required"),
  doctorCharges: z.coerce.number().min(0),
  medicineCharges: z.coerce.number().min(0),
  labCharges: z.coerce.number().min(0),
  paymentStatus: z.enum(["pending", "paid", "partial", "cancelled"]).optional(),
  paymentMethod: z.string().optional(),
});
type BillForm = z.infer<typeof billSchema>;

const statusColors: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  partial: "bg-blue-50 text-blue-700 border-blue-200",
  cancelled: "bg-gray-100 text-gray-500 border-gray-200",
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${statusColors[status] || "bg-gray-50 text-gray-600 border-gray-200"}`}>
      {status}
    </span>
  );
}

function BillFormDialog({ open, onClose, initial }: { open: boolean; onClose: () => void; initial?: Bill }) {
  const qc = useQueryClient();
  const createMutation = useCreateBill();
  const updateMutation = useUpdateBill();
  const { data: patients } = useListPatients({}, { query: { queryKey: getListPatientsQueryKey({}) } });

  const { register, handleSubmit, control, watch, reset, formState: { errors } } = useForm<BillForm>({
    resolver: zodResolver(billSchema),
    defaultValues: initial ? {
      patientId: initial.patientId,
      doctorCharges: initial.doctorCharges,
      medicineCharges: initial.medicineCharges,
      labCharges: initial.labCharges,
      paymentStatus: initial.paymentStatus as BillForm["paymentStatus"],
      paymentMethod: initial.paymentMethod ?? "",
    } : { paymentStatus: "pending", doctorCharges: 0, medicineCharges: 0, labCharges: 0 },
  });

  const doc = Number(watch("doctorCharges") || 0);
  const med = Number(watch("medicineCharges") || 0);
  const lab = Number(watch("labCharges") || 0);
  const total = doc + med + lab;

  const onSubmit = async (data: BillForm) => {
    try {
      if (initial) {
        await updateMutation.mutateAsync({ id: initial.id, data: { paymentStatus: data.paymentStatus, paymentMethod: data.paymentMethod } });
        toast.success("Bill updated");
      } else {
        await createMutation.mutateAsync({ data });
        toast.success("Bill generated");
      }
      qc.invalidateQueries({ queryKey: getListBillsQueryKey() });
      onClose(); reset();
    } catch {
      toast.error("Failed to save bill");
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { onClose(); reset(); } }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Update Payment" : "Generate Bill"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
          {!initial && (
            <div className="space-y-1">
              <Label>Patient</Label>
              <Controller name="patientId" control={control} render={({ field }) => (
                <Select value={String(field.value || "")} onValueChange={(v) => field.onChange(Number(v))}>
                  <SelectTrigger><SelectValue placeholder="Select patient" /></SelectTrigger>
                  <SelectContent>{(patients?.patients ?? []).map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.fullName}</SelectItem>)}</SelectContent>
                </Select>
              )} />
              {errors.patientId && <p className="text-xs text-destructive">{errors.patientId.message}</p>}
            </div>
          )}
          {!initial && (
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Doctor Charges ($)</Label>
                <Input type="number" step="0.01" min="0" {...register("doctorCharges")} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Medicine Charges ($)</Label>
                <Input type="number" step="0.01" min="0" {...register("medicineCharges")} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Lab Charges ($)</Label>
                <Input type="number" step="0.01" min="0" {...register("labCharges")} />
              </div>
            </div>
          )}
          {!initial && (
            <div className="rounded-lg bg-muted/50 p-3 flex justify-between items-center">
              <span className="text-sm font-medium">Total Amount</span>
              <span className="text-xl font-bold text-primary">${total.toFixed(2)}</span>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Payment Status</Label>
              <Controller name="paymentStatus" control={control} render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              )} />
            </div>
            <div className="space-y-1">
              <Label>Payment Method</Label>
              <Controller name="paymentMethod" control={control} render={({ field }) => (
                <Select value={field.value || ""} onValueChange={field.onChange}>
                  <SelectTrigger><SelectValue placeholder="Select method" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="card">Card</SelectItem>
                    <SelectItem value="insurance">Insurance</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  </SelectContent>
                </Select>
              )} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => { onClose(); reset(); }}>Cancel</Button>
            <Button type="submit" disabled={isPending}>{isPending ? "Saving..." : initial ? "Update Payment" : "Generate Bill"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function BillingPage() {
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editBill, setEditBill] = useState<Bill | undefined>();

  const params = { status: statusFilter || undefined };
  const { data: bills, isLoading } = useListBills(params, { query: { queryKey: getListBillsQueryKey(params) } });

  const filtered = (bills ?? []).filter((b) =>
    !search || b.patientName?.toLowerCase().includes(search.toLowerCase())
  );

  const totalRevenue = (bills ?? []).filter(b => b.paymentStatus === "paid").reduce((s, b) => s + Number(b.totalAmount), 0);

  return (
    <DashboardLayout title="Billing">
      <div className="space-y-5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Bills", value: bills?.length ?? 0, color: "text-foreground" },
            { label: "Paid", value: (bills ?? []).filter(b => b.paymentStatus === "paid").length, color: "text-emerald-600" },
            { label: "Pending", value: (bills ?? []).filter(b => b.paymentStatus === "pending").length, color: "text-amber-600" },
            { label: "Total Revenue", value: `$${totalRevenue.toLocaleString()}`, color: "text-primary" },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border bg-card p-4">
              <div className="text-xs text-muted-foreground font-medium">{s.label}</div>
              <div className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
          <div className="flex gap-3 flex-1 max-w-lg">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input type="search" placeholder="Search by patient..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={statusFilter || "all"} onValueChange={(v) => setStatusFilter(v === "all" ? "" : v)}>
              <SelectTrigger className="w-36"><SelectValue placeholder="All statuses" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="partial">Partial</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={() => { setEditBill(undefined); setDialogOpen(true); }}>
            <Plus className="h-4 w-4 mr-2" />Generate Bill
          </Button>
        </div>

        <div className="rounded-xl border bg-card overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/40 border-b">
                    <th className="px-5 py-3 text-left text-muted-foreground font-medium">Bill #</th>
                    <th className="px-5 py-3 text-left text-muted-foreground font-medium">Patient</th>
                    <th className="px-5 py-3 text-right text-muted-foreground font-medium">Doctor</th>
                    <th className="px-5 py-3 text-right text-muted-foreground font-medium">Medicine</th>
                    <th className="px-5 py-3 text-right text-muted-foreground font-medium">Lab</th>
                    <th className="px-5 py-3 text-right text-muted-foreground font-medium">Total</th>
                    <th className="px-5 py-3 text-left text-muted-foreground font-medium">Status</th>
                    <th className="px-5 py-3 text-left text-muted-foreground font-medium">Method</th>
                    <th className="px-5 py-3 text-left text-muted-foreground font-medium">Date</th>
                    <th className="px-5 py-3 text-right text-muted-foreground font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((b) => (
                    <tr key={b.id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3 text-muted-foreground font-mono text-xs">#{String(b.id).padStart(4, "0")}</td>
                      <td className="px-5 py-3 font-medium">{b.patientName}</td>
                      <td className="px-5 py-3 text-right">${Number(b.doctorCharges).toFixed(2)}</td>
                      <td className="px-5 py-3 text-right">${Number(b.medicineCharges).toFixed(2)}</td>
                      <td className="px-5 py-3 text-right">${Number(b.labCharges).toFixed(2)}</td>
                      <td className="px-5 py-3 text-right font-semibold">${Number(b.totalAmount).toFixed(2)}</td>
                      <td className="px-5 py-3"><StatusBadge status={b.paymentStatus} /></td>
                      <td className="px-5 py-3 text-muted-foreground capitalize">{b.paymentMethod?.replace("_", " ") || "—"}</td>
                      <td className="px-5 py-3 text-muted-foreground">{new Date(b.createdAt).toLocaleDateString()}</td>
                      <td className="px-5 py-3">
                        <Button variant="ghost" size="sm" onClick={() => { setEditBill(b); setDialogOpen(true); }}><Edit size={14} /></Button>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr><td colSpan={10} className="px-5 py-12 text-center text-muted-foreground">
                      <CreditCard className="mx-auto mb-2 h-8 w-8 opacity-30" />
                      No bills found
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <BillFormDialog open={dialogOpen} onClose={() => setDialogOpen(false)} initial={editBill} />
    </DashboardLayout>
  );
}
