export type UserRole = "admin" | "client";

export type OrderStatus = "pending" | "diagnostics" | "in_progress" | "completed";

export interface PublicUser {
  id: string;
  name: string;
  role: UserRole;
  roleLabel: string;
  phone: string;
  email: string;
  car: string;
  plate: string;
  orderCount?: number;
}

export interface ServiceItem {
  id: number;
  cat: string;
  name: string;
  price: number;
  duration: string;
}

export interface MediaItem {
  type: "image";
  src: string;
  caption: string;
}

export interface OrderRecord {
  id: string;
  userId: string | null;
  client: string;
  phone: string;
  car: string;
  plate: string;
  serviceId: number;
  amount: number;
  status: OrderStatus;
  dateFmt: string;
  dateIso: string;
  box: string;
  time: string;
  mechanic: string;
  comment: string;
  media: MediaItem[];
  approved: boolean | null;
}

export interface PartRecord {
  sku: string;
  name: string;
  price: number;
  qty: number;
}

export interface PartOrderItem {
  sku: string;
  name: string;
  price: number;
  qty: number;
}

export type PartOrderStatus = "paid" | "issued";

export interface PartOrderRecord {
  id: string;
  userId: string | null;
  client: string;
  phone: string;
  deliveryType: "pickup" | "delivery";
  address: string;
  paymentMethod: "kaspi" | "card";
  items: PartOrderItem[];
  totalAmount: number;
  status: PartOrderStatus;
  dateFmt: string;
  createdAt: string;
}

export type TowTruckStatus = "available" | "busy";

export interface TowTruckRecord {
  id: string;
  name: string;
  truckType: string;
  driver: string;
  capacity: string;
  etaMin: number;
  price: number;
  status: TowTruckStatus;
  plate: string;
}

export type TowRequestStatus = "dispatched" | "on_way" | "completed";

export interface TowRequestRecord {
  id: string;
  userId: string | null;
  truckId: string;
  truckName: string;
  client: string;
  phone: string;
  car: string;
  pickupAddress: string;
  destination: string;
  note: string;
  price: number;
  status: TowRequestStatus;
  dateFmt: string;
  createdAt: string;
}

export interface MessageLogRecord {
  id: number;
  time: string;
  channel: string;
  recipient: string;
  text: string;
}

export interface ReviewRecord {
  id: string;
  userId: string | null;
  clientName: string;
  car: string;
  serviceId: number;
  serviceName: string;
  rating: number;
  workDone: string;
  comment: string;
  photoSrc: string;
  mechanic: string;
  dateFmt: string;
  createdAt: string;
}

export interface CarPassportEntry {
  id: string;
  serviceId: number;
  dateFmt: string;
  mechanic: string;
  status: OrderStatus;
  amount: number;
  comment: string;
  media: MediaItem[];
}

export interface CarPassportResponse {
  car: string;
  plate: string;
  entries: CarPassportEntry[];
}

export interface SpecialistRecord {
  id: string;
  name: string;
  shortName: string;
  specialty: string;
  bio: string;
  experienceYears: number;
  completedJobs: number;
  rating: number;
  ratingCount: number;
  primaryServiceId: number;
  photoSrc: string;
  brands: string;
}

export interface AdminOverviewResponse {
  orders: OrderRecord[];
  clients: PublicUser[];
  parts: PartRecord[];
  partOrders: PartOrderRecord[];
  towTrucks: TowTruckRecord[];
  towRequests: TowRequestRecord[];
  reviews: ReviewRecord[];
  specialists: SpecialistRecord[];
  messageLogs: MessageLogRecord[];
  workingHours: string;
}
