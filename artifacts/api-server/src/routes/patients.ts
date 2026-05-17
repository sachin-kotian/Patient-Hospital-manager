import { Router } from "express";
import { db, patientsTable } from "@workspace/db";
import { eq, ilike, sql, and } from "drizzle-orm";

const router = Router();

router.get("/patients", async (req, res) => {
  const { search, page = "1", limit = "20", bloodGroup } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, parseInt(limit) || 20);
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];
  if (search) {
    conditions.push(ilike(patientsTable.fullName, `%${search}%`));
  }
  if (bloodGroup) {
    conditions.push(eq(patientsTable.bloodGroup, bloodGroup));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [patients, countResult] = await Promise.all([
    db.select().from(patientsTable).where(whereClause).limit(limitNum).offset(offset).orderBy(patientsTable.registrationDate),
    db.select({ count: sql<number>`count(*)` }).from(patientsTable).where(whereClause),
  ]);

  const total = Number(countResult[0]?.count ?? 0);

  return res.json({
    patients: patients.map((p) => ({
      ...p,
      registrationDate: p.registrationDate.toISOString(),
    })),
    total,
    page: pageNum,
    limit: limitNum,
  });
});

router.post("/patients", async (req, res) => {
  const body = req.body;
  const [patient] = await db.insert(patientsTable).values({
    fullName: body.fullName,
    age: body.age,
    gender: body.gender,
    phone: body.phone,
    email: body.email,
    address: body.address,
    bloodGroup: body.bloodGroup,
    dateOfBirth: body.dateOfBirth,
    medicalHistory: body.medicalHistory ?? null,
    emergencyContact: body.emergencyContact ?? null,
  }).returning();

  return res.status(201).json({ ...patient, registrationDate: patient.registrationDate.toISOString() });
});

router.get("/patients/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const patients = await db.select().from(patientsTable).where(eq(patientsTable.id, id)).limit(1);

  if (!patients.length) return res.status(404).json({ error: "Patient not found" });

  const p = patients[0];
  return res.json({ ...p, registrationDate: p.registrationDate.toISOString() });
});

router.patch("/patients/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const body = req.body;

  const updateData: Record<string, unknown> = {};
  if (body.fullName !== undefined) updateData.fullName = body.fullName;
  if (body.age !== undefined) updateData.age = body.age;
  if (body.gender !== undefined) updateData.gender = body.gender;
  if (body.phone !== undefined) updateData.phone = body.phone;
  if (body.email !== undefined) updateData.email = body.email;
  if (body.address !== undefined) updateData.address = body.address;
  if (body.bloodGroup !== undefined) updateData.bloodGroup = body.bloodGroup;
  if (body.dateOfBirth !== undefined) updateData.dateOfBirth = body.dateOfBirth;
  if (body.medicalHistory !== undefined) updateData.medicalHistory = body.medicalHistory;
  if (body.emergencyContact !== undefined) updateData.emergencyContact = body.emergencyContact;

  const [updated] = await db.update(patientsTable).set(updateData).where(eq(patientsTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "Patient not found" });

  return res.json({ ...updated, registrationDate: updated.registrationDate.toISOString() });
});

router.delete("/patients/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(patientsTable).where(eq(patientsTable.id, id));
  return res.json({ message: "Patient deleted" });
});

export default router;
