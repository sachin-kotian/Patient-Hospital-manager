import { Router } from "express";
import { db, doctorsTable } from "@workspace/db";
import { eq, ilike, and } from "drizzle-orm";

const router = Router();

router.get("/doctors", async (req, res) => {
  const { search, specialization, available } = req.query as Record<string, string>;

  const conditions = [];
  if (search) {
    conditions.push(ilike(doctorsTable.name, `%${search}%`));
  }
  if (specialization) {
    conditions.push(eq(doctorsTable.specialization, specialization));
  }
  if (available !== undefined) {
    conditions.push(eq(doctorsTable.available, available === "true"));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const doctors = await db.select().from(doctorsTable).where(whereClause).orderBy(doctorsTable.name);

  return res.json(doctors);
});

router.post("/doctors", async (req, res) => {
  const body = req.body;
  const [doctor] = await db.insert(doctorsTable).values({
    name: body.name,
    specialization: body.specialization,
    qualification: body.qualification,
    experience: body.experience,
    phone: body.phone,
    email: body.email,
    workingHours: body.workingHours,
    available: body.available ?? true,
  }).returning();

  return res.status(201).json(doctor);
});

router.get("/doctors/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const doctors = await db.select().from(doctorsTable).where(eq(doctorsTable.id, id)).limit(1);
  if (!doctors.length) return res.status(404).json({ error: "Doctor not found" });
  return res.json(doctors[0]);
});

router.patch("/doctors/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  const body = req.body;

  const updateData: Record<string, unknown> = {};
  if (body.name !== undefined) updateData.name = body.name;
  if (body.specialization !== undefined) updateData.specialization = body.specialization;
  if (body.qualification !== undefined) updateData.qualification = body.qualification;
  if (body.experience !== undefined) updateData.experience = body.experience;
  if (body.phone !== undefined) updateData.phone = body.phone;
  if (body.email !== undefined) updateData.email = body.email;
  if (body.workingHours !== undefined) updateData.workingHours = body.workingHours;
  if (body.available !== undefined) updateData.available = body.available;

  const [updated] = await db.update(doctorsTable).set(updateData).where(eq(doctorsTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "Doctor not found" });
  return res.json(updated);
});

router.delete("/doctors/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(doctorsTable).where(eq(doctorsTable.id, id));
  return res.json({ message: "Doctor deleted" });
});

export default router;
