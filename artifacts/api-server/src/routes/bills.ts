import { Router } from "express";
import { db, billsTable, patientsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router = Router();

async function enrichBill(bill: typeof billsTable.$inferSelect) {
  const [patient] = await db.select({ fullName: patientsTable.fullName })
    .from(patientsTable).where(eq(patientsTable.id, bill.patientId)).limit(1);

  return {
    ...bill,
    doctorCharges: parseFloat(bill.doctorCharges),
    medicineCharges: parseFloat(bill.medicineCharges),
    labCharges: parseFloat(bill.labCharges),
    totalAmount: parseFloat(bill.totalAmount),
    patientName: patient?.fullName ?? null,
    createdAt: bill.createdAt.toISOString(),
  };
}

router.get("/bills", async (req, res) => {
  const { patientId, status } = req.query as Record<string, string>;

  const conditions = [];
  if (patientId) conditions.push(eq(billsTable.patientId, parseInt(patientId)));
  if (status) conditions.push(eq(billsTable.paymentStatus, status));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const bills = await db.select().from(billsTable).where(whereClause).orderBy(billsTable.createdAt);

  const enriched = await Promise.all(bills.map(enrichBill));
  return res.json(enriched);
});

router.post("/bills", async (req, res) => {
  const body = req.body;
  const total = (parseFloat(body.doctorCharges) + parseFloat(body.medicineCharges) + parseFloat(body.labCharges)).toFixed(2);

  const [bill] = await db.insert(billsTable).values({
    patientId: body.patientId,
    doctorCharges: String(body.doctorCharges),
    medicineCharges: String(body.medicineCharges),
    labCharges: String(body.labCharges),
    totalAmount: total,
    paymentStatus: body.paymentStatus ?? "pending",
    paymentMethod: body.paymentMethod ?? null,
  }).returning();

  const enriched = await enrichBill(bill);
  return res.status(201).json(enriched);
});

router.get("/bills/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const bills = await db.select().from(billsTable).where(eq(billsTable.id, id)).limit(1);
  if (!bills.length) return res.status(404).json({ error: "Bill not found" });
  const enriched = await enrichBill(bills[0]);
  return res.json(enriched);
});

router.patch("/bills/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const body = req.body;

  const updateData: Record<string, unknown> = {};
  if (body.paymentStatus !== undefined) updateData.paymentStatus = body.paymentStatus;
  if (body.paymentMethod !== undefined) updateData.paymentMethod = body.paymentMethod;

  const [updated] = await db.update(billsTable).set(updateData).where(eq(billsTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "Bill not found" });

  const enriched = await enrichBill(updated);
  return res.json(enriched);
});

export default router;
