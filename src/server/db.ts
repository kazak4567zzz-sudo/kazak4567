import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type {
  MediaItem,
  MessageLogRecord,
  OrderRecord,
  OrderStatus,
  PartOrderItem,
  PartOrderRecord,
  PartOrderStatus,
  PartRecord,
  PublicUser,
  ReviewRecord,
  ServiceItem,
  SpecialistRecord,
  TowRequestRecord,
  TowRequestStatus,
  TowTruckRecord,
  TowTruckStatus,
  UserRole,
} from "../shared/types.ts";

export const BOXES = ["Бокс 1", "Бокс 2", "Бокс 3"];
export const SLOTS = ["09:00", "10:30", "12:00", "14:00", "15:30", "17:00"];
export const MECHANICS = [
  "Тағайындалмаған",
  "Қайрат Б.",
  "Дәурен Т.",
  "Ержан М.",
  "Алексей В.",
];

export const SERVICES: ServiceItem[] = [
  { id: 1, cat: "Техникалық қызмет", name: "Май ауыстыру", price: 25000, duration: "45 мин" },
  { id: 2, cat: "Диагностика", name: "Толық диагностика", price: 15000, duration: "40 мин" },
  { id: 3, cat: "Тежегіш жүйесі", name: "Тежегіш жүйесін жөндеу", price: 45000, duration: "1.5 сағ" },
  { id: 4, cat: "Агрегат жөндеу", name: "Қозғалтқыш жөндеу", price: 85000, duration: "1-2 күн" },
  { id: 5, cat: "Электрика", name: "Электрика жөндеу", price: 35000, duration: "1.5 сағ" },
  { id: 6, cat: "Жүріс бөлігі", name: "Ходовая бөлігін жөндеу", price: 40000, duration: "2 сағ" },
];

export const DATA_DIR = path.resolve(process.cwd(), "data");
export const UPLOADS_DIR = path.resolve(DATA_DIR, "uploads");
const DB_PATH = path.resolve(DATA_DIR, "autoservice.db");

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    role_label TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    car TEXT NOT NULL,
    plate TEXT NOT NULL,
    password_hash TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    client TEXT NOT NULL,
    phone TEXT NOT NULL,
    car TEXT NOT NULL,
    plate TEXT NOT NULL,
    service_id INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    status TEXT NOT NULL,
    date_fmt TEXT NOT NULL,
    date_iso TEXT NOT NULL,
    box TEXT NOT NULL,
    time TEXT NOT NULL,
    mechanic TEXT NOT NULL,
    comment TEXT NOT NULL DEFAULT '',
    media_json TEXT NOT NULL DEFAULT '[]',
    approved INTEGER,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS parts (
    sku TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    price INTEGER NOT NULL,
    qty INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS part_orders (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    client TEXT NOT NULL,
    phone TEXT NOT NULL,
    delivery_type TEXT NOT NULL,
    address TEXT NOT NULL DEFAULT '',
    payment_method TEXT NOT NULL,
    items_json TEXT NOT NULL,
    total_amount INTEGER NOT NULL,
    status TEXT NOT NULL,
    date_fmt TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS tow_trucks (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    truck_type TEXT NOT NULL,
    driver TEXT NOT NULL,
    capacity TEXT NOT NULL,
    eta_min INTEGER NOT NULL,
    price INTEGER NOT NULL,
    status TEXT NOT NULL,
    plate TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS tow_requests (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    truck_id TEXT NOT NULL,
    truck_name TEXT NOT NULL,
    client TEXT NOT NULL,
    phone TEXT NOT NULL,
    car TEXT NOT NULL,
    pickup_address TEXT NOT NULL,
    destination TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    price INTEGER NOT NULL,
    status TEXT NOT NULL,
    date_fmt TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS message_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    time TEXT NOT NULL,
    channel TEXT NOT NULL,
    recipient TEXT NOT NULL,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    client_name TEXT NOT NULL,
    car TEXT NOT NULL,
    service_id INTEGER NOT NULL,
    service_name TEXT NOT NULL,
    rating INTEGER NOT NULL,
    work_done TEXT NOT NULL,
    comment TEXT NOT NULL,
    photo_src TEXT NOT NULL DEFAULT '',
    mechanic TEXT NOT NULL DEFAULT '',
    date_fmt TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS specialists (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    short_name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    bio TEXT NOT NULL,
    experience_years INTEGER NOT NULL,
    completed_jobs INTEGER NOT NULL,
    rating REAL NOT NULL,
    rating_count INTEGER NOT NULL,
    primary_service_id INTEGER NOT NULL,
    photo_src TEXT NOT NULL,
    brands TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

export interface UserRow {
  id: string;
  name: string;
  role: UserRole;
  role_label: string;
  phone: string;
  email: string;
  car: string;
  plate: string;
  password_hash: string;
  created_at: string;
}

export interface OrderRow {
  id: string;
  user_id: string | null;
  client: string;
  phone: string;
  car: string;
  plate: string;
  service_id: number;
  amount: number;
  status: OrderStatus;
  date_fmt: string;
  date_iso: string;
  box: string;
  time: string;
  mechanic: string;
  comment: string;
  media_json: string;
  approved: number | null;
  created_at: string;
}

export interface PartOrderRow {
  id: string;
  user_id: string | null;
  client: string;
  phone: string;
  delivery_type: "pickup" | "delivery";
  address: string;
  payment_method: "kaspi" | "card";
  items_json: string;
  total_amount: number;
  status: PartOrderStatus;
  date_fmt: string;
  created_at: string;
}

export interface TowTruckRow {
  id: string;
  name: string;
  truck_type: string;
  driver: string;
  capacity: string;
  eta_min: number;
  price: number;
  status: TowTruckStatus;
  plate: string;
}

export interface TowRequestRow {
  id: string;
  user_id: string | null;
  truck_id: string;
  truck_name: string;
  client: string;
  phone: string;
  car: string;
  pickup_address: string;
  destination: string;
  note: string;
  price: number;
  status: TowRequestStatus;
  date_fmt: string;
  created_at: string;
}

export interface ReviewRow {
  id: string;
  user_id: string | null;
  client_name: string;
  car: string;
  service_id: number;
  service_name: string;
  rating: number;
  work_done: string;
  comment: string;
  photo_src: string;
  mechanic: string;
  date_fmt: string;
  created_at: string;
}

export interface SpecialistRow {
  id: string;
  name: string;
  short_name: string;
  specialty: string;
  bio: string;
  experience_years: number;
  completed_jobs: number;
  rating: number;
  rating_count: number;
  primary_service_id: number;
  photo_src: string;
  brands: string;
}

export function toPublicUser(row: UserRow, orderCount?: number): PublicUser {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    roleLabel: row.role_label,
    phone: row.phone,
    email: row.email,
    car: row.car,
    plate: row.plate,
    ...(orderCount !== undefined ? { orderCount } : {}),
  };
}

export function toOrderRecord(row: OrderRow): OrderRecord {
  let media: MediaItem[] = [];
  try {
    const parsed = JSON.parse(row.media_json);
    if (Array.isArray(parsed)) {
      media = parsed.filter(
        (m): m is MediaItem =>
          m &&
          m.type === "image" &&
          typeof m.src === "string" &&
          m.src.startsWith("/api/") &&
          typeof m.caption === "string"
      );
    }
  } catch {
    media = [];
  }
  return {
    id: row.id,
    userId: row.user_id,
    client: row.client,
    phone: row.phone,
    car: row.car,
    plate: row.plate,
    serviceId: row.service_id,
    amount: row.amount,
    status: row.status,
    dateFmt: row.date_fmt,
    dateIso: row.date_iso,
    box: row.box,
    time: row.time,
    mechanic: row.mechanic,
    comment: row.comment,
    media,
    approved: row.approved === null ? null : row.approved === 1,
  };
}

export function toPartOrderRecord(row: PartOrderRow): PartOrderRecord {
  let items: PartOrderItem[] = [];
  try {
    const parsed = JSON.parse(row.items_json);
    if (Array.isArray(parsed)) {
      items = parsed;
    }
  } catch {
    items = [];
  }
  return {
    id: row.id,
    userId: row.user_id,
    client: row.client,
    phone: row.phone,
    deliveryType: row.delivery_type,
    address: row.address,
    paymentMethod: row.payment_method,
    items,
    totalAmount: row.total_amount,
    status: row.status,
    dateFmt: row.date_fmt,
    createdAt: row.created_at,
  };
}

export function toTowTruckRecord(row: TowTruckRow): TowTruckRecord {
  return {
    id: row.id,
    name: row.name,
    truckType: row.truck_type,
    driver: row.driver,
    capacity: row.capacity,
    etaMin: row.eta_min,
    price: row.price,
    status: row.status,
    plate: row.plate,
  };
}

export function toTowRequestRecord(row: TowRequestRow): TowRequestRecord {
  return {
    id: row.id,
    userId: row.user_id,
    truckId: row.truck_id,
    truckName: row.truck_name,
    client: row.client,
    phone: row.phone,
    car: row.car,
    pickupAddress: row.pickup_address,
    destination: row.destination,
    note: row.note,
    price: row.price,
    status: row.status,
    dateFmt: row.date_fmt,
    createdAt: row.created_at,
  };
}

export function toSpecialistRecord(row: SpecialistRow): SpecialistRecord {
  return {
    id: row.id,
    name: row.name,
    shortName: row.short_name,
    specialty: row.specialty,
    bio: row.bio,
    experienceYears: row.experience_years,
    completedJobs: row.completed_jobs,
    rating: Number(row.rating.toFixed(1)),
    ratingCount: row.rating_count,
    primaryServiceId: row.primary_service_id,
    photoSrc: row.photo_src,
    brands: row.brands,
  };
}

export function toReviewRecord(row: ReviewRow): ReviewRecord {
  return {
    id: row.id,
    userId: row.user_id,
    clientName: row.client_name,
    car: row.car,
    serviceId: row.service_id,
    serviceName: row.service_name,
    rating: row.rating,
    workDone: row.work_done,
    comment: row.comment,
    photoSrc: row.photo_src,
    mechanic: row.mechanic,
    dateFmt: row.date_fmt,
    createdAt: row.created_at,
  };
}

export function formatDateDdMmYyyy(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export function seedSampleData(forceReset = false): void {
  const nowIso = new Date().toISOString();
  const todayIso = nowIso.split("T")[0];
  const todayFmt = formatDateDdMmYyyy(todayIso);

  const adminExists = db
    .prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1")
    .get() as { id: string } | undefined;

  if (!adminExists) {
    db.prepare(
      `INSERT INTO users (id, name, role, role_label, phone, email, car, plate, password_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      "USR-01",
      "Әкімші",
      "admin",
      "Администратор",
      "+7 700 000 00 00",
      "admin@autoservice.kz",
      "-",
      "-",
      "",
      nowIso
    );
  }

  const userCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'client'").get() as { cnt: number }
  ).cnt;

  if (userCount === 0) {
    const insertUser = db.prepare(
      `INSERT OR IGNORE INTO users (id, name, role, role_label, phone, email, car, plate, password_hash, created_at)
       VALUES (?, ?, 'client', 'Клиент', ?, ?, ?, ?, '', ?)`
    );
    insertUser.run("USR-02", "Асқар Әлиев", "+7 701 111 22 33", "askar@mail.kz", "Toyota Camry 70", "777 AAA 01", nowIso);
    insertUser.run("USR-03", "Нұрлан Сәрсенов", "+7 702 333 44 55", "nurlan@mail.kz", "Hyundai Tucson", "540 KZA 02", nowIso);
    insertUser.run("USR-04", "Марат Омаров", "+7 777 555 66 77", "marat@mail.kz", "Kia K5", "123 BDA 01", nowIso);
  }

  const orderCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM orders").get() as { cnt: number }
  ).cnt;

  if (forceReset || orderCount === 0) {
    if (forceReset) {
      db.exec(
        "DELETE FROM orders; DELETE FROM parts; DELETE FROM part_orders; DELETE FROM tow_trucks; DELETE FROM tow_requests; DELETE FROM reviews; DELETE FROM message_logs;"
      );
    }

    const insertOrder = db.prepare(
      `INSERT INTO orders (id, user_id, client, phone, car, plate, service_id, amount, status, date_fmt, date_iso, box, time, mechanic, comment, media_json, approved, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    insertOrder.run(
      "#0128",
      "USR-02",
      "Асқар Әлиев",
      "+7 701 111 22 33",
      "Toyota Camry 70",
      "777 AAA 01",
      1,
      25000,
      "completed",
      todayFmt,
      todayIso,
      "Бокс 1",
      "09:00",
      "Қайрат Б.",
      "Май мен сүзгілер толық ауыстырылды.",
      JSON.stringify([{ type: "image", src: "/api/demo-media/oil.svg", caption: "Жаңа май құйылды" }]),
      1,
      nowIso
    );
    insertOrder.run(
      "#0127",
      "USR-03",
      "Нұрлан Сәрсенов",
      "+7 702 333 44 55",
      "Hyundai Tucson",
      "540 KZA 02",
      2,
      15000,
      "in_progress",
      todayFmt,
      todayIso,
      "Бокс 2",
      "10:30",
      "Дәурен Т.",
      "Компьютерлік диагностика және тежегіш тексерісі.",
      JSON.stringify([{ type: "image", src: "/api/demo-media/brake.svg", caption: "Тежегіш колодкасы" }]),
      null,
      nowIso
    );
    insertOrder.run(
      "#0126",
      "USR-04",
      "Марат Омаров",
      "+7 777 555 66 77",
      "Kia K5",
      "123 BDA 01",
      3,
      45000,
      "pending",
      todayFmt,
      todayIso,
      "Бокс 3",
      "12:00",
      "Ержан М.",
      "",
      "[]",
      null,
      nowIso
    );
    insertOrder.run(
      "#0125",
      null,
      "Ержан Ахметов",
      "+7 705 777 88 99",
      "BMW X5",
      "888 MNA 05",
      4,
      85000,
      "in_progress",
      todayFmt,
      todayIso,
      "Бокс 1",
      "14:00",
      "Қайрат Б.",
      "Қозғалтқыш тығыздағышын ауыстыру жүріп жатыр.",
      "[]",
      1,
      nowIso
    );
    insertOrder.run(
      "#0124",
      null,
      "Азамат Беков",
      "+7 707 999 00 11",
      "Lexus RX 350",
      "321 ZZZ 02",
      5,
      35000,
      "completed",
      todayFmt,
      todayIso,
      "Бокс 2",
      "15:30",
      "Алексей В.",
      "Электр сымдары қалпына келтірілді.",
      "[]",
      1,
      nowIso
    );

    const insertPart = db.prepare(
      `INSERT OR IGNORE INTO parts (sku, name, price, qty) VALUES (?, ?, ?, ?)`
    );
    insertPart.run("OIL-5W30", "Мотор майы 5W-30 (4L)", 18500, 14);
    insertPart.run("FLT-012", "Май сүзгісі (Toyota / Lexus)", 4200, 22);
    insertPart.run("BRK-405", "Алдыңғы тежегіш колодкасы", 16000, 5);
    insertPart.run("SPK-990", "Иридий оталдыру шамы (дана)", 4800, 18);

    const insertLog = db.prepare(
      `INSERT INTO message_logs (time, channel, recipient, text, created_at) VALUES (?, ?, ?, ?, ?)`
    );
    insertLog.run("10:15", "WhatsApp", "Асқар Әлиев", "#0128 тапсырысы аяқталды. Сомасы: 25 000 ₸.", nowIso);
    insertLog.run("11:05", "Telegram", "Нұрлан Сәрсенов", "#0127 тапсырысы бойынша фото-есеп жүктелді.", nowIso);
  }

  const towCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM tow_trucks").get() as { cnt: number }
  ).cnt;
  if (towCount === 0) {
    const insertTruck = db.prepare(
      `INSERT INTO tow_trucks (id, name, truck_type, driver, capacity, eta_min, price, status, plate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insertTruck.run("TOW-01", "Mercedes-Benz Atego", "Жылжымалы платформа", "Ерлан Қ.", "3.5 т", 15, 12000, "available", "015 EVC 01");
    insertTruck.run("TOW-02", "Hyundai HD78", "Кран-манипулятор", "Тимур Б.", "4.5 т", 20, 15000, "available", "208 EVC 01");
    insertTruck.run("TOW-03", "JAC N56", "Қалалық жедел эвакуатор", "Нұрсұлтан А.", "3.0 т", 35, 11000, "busy", "441 EVC 01");
    insertTruck.run("TOW-04", "MAN TGL", "Кроссовер / Жол талғамайтын", "Серік М.", "5.0 т", 25, 18000, "available", "770 EVC 01");
  }

  const reviewCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM reviews").get() as { cnt: number }
  ).cnt;
  if (reviewCount === 0) {
    const insertReview = db.prepare(
      `INSERT INTO reviews (id, user_id, client_name, car, service_id, service_name, rating, work_done, comment, photo_src, mechanic, date_fmt, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insertReview.run(
      "#REV-0104",
      "USR-02",
      "Асқар Әлиев",
      "Toyota Camry 70",
      1,
      "Май ауыстыру",
      5,
      "Мотор майы 5W-30 толық ауыстырылды, май және ауа сүзгілері жаңартылып, қозғалтқыш бөлімі тазаланды.",
      "Май ауыстырдым, қатты ұнады! Шеберлер бәрін ұқыпты жасап, фото-есебін жіберді. Уақытында шықтым.",
      "/src/assets/images/repaired_camry_engine_bay_1796417952283.jpg",
      "Қайрат Б.",
      todayFmt,
      nowIso
    );
    insertReview.run(
      "#REV-0103",
      "USR-03",
      "Нұрлан Сәрсенов",
      "Hyundai Tucson",
      2,
      "Толық диагностика",
      5,
      "Компьютерлік OBD-II диагностика, жүріс бөлігін тексеру және электронды жүйе қателіктерін жою орындалды.",
      "Көліктің ақауын 30 минутта дәл тауып берді. Артық шығынсыз, нақты не істеу керегін түсіндірді.",
      "/src/assets/images/repaired_tucson_diagnostics_1796417953205.jpg",
      "Дәурен Т.",
      todayFmt,
      nowIso
    );
    insertReview.run(
      "#REV-0102",
      null,
      "Азамат Беков",
      "Lexus RX 350",
      3,
      "Тежегіш жүйесін жөндеу",
      5,
      "Алдыңғы желдетілетін тежегіш дискілері мен колодкалар ауыстырылды, суппорт майланып, жүйе ауасы шығарылды.",
      "Тежегіш басу кезіндегі діріл толық кетті. Жаңа диск пен суппорттың фотосын көріп көңілім тыныш болды.",
      "/src/assets/images/repaired_lexus_brakes_1796417953055.jpg",
      "Ержан М.",
      todayFmt,
      nowIso
    );
    insertReview.run(
      "#REV-0101",
      "USR-04",
      "Марат Омаров",
      "Kia K5",
      6,
      "Ходовая бөлігін жөндеу",
      5,
      "Алдыңғы амортизаторлар, шаровой тіректер ауыстырылды, дөңгелектер теңгеріліп, развал-схождение жасалды.",
      "Жүріс бөлігіндегі тықыл мүлде жоғалды. Жөндеуден кейін көлікті таза күйде тапсырды, рақмет!",
      "/src/assets/images/repaired_kia_finished_bay_1796417954063.jpg",
      "Алексей В.",
      todayFmt,
      nowIso
    );
  }

  const specialistCount = (
    db.prepare("SELECT COUNT(*) as cnt FROM specialists").get() as { cnt: number }
  ).cnt;
  if (specialistCount === 0) {
    const insertSpec = db.prepare(
      `INSERT INTO specialists (id, name, short_name, specialty, bio, experience_years, completed_jobs, rating, rating_count, primary_service_id, photo_src, brands)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insertSpec.run(
      "SPC-01",
      "Қайрат Бекболатов",
      "Қайрат Б.",
      "Қозғалтқыш және ТО шебері",
      "Бензинді және гибридті қозғалтқыштарды күрделі жөндеу, май ауыстыру және ГРМ реттеу бойынша аға шебер.",
      11,
      1420,
      4.9,
      64,
      1,
      "/src/assets/images/specialist_kairat_engine_1796419475276.jpg",
      "Toyota · Lexus · Hyundai"
    );
    insertSpec.run(
      "SPC-02",
      "Дәурен Төлегенов",
      "Дәурен Т.",
      "Компьютерлік диагност-электрик",
      "Bosch және Launch дилерлік сканерлерімен электронды жүйелерді, сымдар мен датчиктерді дәл диагностикалау.",
      8,
      1180,
      4.8,
      51,
      2,
      "/src/assets/images/specialist_dauren_diag_1796419475552.jpg",
      "Kia · Hyundai · VAG · BMW"
    );
    insertSpec.run(
      "SPC-03",
      "Ержан Мұқашев",
      "Ержан М.",
      "Тежегіш және ходовая шебері",
      "Тежегіш жүйесі, суппорттар, амортизаторлар және жүріс бөлігін толық қалпына келтіру маманы.",
      9,
      1310,
      5.0,
      58,
      3,
      "/src/assets/images/specialist_yerzhan_chassis_1796419476238.jpg",
      "Toyota Prado · Lexus · Kia"
    );
    insertSpec.run(
      "SPC-04",
      "Алексей Воронцов",
      "Алексей В.",
      "Агрегат және АКПП маманы",
      "Автоматты беріліс қорабы (АКПП), вариатор және толық жетек тораптарын жөндеу бойынша жетекші инженер.",
      14,
      1650,
      4.9,
      72,
      4,
      "/src/assets/images/specialist_alexey_gearbox_1796419476349.jpg",
      "Mercedes · BMW · Lexus · Toyota"
    );
  }

  const settingExists = db
    .prepare("SELECT value FROM settings WHERE key = 'working_hours'")
    .get() as { value: string } | undefined;
  if (!settingExists) {
    db.prepare("INSERT INTO settings (key, value) VALUES ('working_hours', ?)").run(
      "09:00 – 19:00"
    );
  }
}

export function getWorkingHours(): string {
  const row = db
    .prepare("SELECT value FROM settings WHERE key = 'working_hours'")
    .get() as { value: string } | undefined;
  return row?.value || "09:00 – 19:00";
}

export function getNextPrefixedId(
  table: "orders" | "part_orders" | "tow_requests" | "reviews",
  prefix: string,
  base: number
): string {
  const rows = db.prepare(`SELECT id FROM ${table}`).all() as { id: string }[];
  let maxNum = base;
  for (const r of rows) {
    const n = Number.parseInt(r.id.replace(/\D/g, ""), 10);
    if (!Number.isNaN(n) && n > maxNum) {
      maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(4, "0")}`;
}

export function getNextOrderId(): string {
  return getNextPrefixedId("orders", "#", 128);
}

export function getNextUserId(): string {
  const rows = db.prepare("SELECT id FROM users").all() as { id: string }[];
  let maxNum = 4;
  for (const r of rows) {
    const n = Number.parseInt(r.id.replace(/\D/g, ""), 10);
    if (!Number.isNaN(n) && n > maxNum) {
      maxNum = n;
    }
  }
  return `USR-${String(maxNum + 1).padStart(2, "0")}`;
}

export function listMessageLogs(): MessageLogRecord[] {
  return db
    .prepare("SELECT id, time, channel, recipient, text FROM message_logs ORDER BY id DESC LIMIT 50")
    .all() as unknown as MessageLogRecord[];
}

export function listParts(): PartRecord[] {
  return db
    .prepare("SELECT sku, name, price, qty FROM parts ORDER BY sku ASC")
    .all() as unknown as PartRecord[];
}

export function listOrders(): OrderRecord[] {
  const rows = db
    .prepare("SELECT * FROM orders ORDER BY created_at DESC, id DESC")
    .all() as unknown as OrderRow[];
  return rows.map(toOrderRecord);
}

export function listPartOrders(): PartOrderRecord[] {
  const rows = db
    .prepare("SELECT * FROM part_orders ORDER BY created_at DESC, id DESC")
    .all() as unknown as PartOrderRow[];
  return rows.map(toPartOrderRecord);
}

export function listTowTrucks(): TowTruckRecord[] {
  const rows = db
    .prepare("SELECT * FROM tow_trucks ORDER BY id ASC")
    .all() as unknown as TowTruckRow[];
  return rows.map(toTowTruckRecord);
}

export function listTowRequests(): TowRequestRecord[] {
  const rows = db
    .prepare("SELECT * FROM tow_requests ORDER BY created_at DESC, id DESC")
    .all() as unknown as TowRequestRow[];
  return rows.map(toTowRequestRecord);
}

export function listReviews(): ReviewRecord[] {
  const rows = db
    .prepare("SELECT * FROM reviews ORDER BY created_at DESC, id DESC")
    .all() as unknown as ReviewRow[];
  return rows.map(toReviewRecord);
}

export function listSpecialists(): SpecialistRecord[] {
  const rows = db
    .prepare("SELECT * FROM specialists ORDER BY rating DESC, rating_count DESC, id ASC")
    .all() as unknown as SpecialistRow[];
  return rows.map(toSpecialistRecord);
}

seedSampleData(false);
