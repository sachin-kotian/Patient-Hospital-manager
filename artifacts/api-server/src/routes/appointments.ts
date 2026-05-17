import { Router } from "express";
import { db, appointmentsTable, patientsTable, doctorsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router = Router();

async function enrichAppointment(apt: typeof appointmentsTable.$inferSelect) {
  const [patient] = await db.select({ fullName: patientsTable.fullName })
    .from(patientsTable).where(eq(patientsTable.id, apt.patientId)).limit(1);
  const [doctor] = await db.select({ name: doctorsTable.name, specialization: doctorsTable.specialization })
    .from(doctorsTable).where(eq(doctorsTable.id, apt.doctorId)).limit(1);

  return {
    ...apt,
    patientName: patient?.fullName ?? null,
    doctorName: doctor?.name ?? null,
    doctorSpecialization: doctor?.specialization ?? null,
  };
}

router.get("/appointments", async (req, res) => {
  const { patientId, doctorId, status, date } = req.query as Record<string, string>;

  const conditions = [];
  if (patientId) conditions.push(eq(appointmentsTable.patientId, parseInt(patientId)));
  if (doctorId) conditions.push(eq(appointmentsTable.doctorId, parseInt(doctorId)));
  if (status) conditions.push(eq(appointmentsTable.status, status));
  if (date) conditions.push(eq(appointmentsTable.date, date));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const apts = await db.select().from(appointmentsTable).where(whereClause).orderBy(appointmentsTable.date);

  const enriched = await Promise.all(apts.map(enrichAppointment));
  return res.json(enriched);
});

router.post("/appointments", async (req, res) => {
  const body = req.body;
  const [apt] = await db.insert(appointmentsTable).values({
    patientId: body.patientId,
    doctorId: body.doctorId,
    date: body.date,
    time: body.time,
    status: body.status ?? "scheduled",
    notes: body.notes ?? null,
  }).returning();

  const enriched = await enrichAppointment(apt);
  return res.status(201).json(enriched);
});

router.get("/appointments/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const apts = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, id)).limit(1);
  if (!apts.length) return res.status(404).json({ error: "Appointment not found" });
  const enriched = await enrichAppointment(apts[0]);
  return res.json(enriched);
});

router.patch("/appointments/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const body = req.body;

  const updateData: Record<string, unknown> = {};
  if (body.date !== undefined) updateData.date = body.date;
  if (body.time !== undefined) updateData.time = body.time;
  if (body.status !== undefined) updateData.status = body.status;
  if (body.notes !== undefined) updateData.notes = body.notes;

  const [updated] = await db.update(appointmentsTable).set(updateData).where(eq(appointmentsTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "Appointment not found" });

  const enriched = await enrichAppointment(updated);
  return res.json(enriched);
});

router.delete("/appointments/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(appointmentsTable).where(eq(appointmentsTable.id, id));
  return res.json({ message: "Appointment cancelled" });
});

export default router;
