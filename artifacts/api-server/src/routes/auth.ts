import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import * as crypto from "crypto";

const router = Router();

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "salt_hospital_2024").digest("hex");
}

function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password required" });
  }

  const users = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);

  if (!users.length || !verifyPassword(password, users[0].password)) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const user = users[0];
  const token = crypto.randomBytes(32).toString("hex");

  (req.session as Record<string, unknown>).userId = user.id;
  (req.session as Record<string, unknown>).token = token;

  return res.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    token,
  });
});

router.get("/auth/me", async (req, res) => {
  const session = req.session as Record<string, unknown>;
  const userId = session.userId as number | undefined;

  if (!userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  const users = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);

  if (!users.length) {
    return res.status(401).json({ error: "User not found" });
  }

  const user = users[0];
  return res.json({ id: user.id, name: user.name, email: user.email, role: user.role });
});

router.post("/auth/register", async (req, res) => {
  const { name, email, password, role } = req.body as { name: string; email: string; password: string; role: string };

  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email and password are required" });
  }

  const validRoles = ["admin", "doctor", "receptionist"];
  const assignedRole = validRoles.includes(role) ? role : "receptionist";

  const existing = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existing.length) {
    return res.status(409).json({ error: "An account with this email already exists" });
  }

  const [user] = await db.insert(usersTable).values({
    name,
    email,
    password: hashPassword(password),
    role: assignedRole as "admin" | "doctor" | "receptionist",
  }).returning({ id: usersTable.id, name: usersTable.name, email: usersTable.email, role: usersTable.role });

  (req.session as Record<string, unknown>).userId = user.id;

  return res.status(201).json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

router.post("/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ message: "Logged out" });
  });
});

export { hashPassword };
export default router;
