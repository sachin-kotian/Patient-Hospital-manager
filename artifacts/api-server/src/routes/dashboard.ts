import { Router } from "express";
import { db, patientsTable, doctorsTable, appointmentsTable, billsTable } from "@workspace/db";
import { eq, sql, and, gte } from "drizzle-orm";

const router = Router();

router.get("/dashboard/stats", async (req, res) => {
  const today = new Date().toISOString().split("T")[0];

  const [
    patientCount,
    doctorCount,
    appointmentCount,
    todayAptCount,
    revenue,
    pendingBills,
    statusCounts,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(patientsTable),
    db.select({ count: sql<number>`count(*)` }).from(doctorsTable),
    db.select({ count: sql<number>`count(*)` }).from(appointmentsTable),
    db.select({ count: sql<number>`count(*)` }).from(appointmentsTable).where(eq(appointmentsTable.date, today)),
    db.select({ total: sql<number>`coalesce(sum(total_amount), 0)` }).from(billsTable).where(eq(billsTable.paymentStatus, "paid")),
    db.select({ count: sql<number>`count(*)` }).from(billsTable).where(eq(billsTable.paymentStatus, "pending")),
    db.select({ status: appointmentsTable.status, count: sql<number>`count(*)` })
      .from(appointmentsTable)
      .groupBy(appointmentsTable.status),
  ]);

  const appointmentsByStatus: Record<string, number> = {
    scheduled: 0,
    completed: 0,
    cancelled: 0,
    "no-show": 0,
  };
  for (const row of statusCounts) {
    appointmentsByStatus[row.status] = Number(row.count);
  }

  return res.json({
    totalPatients: Number(patientCount[0]?.count ?? 0),
    totalDoctors: Number(doctorCount[0]?.count ?? 0),
    totalAppointments: Number(appointmentCount[0]?.count ?? 0),
    todayAppointments: Number(todayAptCount[0]?.count ?? 0),
    totalRevenue: Number(revenue[0]?.total ?? 0),
    pendingBills: Number(pendingBills[0]?.count ?? 0),
    appointmentsByStatus,
  });
});

router.get("/dashboard/recent-appointments", async (req, res) => {
  const apts = await db.select().from(appointmentsTable)
    .orderBy(sql`${appointmentsTable.date} desc, ${appointmentsTable.createdAt} desc`)
    .limit(10);

  const enriched = await Promise.all(apts.map(async (apt) => {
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
  }));

  return res.json(enriched);
});

router.get("/dashboard/revenue-by-month", async (req, res) => {
  const rows = await db.select({
    month: sql<string>`to_char(created_at, 'YYYY-MM')`,
    revenue: sql<number>`coalesce(sum(total_amount), 0)`,
    bills: sql<number>`count(*)`,
  })
    .from(billsTable)
    .where(
      and(
        eq(billsTable.paymentStatus, "paid"),
        gte(billsTable.createdAt, new Date(new Date().setMonth(new Date().getMonth() - 11))),
      )
    )
    .groupBy(sql`to_char(created_at, 'YYYY-MM')`)
    .orderBy(sql`to_char(created_at, 'YYYY-MM')`);

  return res.json(rows.map((r) => ({
    month: r.month,
    revenue: Number(r.revenue),
    bills: Number(r.bills),
  })));
});

router.get("/dashboard/appointment-trends", async (req, res) => {
  const rows = await db.select({
    date: appointmentsTable.date,
    count: sql<number>`count(*)`,
  })
    .from(appointmentsTable)
    .where(gte(appointmentsTable.createdAt, new Date(new Date().setDate(new Date().getDate() - 30))))
    .groupBy(appointmentsTable.date)
    .orderBy(appointmentsTable.date);

  return res.json(rows.map((r) => ({ date: r.date, count: Number(r.count) })));
});

export default router;
