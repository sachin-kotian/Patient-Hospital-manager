import { Router } from "express";
import { db, medicalRecordsTable, patientsTable, doctorsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router = Router();

async function enrichRecord(rec: typeof medicalRecordsTable.$inferSelect) {
  const [patient] = await db.select({ fullName: patientsTable.fullName })
    .from(patientsTable).where(eq(patientsTable.id, rec.patientId)).limit(1);
  const [doctor] = await db.select({ name: doctorsTable.name })
    .from(doctorsTable).where(eq(doctorsTable.id, rec.doctorId)).limit(1);

  return {
    ...rec,
    patientName: patient?.fullName ?? null,
    doctorName: doctor?.name ?? null,
    createdAt: rec.createdAt.toISOString(),
  };
}

router.get("/medical-records", async (req, res) => {
  const { patientId, doctorId } = req.query as Record<string, string>;

  const conditions = [];
  if (patientId) conditions.push(eq(medicalRecordsTable.patientId, parseInt(patientId)));
  if (doctorId) conditions.push(eq(medicalRecordsTable.doctorId, parseInt(doctorId)));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const records = await db.select().from(medicalRecordsTable).where(whereClause).orderBy(medicalRecordsTable.createdAt);

  const enriched = await Promise.all(records.map(enrichRecord));
  return res.json(enriched);
});

router.post("/medical-records", async (req, res) => {
  const body = req.body;
  const [record] = await db.insert(medicalRecordsTable).values({
    patientId: body.patientId,
    doctorId: body.doctorId,
    diagnosis: body.diagnosis,
    prescription: body.prescription ?? null,
    medicines: body.medicines ?? null,
    testReports: body.testReports ?? null,
    followUpDate: body.followUpDate ?? null,
    doctorNotes: body.doctorNotes ?? null,
  }).returning();

  const enriched = await enrichRecord(record);
  return res.status(201).json(enriched);
});

router.get("/medical-records/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const records = await db.select().from(medicalRecordsTable).where(eq(medicalRecordsTable.id, id)).limit(1);
  if (!records.length) return res.status(404).json({ error: "Medical record not found" });
  const enriched = await enrichRecord(records[0]);
  return res.json(enriched);
});

router.patch("/medical-records/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const body = req.body;

  const updateData: Record<string, unknown> = {};
  if (body.diagnosis !== undefined) updateData.diagnosis = body.diagnosis;
  if (body.prescription !== undefined) updateData.prescription = body.prescription;
  if (body.medicines !== undefined) updateData.medicines = body.medicines;
  if (body.testReports !== undefined) updateData.testReports = body.testReports;
  if (body.followUpDate !== undefined) updateData.followUpDate = body.followUpDate;
  if (body.doctorNotes !== undefined) updateData.doctorNotes = body.doctorNotes;

  const [updated] = await db.update(medicalRecordsTable).set(updateData).where(eq(medicalRecordsTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "Medical record not found" });

  const enriched = await enrichRecord(updated);
  return res.json(enriched);
});

export default router;
