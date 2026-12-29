import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { departments } from "./departments.js";
import { readDb, writeDb, updateDb } from "./store.js";

dotenv.config();
const app = express();
const PORT = Number(process.env.PORT || 5000);
const JWT_SECRET = process.env.JWT_SECRET || "local-development-secret-change-me";
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@connect360.local").toLowerCase();
const ADMIN_NAME = process.env.ADMIN_NAME || "Connect360 Administrator";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "ChangeThisPassword123!";

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || origin === (process.env.CLIENT_ORIGIN || "http://localhost:5173") || /^http:\/\/localhost:517\d$/.test(origin) || /^http:\/\/127\.0\.0\.1:517\d$/.test(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Origin not allowed by Connect360 development CORS"));
  },
  credentials: true
}));
app.use(express.json({ limit: "2mb" }));

async function ensureAdmin() {
  const db = await readDb();
  if (!db.admin || db.admin.email !== ADMIN_EMAIL) {
    db.admin = {
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 10)
    };
    await writeDb(db);
  }
}

function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  try {
    req.admin = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Please log in as administrator." });
  }
}

function cleanActivity(body) {
  const department = String(body.department || "").trim();
  const dept = departments.find(d => d.name === department);
  if (!dept) throw new Error("Please select a valid department.");
  const title = String(body.title || "").trim();
  if (!title) throw new Error("Activity title is required.");
  return {
    title: title.slice(0, 120),
    description: String(body.description || "").trim().slice(0, 1500),
    department,
    shift: dept.shift,
    category: String(body.category || "Other").trim().slice(0, 60),
    date: String(body.date || "").trim(),
    status: body.status === "completed" ? "completed" : "upcoming",
    whatsappUrl: String(body.whatsappUrl || "").trim(),
    registrationUrl: String(body.registrationUrl || "").trim()
  };
}

app.get("/api/health", (_req, res) => res.json({ ok: true, service: "Connect360 API" }));
app.get("/api/departments", (_req, res) => res.json({ departments }));
app.get("/api/activities", async (req, res) => {
  const db = await readDb();
  let items = db.activities || [];
  if (req.query.department) items = items.filter(a => a.department === req.query.department);
  if (req.query.shift) items = items.filter(a => a.shift === req.query.shift);
  res.json({ activities: items.sort((a,b) => (a.date || "").localeCompare(b.date || "")) });
});
app.get("/api/common-events", async (_req, res) => {
  const db = await readDb();
  res.json({ events: db.commonEvents || [] });
});
app.post("/api/visitors", async (_req, res) => {
  const count = await updateDb(db => ++db.visitorCount);
  res.json({ visitorCount: count });
});
app.get("/api/visitors", async (_req, res) => {
  const db = await readDb();
  res.json({ visitorCount: db.visitorCount || 0 });
});

app.post("/api/admin/login", async (req, res) => {
  const email = String(req.body.email || "").toLowerCase().trim();
  const password = String(req.body.password || "");
  const db = await readDb();
  const admin = db.admin;
  if (!admin || email !== admin.email || !(await bcrypt.compare(password, admin.passwordHash))) {
    return res.status(401).json({ message: "Incorrect email or password." });
  }
  const token = jwt.sign({ email: admin.email, name: admin.name }, JWT_SECRET, { expiresIn: "1d" });
  res.json({ token, admin: { name: admin.name, email: admin.email } });
});
app.get("/api/admin/me", auth, (req, res) => res.json({ admin: req.admin }));
app.get("/api/admin/activities", auth, async (_req, res) => {
  const db = await readDb();
  res.json({ activities: db.activities || [] });
});
app.post("/api/admin/activities", auth, async (req, res) => {
  try {
    const activity = { id: crypto.randomUUID(), ...cleanActivity(req.body), createdAt: new Date().toISOString() };
    await updateDb(db => db.activities.push(activity));
    res.status(201).json({ activity });
  } catch (e) { res.status(400).json({ message: e.message }); }
});
app.put("/api/admin/activities/:id", auth, async (req, res) => {
  try {
    const fields = cleanActivity(req.body);
    const updated = await updateDb(db => {
      const index = db.activities.findIndex(a => a.id === req.params.id);
      if (index < 0) return null;
      db.activities[index] = { ...db.activities[index], ...fields, updatedAt: new Date().toISOString() };
      return db.activities[index];
    });
    if (!updated) return res.status(404).json({ message: "Activity not found." });
    res.json({ activity: updated });
  } catch (e) { res.status(400).json({ message: e.message }); }
});
app.delete("/api/admin/activities/:id", auth, async (req, res) => {
  const removed = await updateDb(db => {
    const before = db.activities.length;
    db.activities = db.activities.filter(a => a.id !== req.params.id);
    return before !== db.activities.length;
  });
  if (!removed) return res.status(404).json({ message: "Activity not found." });
  res.json({ message: "Activity deleted." });
});

await ensureAdmin();
app.listen(PORT, () => console.log(`Connect360 API running at http://localhost:${PORT}`));
