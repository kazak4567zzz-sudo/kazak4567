import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { createServer as createViteServer } from "vite";
import {
  hashPassword,
  signSessionToken,
  verifyConstantTimeSecret,
  verifyPassword,
  verifySessionToken,
} from "./src/server/auth.ts";
import {
  BOXES,
  MECHANICS,
  SERVICES,
  SLOTS,
  UPLOADS_DIR,
  db,
  getNextOrderId,
  getNextPrefixedId,
  getNextUserId,
  getWorkingHours,
  listMessageLogs,
  listOrders,
  listPartOrders,
  listParts,
  listReviews,
  listSpecialists,
  listTowRequests,
  listTowTrucks,
  seedSampleData,
  toOrderRecord,
  toPartOrderRecord,
  toPublicUser,
  toReviewRecord,
  toSpecialistRecord,
  toTowRequestRecord,
} from "./src/server/db.ts";
import { createZipBuffer, type ZipEntry } from "./src/server/zip.ts";
import type {
  OrderRow,
  PartOrderRow,
  ReviewRow,
  SpecialistRow,
  TowRequestRow,
  TowTruckRow,
  UserRow,
} from "./src/server/db.ts";
import type {
  MediaItem,
  OrderStatus,
  PartOrderItem,
  PublicUser,
  TowRequestStatus,
  TowTruckStatus,
} from "./src/shared/types.ts";

const PORT = Number(process.env.PORT) || 3000;
const VALID_STATUSES: OrderStatus[] = ["pending", "diagnostics", "in_progress", "completed"];

interface AuthedRequest extends Request {
  authUser?: UserRow;
}

function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, "").trim();
}

function formatDateDdMmYyyy(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function currentTimeHhMm(): string {
  return new Date().toTimeString().slice(0, 5);
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLen);
}

function saveBase64Upload(dataUrl: string): { src?: string; error?: string } {
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    return { error: "Тек JPEG, PNG немесе WebP суреттеріне рұқсат етіледі." };
  }
  const ext = match[1] === "jpeg" ? "jpg" : match[1];
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
    return { error: "Сурет көлемі 4 МБ-дан аспауы тиіс." };
  }
  const filename = `${crypto.randomUUID()}.${ext}`;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return { error: "Файл жолы жарамсыз." };
  }
  fs.writeFileSync(resolved, buffer);
  return { src: `/api/uploads/${filename}` };
}

function resolveOptionalUser(req: Request): UserRow | undefined {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return undefined;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    return undefined;
  }
  const row = db
    .prepare("SELECT * FROM users WHERE id = ?")
    .get(payload.uid) as UserRow | undefined;
  return row;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = resolveOptionalUser(req);
  if (!user) {
    res.status(401).json({ error: "Авторизация қажет. Жүйеге кіріңіз." });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = resolveOptionalUser(req);
  if (!user) {
    res.status(401).json({ error: "Авторизация қажет. Жүйеге кіріңіз." });
    return;
  }
  if (user.role !== "admin") {
    res.status(403).json({ error: "Бұл әрекет тек әкімшіге рұқсат етілген." });
    return;
  }
  req.authUser = user;
  next();
}

function getAdminAuthState(): { adminClaimed: boolean; envManaged: boolean } {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    return { adminClaimed: true, envManaged: true };
  }
  const adminRow = db
    .prepare("SELECT password_hash FROM users WHERE role = 'admin' LIMIT 1")
    .get() as { password_hash: string } | undefined;
  return {
    adminClaimed: Boolean(adminRow && adminRow.password_hash.length > 0),
    envManaged: false,
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: "6mb" }));

  // Health
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Safe local SVG media previews (no data: URLs in client DOM)
  app.get("/api/demo-media/:name", (req, res) => {
    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (req.params.name === "brake.svg") {
      res.send(
        `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="220" viewBox="0 0 360 220"><rect width="100%" height="100%" fill="#1e293b"/><circle cx="180" cy="102" r="64" fill="#475569" stroke="#94a3b8" stroke-width="8"/><circle cx="180" cy="102" r="22" fill="#0f172a"/><path d="M218 54 A64 64 0 0 1 240 134" stroke="#ef4444" stroke-width="14" fill="none"/><text x="180" y="196" fill="#f8fafc" font-family="sans-serif" font-size="13" text-anchor="middle">Тежегіш колодкасы тексерілді</text></svg>`
      );
      return;
    }
    if (req.params.name === "oil.svg") {
      res.send(
        `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="220" viewBox="0 0 360 220"><rect width="100%" height="100%" fill="#0f172a"/><rect x="128" y="34" width="104" height="122" rx="12" fill="#d97706"/><text x="180" y="102" fill="#ffffff" font-family="sans-serif" font-weight="bold" font-size="20" text-anchor="middle">5W-30</text><text x="180" y="192" fill="#f8fafc" font-family="sans-serif" font-size="13" text-anchor="middle">Май деңгейі қалыпты</text></svg>`
      );
      return;
    }
    res.status(404).end();
  });

  // Safe uploaded image serving with strict filename & path confinement checks
  app.get("/api/uploads/:filename", (req, res) => {
    const filename = req.params.filename;
    if (!/^[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$/.test(filename)) {
      res.status(400).json({ error: "Жарамсыз файл атауы." });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: "Файл табылмады." });
      return;
    }
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.sendFile(resolved);
  });

  // Auth routes
  app.get("/api/auth/admin-status", (_req, res) => {
    res.json(getAdminAuthState());
  });

  app.post("/api/auth/claim-admin", (req, res) => {
    const { adminClaimed, envManaged } = getAdminAuthState();
    if (envManaged || adminClaimed) {
      res.status(409).json({ error: "Әкімші құпиясөзі бұрыннан орнатылған." });
      return;
    }
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: "Құпиясөз кемінде 6 таңбадан тұруы тиіс." });
      return;
    }

    const passwordHash = hashPassword(password);
    const result = db
      .prepare("UPDATE users SET password_hash = ? WHERE role = 'admin' AND password_hash = ''")
      .run(passwordHash);

    if (result.changes === 0) {
      res.status(409).json({ error: "Әкімші құпиясөзі бұрыннан орнатылған." });
      return;
    }

    const adminRow = db
      .prepare("SELECT * FROM users WHERE role = 'admin' LIMIT 1")
      .get() as UserRow | undefined;
    if (!adminRow) {
      res.status(500).json({ error: "Әкімші профилі табылмады." });
      return;
    }

    const token = signSessionToken(adminRow.id, adminRow.role);
    res.status(201).json({ token, user: toPublicUser(adminRow) });
  });

  app.post("/api/auth/register", (req, res) => {
    const name = sanitizeText(req.body?.name, 80);
    const phone = sanitizeText(req.body?.phone, 30);
    const email = sanitizeText(req.body?.email, 120).toLowerCase();
    const car = sanitizeText(req.body?.car, 80);
    const plate = sanitizeText(req.body?.plate, 24).toUpperCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!name || !phone || !email || !car || !plate) {
      res.status(400).json({ error: "Барлық міндетті өрістерді толтырыңыз." });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: "Email форматы дұрыс емес." });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: "Құпиясөз кемінде 6 таңба болуы тиіс." });
      return;
    }

    const normPhone = normalizePhone(phone);
    const existing = db
      .prepare("SELECT id FROM users WHERE LOWER(email) = ? OR REPLACE(phone, ' ', '') = ?")
      .get(email, normPhone) as { id: string } | undefined;

    if (existing) {
      res.status(409).json({ error: "Бұл email немесе телефон нөмірі бұрын тіркелген." });
      return;
    }

    const newId = getNextUserId();
    const passwordHash = hashPassword(password);
    const nowIso = new Date().toISOString();

    db.prepare(
      `INSERT INTO users (id, name, role, role_label, phone, email, car, plate, password_hash, created_at)
       VALUES (?, ?, 'client', 'Клиент', ?, ?, ?, ?, ?, ?)`
    ).run(newId, name, phone, email, car, plate, passwordHash, nowIso);

    const createdRow = db.prepare("SELECT * FROM users WHERE id = ?").get(newId) as unknown as UserRow;
    const token = signSessionToken(createdRow.id, createdRow.role);
    res.status(201).json({ token, user: toPublicUser(createdRow) });
  });

  app.post("/api/auth/login", (req, res) => {
    const identifier = sanitizeText(req.body?.identifier, 120);
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!identifier || !password) {
      res.status(400).json({ error: "Email/телефон және құпиясөзді енгізіңіз." });
      return;
    }

    const normEmail = identifier.toLowerCase();
    const normPhone = normalizePhone(identifier);

    const userRow = db
      .prepare("SELECT * FROM users WHERE LOWER(email) = ? OR REPLACE(phone, ' ', '') = ? LIMIT 1")
      .get(normEmail, normPhone) as UserRow | undefined;

    if (!userRow) {
      res.status(401).json({ error: "Email/телефон немесе құпиясөз қате." });
      return;
    }

    if (userRow.role === "admin") {
      const envPass = process.env.ADMIN_PASSCODE?.trim();
      if (envPass) {
        if (!verifyConstantTimeSecret(password, envPass)) {
          res.status(401).json({ error: "Email/телефон немесе құпиясөз қате." });
          return;
        }
      } else if (!userRow.password_hash) {
        res.status(403).json({
          error: "Әкімші құпиясөзі әлі орнатылмаған. Алдымен құпиясөзді орнатыңыз.",
          needsAdminSetup: true,
        });
        return;
      } else if (!verifyPassword(password, userRow.password_hash)) {
        res.status(401).json({ error: "Email/телефон немесе құпиясөз қате." });
        return;
      }
    } else {
      if (!userRow.password_hash || !verifyPassword(password, userRow.password_hash)) {
        res.status(401).json({ error: "Email/телефон немесе құпиясөз қате." });
        return;
      }
    }

    const token = signSessionToken(userRow.id, userRow.role);
    res.json({ token, user: toPublicUser(userRow) });
  });

  app.get("/api/auth/me", requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: toPublicUser(req.authUser!) });
  });

  app.put("/api/auth/profile", requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const name = sanitizeText(req.body?.name, 80) || user.name;
    const phone = sanitizeText(req.body?.phone, 30) || user.phone;
    const car = sanitizeText(req.body?.car, 80) || user.car;
    const plate = (sanitizeText(req.body?.plate, 24) || user.plate).toUpperCase();

    const duplicatePhone = db
      .prepare("SELECT id FROM users WHERE REPLACE(phone, ' ', '') = ? AND id != ?")
      .get(normalizePhone(phone), user.id) as { id: string } | undefined;
    if (duplicatePhone) {
      res.status(409).json({ error: "Бұл телефон нөмірі басқа аккаунтта қолданылады." });
      return;
    }

    db.prepare("UPDATE users SET name = ?, phone = ?, car = ?, plate = ? WHERE id = ?").run(
      name,
      phone,
      car,
      plate,
      user.id
    );
    const updated = db.prepare("SELECT * FROM users WHERE id = ?").get(user.id) as unknown as UserRow;
    res.json({ user: toPublicUser(updated) });
  });

  // Public portal routes
  app.get("/api/public/services", (_req, res) => {
    res.json({
      services: SERVICES,
      boxes: BOXES,
      slots: SLOTS,
      mechanics: MECHANICS,
      workingHours: getWorkingHours(),
    });
  });

  app.get("/api/public/slots", (req, res) => {
    const dateIso = sanitizeText(req.query.date, 20);
    const box = sanitizeText(req.query.box, 20);
    if (!dateIso || !BOXES.includes(box)) {
      res.json({ occupied: [] });
      return;
    }
    const rows = db
      .prepare(
        "SELECT time FROM orders WHERE date_iso = ? AND box = ? AND status != 'completed'"
      )
      .all(dateIso, box) as { time: string }[];
    res.json({ occupied: rows.map((r) => r.time) });
  });

  app.post("/api/public/bookings", (req, res) => {
    const authUser = resolveOptionalUser(req);
    const client = sanitizeText(req.body?.client, 80);
    const phone = sanitizeText(req.body?.phone, 30);
    const car = sanitizeText(req.body?.car, 80);
    const plate = sanitizeText(req.body?.plate, 24).toUpperCase();
    const serviceId = Number(req.body?.serviceId);
    const dateIso = sanitizeText(req.body?.dateIso, 20);
    const box = sanitizeText(req.body?.box, 20);
    const time = sanitizeText(req.body?.time, 10);
    const requestedMechanic = sanitizeText(req.body?.mechanic, 60);
    const mechanic = MECHANICS.includes(requestedMechanic)
      ? requestedMechanic
      : "Тағайындалмаған";

    if (!client || !phone || !car || !plate || !dateIso) {
      res.status(400).json({ error: "Барлық өрістерді толтырыңыз." });
      return;
    }
    const srv = SERVICES.find((s) => s.id === serviceId);
    if (!srv) {
      res.status(400).json({ error: "Қызмет түрін дұрыс таңдаңыз." });
      return;
    }
    if (!BOXES.includes(box) || !SLOTS.includes(time)) {
      res.status(400).json({ error: "Бокс немесе уақыт слоты жарамсыз." });
      return;
    }

    const conflict = db
      .prepare(
        "SELECT id FROM orders WHERE date_iso = ? AND box = ? AND time = ? AND status != 'completed'"
      )
      .get(dateIso, box, time) as { id: string } | undefined;
    if (conflict) {
      res.status(409).json({ error: "Бұл уақыт бос емес. Басқа слот таңдаңыз." });
      return;
    }

    const newId = getNextOrderId();
    const nowIso = new Date().toISOString();
    const dateFmt = formatDateDdMmYyyy(dateIso);

    db.prepare(
      `INSERT INTO orders (id, user_id, client, phone, car, plate, service_id, amount, status, date_fmt, date_iso, box, time, mechanic, comment, media_json, approved, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, '', '[]', NULL, ?)`
    ).run(
      newId,
      authUser?.id ?? null,
      client,
      phone,
      car,
      plate,
      srv.id,
      srv.price,
      dateFmt,
      dateIso,
      box,
      time,
      mechanic,
      nowIso
    );

    db.prepare(
      "INSERT INTO message_logs (time, channel, recipient, text, created_at) VALUES (?, 'WhatsApp', ?, ?, ?)"
    ).run(
      currentTimeHhMm(),
      client,
      `${newId} онлайн тапсырысы қабылданды (${box}, ${dateFmt} ${time}).`,
      nowIso
    );

    const created = db.prepare("SELECT * FROM orders WHERE id = ?").get(newId) as unknown as OrderRow;
    res.status(201).json({ order: toOrderRecord(created) });
  });

  app.get("/api/public/track", (req, res) => {
    const authUser = resolveOptionalUser(req);
    const raw = sanitizeText(req.query.q, 40).toUpperCase();
    if (!raw) {
      res.status(400).json({ error: "Тапсырыс нөмірін немесе мемлекеттік нөмірді енгізіңіз." });
      return;
    }

    const row = db
      .prepare(
        "SELECT * FROM orders WHERE UPPER(id) = ? OR UPPER(plate) = ? ORDER BY created_at DESC LIMIT 1"
      )
      .get(raw, raw) as OrderRow | undefined;

    if (!row) {
      res.status(404).json({ error: "Тапсырыс табылмады." });
      return;
    }

    const order = toOrderRecord(row);
    const canSeePhone =
      Boolean(authUser) && (authUser!.role === "admin" || authUser!.id === row.user_id);

    res.json({
      order: {
        ...order,
        phone: canSeePhone ? order.phone : "",
      },
    });
  });

  app.get("/api/public/car-passport", (req, res) => {
    const plate = sanitizeText(req.query.plate, 24).toUpperCase();
    if (!plate) {
      res.status(400).json({ error: "Мемлекеттік нөмірді енгізіңіз." });
      return;
    }

    const rows = db
      .prepare(
        "SELECT * FROM orders WHERE UPPER(plate) = ? ORDER BY date_iso DESC, created_at DESC LIMIT 20"
      )
      .all(plate) as unknown as OrderRow[];

    if (rows.length === 0) {
      res.status(404).json({ error: "Бұл мемлекеттік нөмір бойынша сервис тарихы табылмады." });
      return;
    }

    const entries = rows.map((row) => {
      const order = toOrderRecord(row);
      return {
        id: order.id,
        serviceId: order.serviceId,
        dateFmt: order.dateFmt,
        mechanic: order.mechanic,
        status: order.status,
        amount: order.amount,
        comment: order.comment,
        media: order.media,
      };
    });

    res.json({
      car: rows[0].car,
      plate: rows[0].plate,
      entries,
    });
  });

  app.post("/api/public/orders/:id/approve", (req, res) => {
    const authUser = resolveOptionalUser(req);
    const orderId = decodeURIComponent(req.params.id);
    const approved = Boolean(req.body?.approved);
    const plateCheck = sanitizeText(req.body?.plate, 24).toUpperCase();

    const row = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as OrderRow | undefined;
    if (!row) {
      res.status(404).json({ error: "Тапсырыс табылмады." });
      return;
    }

    const isOwner =
      Boolean(authUser) &&
      (authUser!.role === "admin" ||
        authUser!.id === row.user_id ||
        normalizePhone(authUser!.phone) === normalizePhone(row.phone));

    if (!isOwner && (!plateCheck || plateCheck !== row.plate.toUpperCase())) {
      res.status(403).json({ error: "Растау үшін көлік нөмірін тексеріңіз немесе жүйеге кіріңіз." });
      return;
    }

    const nextStatus: OrderStatus =
      approved && row.status === "pending" ? "in_progress" : row.status;

    db.prepare("UPDATE orders SET approved = ?, status = ? WHERE id = ?").run(
      approved ? 1 : 0,
      nextStatus,
      row.id
    );

    const updated = db.prepare("SELECT * FROM orders WHERE id = ?").get(row.id) as unknown as OrderRow;
    res.json({ order: toOrderRecord(updated) });
  });

  // Public spare parts store & online payment
  app.get("/api/public/parts", (_req, res) => {
    res.json({ parts: listParts() });
  });

  app.post("/api/public/parts-orders", (req, res) => {
    const authUser = resolveOptionalUser(req);
    const client = sanitizeText(req.body?.client, 80);
    const phone = sanitizeText(req.body?.phone, 30);
    const deliveryType = req.body?.deliveryType === "delivery" ? "delivery" : "pickup";
    const address = sanitizeText(req.body?.address, 160);
    const paymentMethod = req.body?.paymentMethod === "card" ? "card" : "kaspi";
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    if (!client || !phone) {
      res.status(400).json({ error: "Аты-жөніңіз бен телефон нөміріңізді енгізіңіз." });
      return;
    }
    if (deliveryType === "delivery" && !address) {
      res.status(400).json({ error: "Жеткізу мекенжайын көрсетіңіз." });
      return;
    }
    if (rawItems.length === 0 || rawItems.length > 20) {
      res.status(400).json({ error: "Себет бос немесе тауар саны дұрыс емес." });
      return;
    }

    const requested: { sku: string; qty: number }[] = [];
    for (const item of rawItems) {
      const sku = sanitizeText((item as { sku?: unknown })?.sku, 40);
      const qty = Number((item as { qty?: unknown })?.qty);
      if (!sku || !Number.isInteger(qty) || qty < 1 || qty > 50) {
        res.status(400).json({ error: "Тауар саны жарамсыз." });
        return;
      }
      const existingIdx = requested.findIndex((r) => r.sku === sku);
      if (existingIdx >= 0) {
        requested[existingIdx].qty += qty;
      } else {
        requested.push({ sku, qty });
      }
    }

    const nowIso = new Date().toISOString();
    const todayIso = nowIso.split("T")[0];
    const dateFmt = formatDateDdMmYyyy(todayIso);
    const verifiedItems: PartOrderItem[] = [];
    let totalAmount = 0;

    try {
      db.exec("BEGIN IMMEDIATE;");
      for (const reqItem of requested) {
        const partRow = db
          .prepare("SELECT sku, name, price, qty FROM parts WHERE sku = ?")
          .get(reqItem.sku) as
          | { sku: string; name: string; price: number; qty: number }
          | undefined;
        if (!partRow) {
          db.exec("ROLLBACK;");
          res.status(404).json({ error: `Бөлшек табылмады: ${reqItem.sku}` });
          return;
        }
        if (partRow.qty < reqItem.qty) {
          db.exec("ROLLBACK;");
          res.status(409).json({
            error: `"${partRow.name}" қоймада жеткіліксіз (қалғаны: ${partRow.qty} дана).`,
          });
          return;
        }
        const upd = db
          .prepare("UPDATE parts SET qty = qty - ? WHERE sku = ? AND qty >= ?")
          .run(reqItem.qty, partRow.sku, reqItem.qty);
        if (upd.changes === 0) {
          db.exec("ROLLBACK;");
          res.status(409).json({ error: `"${partRow.name}" қоймада жеткіліксіз.` });
          return;
        }
        verifiedItems.push({
          sku: partRow.sku,
          name: partRow.name,
          price: partRow.price,
          qty: reqItem.qty,
        });
        totalAmount += partRow.price * reqItem.qty;
      }

      const orderId = getNextPrefixedId("part_orders", "#PRT-", 100);
      db.prepare(
        `INSERT INTO part_orders (id, user_id, client, phone, delivery_type, address, payment_method, items_json, total_amount, status, date_fmt, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?)`
      ).run(
        orderId,
        authUser?.id ?? null,
        client,
        phone,
        deliveryType,
        deliveryType === "delivery" ? address : "Сервистен алып кету",
        paymentMethod,
        JSON.stringify(verifiedItems),
        totalAmount,
        dateFmt,
        nowIso
      );

      db.prepare(
        "INSERT INTO message_logs (time, channel, recipient, text, created_at) VALUES (?, 'Онлайн төлем', ?, ?, ?)"
      ).run(
        currentTimeHhMm(),
        client,
        `${orderId} бөлшектер төлемі (${paymentMethod === "kaspi" ? "Kaspi QR" : "Карта"}): ${totalAmount.toLocaleString("ru-RU")} ₸.`,
        nowIso
      );

      db.exec("COMMIT;");
      const created = db
        .prepare("SELECT * FROM part_orders WHERE id = ?")
        .get(orderId) as unknown as PartOrderRow;
      res.status(201).json({
        partOrder: toPartOrderRecord(created),
        parts: listParts(),
      });
    } catch {
      try {
        db.exec("ROLLBACK;");
      } catch {
        // ignore rollback error
      }
      res.status(500).json({ error: "Төлемді рәсімдеу кезінде қате орын алды." });
    }
  });

  // Public tow trucks & dispatch request
  app.get("/api/public/tow-trucks", (_req, res) => {
    res.json({ towTrucks: listTowTrucks() });
  });

  app.post("/api/public/tow-requests", (req, res) => {
    const authUser = resolveOptionalUser(req);
    const truckId = sanitizeText(req.body?.truckId, 24);
    const client = sanitizeText(req.body?.client, 80);
    const phone = sanitizeText(req.body?.phone, 30);
    const car = sanitizeText(req.body?.car, 80);
    const pickupAddress = sanitizeText(req.body?.pickupAddress, 180);
    const destination = sanitizeText(req.body?.destination, 180) || "AutoService орталығы";
    const note = sanitizeText(req.body?.note, 250);

    if (!truckId || !client || !phone || !car || !pickupAddress) {
      res.status(400).json({
        error: "Эвакуаторды, көлікті, телефонды және алып кету мекенжайын толтырыңыз.",
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const todayIso = nowIso.split("T")[0];
    const dateFmt = formatDateDdMmYyyy(todayIso);

    try {
      db.exec("BEGIN IMMEDIATE;");
      const truckRow = db
        .prepare("SELECT * FROM tow_trucks WHERE id = ?")
        .get(truckId) as unknown as TowTruckRow | undefined;

      if (!truckRow) {
        db.exec("ROLLBACK;");
        res.status(404).json({ error: "Таңдалған эвакуатор табылмады." });
        return;
      }
      if (truckRow.status !== "available") {
        db.exec("ROLLBACK;");
        res.status(409).json({
          error: "Бұл эвакуатор қазір бос емес. Бос эвакуаторды таңдаңыз.",
        });
        return;
      }

      const claimed = db
        .prepare("UPDATE tow_trucks SET status = 'busy' WHERE id = ? AND status = 'available'")
        .run(truckId);
      if (claimed.changes === 0) {
        db.exec("ROLLBACK;");
        res.status(409).json({
          error: "Бұл эвакуатор қазір бос емес. Басқасын таңдаңыз.",
        });
        return;
      }

      const requestId = getNextPrefixedId("tow_requests", "#TOW-", 100);
      db.prepare(
        `INSERT INTO tow_requests (id, user_id, truck_id, truck_name, client, phone, car, pickup_address, destination, note, price, status, date_fmt, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'dispatched', ?, ?)`
      ).run(
        requestId,
        authUser?.id ?? null,
        truckRow.id,
        truckRow.name,
        client,
        phone,
        car,
        pickupAddress,
        destination,
        note,
        truckRow.price,
        dateFmt,
        nowIso
      );

      db.prepare(
        "INSERT INTO message_logs (time, channel, recipient, text, created_at) VALUES (?, 'Эвакуатор', ?, ?, ?)"
      ).run(
        currentTimeHhMm(),
        client,
        `${requestId} сұранысы жіберілді: ${truckRow.name} (${truckRow.driver}) -> ${pickupAddress}.`,
        nowIso
      );

      db.exec("COMMIT;");
      const created = db
        .prepare("SELECT * FROM tow_requests WHERE id = ?")
        .get(requestId) as unknown as TowRequestRow;
      res.status(201).json({
        towRequest: toTowRequestRecord(created),
        towTrucks: listTowTrucks(),
      });
    } catch {
      try {
        db.exec("ROLLBACK;");
      } catch {
        // ignore rollback error
      }
      res.status(500).json({ error: "Эвакуатор сұранысын жіберу мүмкін болмады." });
    }
  });

  // Public customer reviews & repaired cars showcase
  app.get("/api/public/reviews", (_req, res) => {
    res.json({ reviews: listReviews() });
  });

  app.post("/api/public/reviews", (req, res) => {
    const authUser = resolveOptionalUser(req);
    const clientName = sanitizeText(req.body?.clientName, 80);
    const car = sanitizeText(req.body?.car, 80);
    const serviceId = Number(req.body?.serviceId);
    const ratingRaw = Number(req.body?.rating);
    const workDone = sanitizeText(req.body?.workDone, 300);
    const comment = sanitizeText(req.body?.comment, 500);
    const mechanic = sanitizeText(req.body?.mechanic, 60);
    const photoDataUrl = typeof req.body?.photoDataUrl === "string" ? req.body.photoDataUrl : "";

    if (!clientName || !car || !workDone || !comment) {
      res.status(400).json({
        error: "Аты-жөніңіз, автокөлік, жасалған жұмыс және пікір өрістерін толтырыңыз.",
      });
      return;
    }

    const srv = SERVICES.find((s) => s.id === serviceId);
    if (!srv) {
      res.status(400).json({ error: "Қызмет түрін дұрыс таңдаңыз." });
      return;
    }

    const rating = Number.isInteger(ratingRaw) && ratingRaw >= 1 && ratingRaw <= 5 ? ratingRaw : 5;

    let photoSrc = "";
    if (photoDataUrl) {
      const saved = saveBase64Upload(photoDataUrl);
      if (saved.error || !saved.src) {
        res.status(400).json({ error: saved.error || "Фото жүктелмеді." });
        return;
      }
      photoSrc = saved.src;
    }

    const newId = getNextPrefixedId("reviews", "#REV-", 104);
    const nowIso = new Date().toISOString();
    const dateFmt = formatDateDdMmYyyy(nowIso.split("T")[0]);

    db.prepare(
      `INSERT INTO reviews (id, user_id, client_name, car, service_id, service_name, rating, work_done, comment, photo_src, mechanic, date_fmt, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      newId,
      authUser?.id ?? null,
      clientName,
      car,
      srv.id,
      srv.name,
      rating,
      workDone,
      comment,
      photoSrc,
      mechanic || "AutoService шебері",
      dateFmt,
      nowIso
    );

    const created = db
      .prepare("SELECT * FROM reviews WHERE id = ?")
      .get(newId) as unknown as ReviewRow;
    res.status(201).json({
      review: toReviewRecord(created),
      reviews: listReviews(),
    });
  });

  // Public auto service specialists & ratings
  app.get("/api/public/specialists", (_req, res) => {
    res.json({ specialists: listSpecialists() });
  });

  app.post("/api/public/specialists/:id/rate", (req, res) => {
    const specId = sanitizeText(req.params.id, 24);
    const stars = Number(req.body?.rating);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      res.status(400).json({ error: "Баға 1 мен 5 аралығында болуы тиіс." });
      return;
    }

    try {
      db.exec("BEGIN IMMEDIATE;");
      const row = db
        .prepare("SELECT * FROM specialists WHERE id = ?")
        .get(specId) as unknown as SpecialistRow | undefined;
      if (!row) {
        db.exec("ROLLBACK;");
        res.status(404).json({ error: "Маман табылмады." });
        return;
      }
      const nextCount = row.rating_count + 1;
      const nextRating = Number(
        ((row.rating * row.rating_count + stars) / nextCount).toFixed(2)
      );
      db.prepare("UPDATE specialists SET rating = ?, rating_count = ? WHERE id = ?").run(
        nextRating,
        nextCount,
        specId
      );
      db.exec("COMMIT;");
      const updated = db
        .prepare("SELECT * FROM specialists WHERE id = ?")
        .get(specId) as unknown as SpecialistRow;
      res.json({
        specialist: toSpecialistRecord(updated),
        specialists: listSpecialists(),
      });
    } catch {
      try {
        db.exec("ROLLBACK;");
      } catch {
        // ignore rollback error
      }
      res.status(500).json({ error: "Бағаны сақтау мүмкін болмады." });
    }
  });

  // Authenticated client orders (service + parts + tow)
  app.get("/api/my/orders", requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const normPhone = normalizePhone(user.phone);
    const upperPlate = user.plate.toUpperCase();

    const rows = db
      .prepare(
        `SELECT * FROM orders
         WHERE user_id = ? OR REPLACE(phone, ' ', '') = ? OR UPPER(plate) = ?
         ORDER BY created_at DESC, id DESC`
      )
      .all(user.id, normPhone, upperPlate) as unknown as OrderRow[];

    const partRows = db
      .prepare(
        `SELECT * FROM part_orders
         WHERE user_id = ? OR REPLACE(phone, ' ', '') = ?
         ORDER BY created_at DESC, id DESC`
      )
      .all(user.id, normPhone) as unknown as PartOrderRow[];

    const towRows = db
      .prepare(
        `SELECT * FROM tow_requests
         WHERE user_id = ? OR REPLACE(phone, ' ', '') = ?
         ORDER BY created_at DESC, id DESC`
      )
      .all(user.id, normPhone) as unknown as TowRequestRow[];

    res.json({
      orders: rows.map(toOrderRecord),
      partOrders: partRows.map(toPartOrderRecord),
      towRequests: towRows.map(toTowRequestRecord),
    });
  });

  // Admin routes
  app.get("/api/admin/overview", requireAdmin, (_req, res) => {
    const orders = listOrders();
    const userRows = db
      .prepare("SELECT * FROM users WHERE role = 'client' ORDER BY created_at DESC")
      .all() as unknown as UserRow[];

    const clients: PublicUser[] = userRows.map((u) => {
      const cnt = orders.filter(
        (o) =>
          o.userId === u.id ||
          o.client === u.name ||
          normalizePhone(o.phone) === normalizePhone(u.phone)
      ).length;
      return toPublicUser(u, cnt);
    });

    res.json({
      orders,
      clients,
      parts: listParts(),
      partOrders: listPartOrders(),
      towTrucks: listTowTrucks(),
      towRequests: listTowRequests(),
      reviews: listReviews(),
      specialists: listSpecialists(),
      messageLogs: listMessageLogs(),
      workingHours: getWorkingHours(),
    });
  });

  app.post("/api/admin/orders", requireAdmin, (req, res) => {
    const client = sanitizeText(req.body?.client, 80);
    const phone = sanitizeText(req.body?.phone, 30);
    const car = sanitizeText(req.body?.car, 80);
    const plate = sanitizeText(req.body?.plate, 24).toUpperCase();
    const serviceId = Number(req.body?.serviceId);
    const dateIso = sanitizeText(req.body?.dateIso, 20);
    const box = sanitizeText(req.body?.box, 20);
    const time = sanitizeText(req.body?.time, 10);
    const mechanic = sanitizeText(req.body?.mechanic, 60) || "Тағайындалмаған";

    const srv = SERVICES.find((s) => s.id === serviceId);
    if (!client || !phone || !car || !plate || !dateIso || !srv) {
      res.status(400).json({ error: "Тапсырыс деректері толық емес." });
      return;
    }
    if (!BOXES.includes(box) || !SLOTS.includes(time)) {
      res.status(400).json({ error: "Бокс немесе уақыт жарамсыз." });
      return;
    }

    const linkedUser = db
      .prepare("SELECT id FROM users WHERE REPLACE(phone, ' ', '') = ? LIMIT 1")
      .get(normalizePhone(phone)) as { id: string } | undefined;

    const newId = getNextOrderId();
    const nowIso = new Date().toISOString();
    const dateFmt = formatDateDdMmYyyy(dateIso);

    db.prepare(
      `INSERT INTO orders (id, user_id, client, phone, car, plate, service_id, amount, status, date_fmt, date_iso, box, time, mechanic, comment, media_json, approved, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, '', '[]', NULL, ?)`
    ).run(
      newId,
      linkedUser?.id ?? null,
      client,
      phone,
      car,
      plate,
      srv.id,
      srv.price,
      dateFmt,
      dateIso,
      box,
      time,
      mechanic,
      nowIso
    );

    db.prepare(
      "INSERT INTO message_logs (time, channel, recipient, text, created_at) VALUES (?, 'WhatsApp', ?, ?, ?)"
    ).run(
      currentTimeHhMm(),
      client,
      `${newId} тапсырысы қабылданды (${box}, ${time}).`,
      nowIso
    );

    const created = db.prepare("SELECT * FROM orders WHERE id = ?").get(newId) as unknown as OrderRow;
    res.status(201).json({ order: toOrderRecord(created) });
  });

  app.post("/api/admin/media", requireAdmin, (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === "string" ? req.body.dataUrl : "";
    const caption = sanitizeText(req.body?.caption, 80) || "Фото есеп";
    const saved = saveBase64Upload(dataUrl);
    if (saved.error || !saved.src) {
      res.status(400).json({ error: saved.error || "Фото жүктелмеді." });
      return;
    }

    const item: MediaItem = {
      type: "image",
      src: saved.src,
      caption,
    };
    res.status(201).json({ media: item });
  });

  app.put("/api/admin/orders/:id", requireAdmin, (req, res) => {
    const orderId = decodeURIComponent(req.params.id);
    const existing = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as OrderRow | undefined;
    if (!existing) {
      res.status(404).json({ error: "Тапсырыс табылмады." });
      return;
    }

    const status = req.body?.status as OrderStatus;
    if (!VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: "Мәртебе жарамсыз." });
      return;
    }
    const mechanic = sanitizeText(req.body?.mechanic, 60) || existing.mechanic;
    const comment = sanitizeText(req.body?.comment, 600);
    const rawMedia = Array.isArray(req.body?.media) ? req.body.media : [];
    const media: MediaItem[] = rawMedia
      .filter(
        (m: unknown): m is MediaItem =>
          Boolean(m) &&
          typeof m === "object" &&
          (m as MediaItem).type === "image" &&
          typeof (m as MediaItem).src === "string" &&
          ((m as MediaItem).src.startsWith("/api/uploads/") ||
            (m as MediaItem).src.startsWith("/api/demo-media/")) &&
          typeof (m as MediaItem).caption === "string"
      )
      .slice(0, 12)
      .map((m: MediaItem) => ({
        type: "image",
        src: m.src,
        caption: m.caption.trim().slice(0, 80),
      }));

    db.prepare(
      "UPDATE orders SET status = ?, mechanic = ?, comment = ?, media_json = ? WHERE id = ?"
    ).run(status, mechanic, comment, JSON.stringify(media), orderId);

    const statusLabels: Record<OrderStatus, string> = {
      pending: "Қабылданды",
      diagnostics: "Диагностикада",
      in_progress: "Жөндеуде",
      completed: "Аяқталды",
    };

    db.prepare(
      "INSERT INTO message_logs (time, channel, recipient, text, created_at) VALUES (?, 'Telegram / WA', ?, ?, ?)"
    ).run(
      currentTimeHhMm(),
      existing.client,
      `${orderId} жаңартылды: ${statusLabels[status]}.${comment ? ` Есеп: ${comment}` : ""}`,
      new Date().toISOString()
    );

    const updated = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as unknown as OrderRow;
    res.json({ order: toOrderRecord(updated) });
  });

  app.post("/api/admin/orders/:id/notify", requireAdmin, (req, res) => {
    const orderId = decodeURIComponent(req.params.id);
    const channel = sanitizeText(req.body?.channel, 30) || "Telegram Bot";
    const row = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as OrderRow | undefined;
    if (!row) {
      res.status(404).json({ error: "Тапсырыс табылмады." });
      return;
    }

    const statusLabels: Record<OrderStatus, string> = {
      pending: "Қабылданды",
      diagnostics: "Диагностикада",
      in_progress: "Жөндеуде",
      completed: "Аяқталды",
    };

    db.prepare(
      "INSERT INTO message_logs (time, channel, recipient, text, created_at) VALUES (?, ?, ?, ?, ?)"
    ).run(
      currentTimeHhMm(),
      channel,
      row.client,
      `Құрметті ${row.client}, ${row.car} көлігіңіз бойынша ${row.id} тапсырысы: ${statusLabels[row.status]}.`,
      new Date().toISOString()
    );

    res.json({ ok: true, messageLogs: listMessageLogs() });
  });

  app.patch("/api/admin/parts/:sku", requireAdmin, (req, res) => {
    const sku = decodeURIComponent(req.params.sku);
    const delta = Number(req.body?.delta);
    if (!Number.isInteger(delta) || Math.abs(delta) > 100) {
      res.status(400).json({ error: "Қалдық өзгерісі жарамсыз." });
      return;
    }

    const part = db.prepare("SELECT * FROM parts WHERE sku = ?").get(sku) as
      | { sku: string; qty: number }
      | undefined;
    if (!part) {
      res.status(404).json({ error: "Бөлшек табылмады." });
      return;
    }

    const nextQty = Math.max(0, part.qty + delta);
    db.prepare("UPDATE parts SET qty = ? WHERE sku = ?").run(nextQty, sku);
    res.json({ parts: listParts() });
  });

  app.patch("/api/admin/tow-trucks/:id", requireAdmin, (req, res) => {
    const truckId = decodeURIComponent(req.params.id);
    const status = req.body?.status as TowTruckStatus;
    if (status !== "available" && status !== "busy") {
      res.status(400).json({ error: "Мәртебе жарамсыз." });
      return;
    }
    const upd = db.prepare("UPDATE tow_trucks SET status = ? WHERE id = ?").run(status, truckId);
    if (upd.changes === 0) {
      res.status(404).json({ error: "Эвакуатор табылмады." });
      return;
    }
    res.json({ towTrucks: listTowTrucks() });
  });

  app.patch("/api/admin/tow-requests/:id", requireAdmin, (req, res) => {
    const reqId = decodeURIComponent(req.params.id);
    const status = req.body?.status as TowRequestStatus;
    if (status !== "dispatched" && status !== "on_way" && status !== "completed") {
      res.status(400).json({ error: "Сұраныс мәртебесі жарамсыз." });
      return;
    }
    const existing = db
      .prepare("SELECT * FROM tow_requests WHERE id = ?")
      .get(reqId) as unknown as TowRequestRow | undefined;
    if (!existing) {
      res.status(404).json({ error: "Сұраныс табылмады." });
      return;
    }
    db.prepare("UPDATE tow_requests SET status = ? WHERE id = ?").run(status, reqId);
    if (status === "completed") {
      db.prepare("UPDATE tow_trucks SET status = 'available' WHERE id = ?").run(existing.truck_id);
    }
    res.json({
      towRequests: listTowRequests(),
      towTrucks: listTowTrucks(),
    });
  });

  app.patch("/api/admin/part-orders/:id", requireAdmin, (req, res) => {
    const orderId = decodeURIComponent(req.params.id);
    const status = req.body?.status === "issued" ? "issued" : "paid";
    const upd = db.prepare("UPDATE part_orders SET status = ? WHERE id = ?").run(status, orderId);
    if (upd.changes === 0) {
      res.status(404).json({ error: "Тапсырыс табылмады." });
      return;
    }
    res.json({ partOrders: listPartOrders() });
  });

  app.delete("/api/admin/logs", requireAdmin, (_req, res) => {
    db.exec("DELETE FROM message_logs;");
    res.json({ ok: true });
  });

  app.put("/api/admin/settings", requireAdmin, (req, res) => {
    const workingHours = sanitizeText(req.body?.workingHours, 60);
    if (!workingHours) {
      res.status(400).json({ error: "Жұмыс режимін енгізіңіз." });
      return;
    }
    db.prepare(
      "INSERT INTO settings (key, value) VALUES ('working_hours', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    ).run(workingHours);
    res.json({ workingHours });
  });

  app.post("/api/admin/reset-demo", requireAdmin, (_req, res) => {
    seedSampleData(true);
    res.json({ ok: true });
  });

  app.delete("/api/admin/reviews/:id", requireAdmin, (req, res) => {
    const reviewId = decodeURIComponent(req.params.id);
    const del = db.prepare("DELETE FROM reviews WHERE id = ?").run(reviewId);
    if (del.changes === 0) {
      res.status(404).json({ error: "Пікір табылмады." });
      return;
    }
    res.json({ reviews: listReviews() });
  });

  app.get("/api/admin/export-project", requireAdmin, (_req, res) => {
    try {
      const rootDir = process.cwd();
      const allowRootFiles = [
        "index.html",
        "package.json",
        "tsconfig.json",
        "vite.config.ts",
        ".env.example",
        ".gitignore",
        "metadata.json",
        "server.ts",
      ];

      const entries: ZipEntry[] = [];
      for (const file of allowRootFiles) {
        const full = path.resolve(rootDir, file);
        if (!full.startsWith(rootDir + path.sep)) continue;
        if (fs.existsSync(full) && fs.statSync(full).isFile()) {
          entries.push({ name: file, data: fs.readFileSync(full) });
        }
      }

      const srcDir = path.resolve(rootDir, "src");
      function walkDir(dir: string) {
        for (const dirent of fs.readdirSync(dir, { withFileTypes: true })) {
          if (dirent.name.startsWith(".") || dirent.isSymbolicLink()) continue;
          const full = path.resolve(dir, dirent.name);
          if (!full.startsWith(srcDir + path.sep)) continue;
          if (dirent.isDirectory()) {
            walkDir(full);
          } else if (dirent.isFile()) {
            const rel = path.relative(rootDir, full).replace(/\\/g, "/");
            entries.push({ name: rel, data: fs.readFileSync(full) });
          }
        }
      }
      if (fs.existsSync(srcDir)) {
        walkDir(srcDir);
      }

      const zipBuf = createZipBuffer(entries);
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", 'attachment; filename="autoservice-project.zip"');
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.send(zipBuf);
    } catch {
      res.status(500).json({ error: "ZIP мұрағатын жасау мүмкін болмады." });
    }
  });

  // Vite in dev, static dist in prod
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AutoService server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
