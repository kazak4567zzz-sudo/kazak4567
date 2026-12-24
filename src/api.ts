import type {
  AdminOverviewResponse,
  CarPassportResponse,
  MediaItem,
  MessageLogRecord,
  OrderRecord,
  OrderStatus,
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
} from "./shared/types";

export class ApiError extends Error {
  status: number;
  needsAdminSetup?: boolean;

  constructor(message: string, status: number, needsAdminSetup?: boolean) {
    super(message);
    this.status = status;
    this.needsAdminSetup = needsAdminSetup;
  }
}

async function request<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(
      typeof data.error === "string" ? data.error : "Сервер қатесі орын алды.",
      res.status,
      Boolean(data.needsAdminSetup)
    );
  }
  return data as T;
}

export interface ServicesCatalogResponse {
  services: ServiceItem[];
  boxes: string[];
  slots: string[];
  mechanics: string[];
  workingHours: string;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

export interface MyOrdersResponse {
  orders: OrderRecord[];
  partOrders: PartOrderRecord[];
  towRequests: TowRequestRecord[];
}

export const api = {
  getAdminStatus: () =>
    request<{ adminClaimed: boolean; envManaged: boolean }>("/api/auth/admin-status"),

  claimAdmin: (password: string) =>
    request<AuthResponse>("/api/auth/claim-admin", {
      method: "POST",
      body: JSON.stringify({ password }),
    }),

  register: (payload: {
    name: string;
    phone: string;
    email: string;
    car: string;
    plate: string;
    password: string;
  }) =>
    request<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  login: (identifier: string, password: string) =>
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    }),

  updateProfile: (
    token: string,
    payload: { name: string; phone: string; car: string; plate: string }
  ) =>
    request<{ user: PublicUser }>(
      "/api/auth/profile",
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
      token
    ),

  getCatalog: () => request<ServicesCatalogResponse>("/api/public/services"),

  getOccupiedSlots: (dateIso: string, box: string) =>
    request<{ occupied: string[] }>(
      `/api/public/slots?date=${encodeURIComponent(dateIso)}&box=${encodeURIComponent(box)}`
    ),

  createPublicBooking: (
    payload: {
      client: string;
      phone: string;
      car: string;
      plate: string;
      serviceId: number;
      dateIso: string;
      box: string;
      time: string;
      mechanic?: string;
    },
    token?: string | null
  ) =>
    request<{ order: OrderRecord }>(
      "/api/public/bookings",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      token
    ),

  trackOrder: (q: string, token?: string | null) =>
    request<{ order: OrderRecord }>(
      `/api/public/track?q=${encodeURIComponent(q)}`,
      {},
      token
    ),

  getCarPassport: (plate: string) =>
    request<CarPassportResponse>(
      `/api/public/car-passport?plate=${encodeURIComponent(plate)}`
    ),

  approveOrder: (
    orderId: string,
    approved: boolean,
    plate?: string,
    token?: string | null
  ) =>
    request<{ order: OrderRecord }>(
      `/api/public/orders/${encodeURIComponent(orderId)}/approve`,
      {
        method: "POST",
        body: JSON.stringify({ approved, plate }),
      },
      token
    ),

  getParts: () => request<{ parts: PartRecord[] }>("/api/public/parts"),

  createPartsOrder: (
    payload: {
      client: string;
      phone: string;
      deliveryType: "pickup" | "delivery";
      address: string;
      paymentMethod: "kaspi" | "card";
      items: { sku: string; qty: number }[];
    },
    token?: string | null
  ) =>
    request<{ partOrder: PartOrderRecord; parts: PartRecord[] }>(
      "/api/public/parts-orders",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      token
    ),

  getTowTrucks: () => request<{ towTrucks: TowTruckRecord[] }>("/api/public/tow-trucks"),

  createTowRequest: (
    payload: {
      truckId: string;
      client: string;
      phone: string;
      car: string;
      pickupAddress: string;
      destination: string;
      note: string;
    },
    token?: string | null
  ) =>
    request<{ towRequest: TowRequestRecord; towTrucks: TowTruckRecord[] }>(
      "/api/public/tow-requests",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      token
    ),

  getReviews: () => request<{ reviews: ReviewRecord[] }>("/api/public/reviews"),

  createReview: (
    payload: {
      clientName: string;
      car: string;
      serviceId: number;
      rating: number;
      workDone: string;
      comment: string;
      mechanic?: string;
      photoDataUrl?: string;
    },
    token?: string | null
  ) =>
    request<{ review: ReviewRecord; reviews: ReviewRecord[] }>(
      "/api/public/reviews",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      token
    ),

  getSpecialists: () => request<{ specialists: SpecialistRecord[] }>("/api/public/specialists"),

  rateSpecialist: (id: string, rating: number) =>
    request<{ specialist: SpecialistRecord; specialists: SpecialistRecord[] }>(
      `/api/public/specialists/${encodeURIComponent(id)}/rate`,
      {
        method: "POST",
        body: JSON.stringify({ rating }),
      }
    ),

  getMyOrders: (token: string) => request<MyOrdersResponse>("/api/my/orders", {}, token),

  getAdminOverview: (token: string) =>
    request<AdminOverviewResponse>("/api/admin/overview", {}, token),

  createAdminOrder: (
    token: string,
    payload: {
      client: string;
      phone: string;
      car: string;
      plate: string;
      serviceId: number;
      dateIso: string;
      box: string;
      time: string;
      mechanic: string;
    }
  ) =>
    request<{ order: OrderRecord }>(
      "/api/admin/orders",
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      token
    ),

  uploadMedia: (token: string, dataUrl: string, caption: string) =>
    request<{ media: MediaItem }>(
      "/api/admin/media",
      {
        method: "POST",
        body: JSON.stringify({ dataUrl, caption }),
      },
      token
    ),

  updateOrder: (
    token: string,
    orderId: string,
    payload: {
      status: OrderStatus;
      mechanic: string;
      comment: string;
      media: MediaItem[];
    }
  ) =>
    request<{ order: OrderRecord }>(
      `/api/admin/orders/${encodeURIComponent(orderId)}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
      token
    ),

  notifyOrder: (token: string, orderId: string, channel: string) =>
    request<{ ok: boolean; messageLogs: MessageLogRecord[] }>(
      `/api/admin/orders/${encodeURIComponent(orderId)}/notify`,
      {
        method: "POST",
        body: JSON.stringify({ channel }),
      },
      token
    ),

  adjustPart: (token: string, sku: string, delta: number) =>
    request<{ parts: PartRecord[] }>(
      `/api/admin/parts/${encodeURIComponent(sku)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ delta }),
      },
      token
    ),

  updateTowTruckStatus: (token: string, truckId: string, status: TowTruckStatus) =>
    request<{ towTrucks: TowTruckRecord[] }>(
      `/api/admin/tow-trucks/${encodeURIComponent(truckId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      },
      token
    ),

  updateTowRequestStatus: (token: string, reqId: string, status: TowRequestStatus) =>
    request<{ towRequests: TowRequestRecord[]; towTrucks: TowTruckRecord[] }>(
      `/api/admin/tow-requests/${encodeURIComponent(reqId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      },
      token
    ),

  updatePartOrderStatus: (token: string, orderId: string, status: PartOrderStatus) =>
    request<{ partOrders: PartOrderRecord[] }>(
      `/api/admin/part-orders/${encodeURIComponent(orderId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      },
      token
    ),

  clearLogs: (token: string) =>
    request<{ ok: boolean }>("/api/admin/logs", { method: "DELETE" }, token),

  updateSettings: (token: string, workingHours: string) =>
    request<{ workingHours: string }>(
      "/api/admin/settings",
      {
        method: "PUT",
        body: JSON.stringify({ workingHours }),
      },
      token
    ),

  resetDemo: (token: string) =>
    request<{ ok: boolean }>("/api/admin/reset-demo", { method: "POST" }, token),

  deleteReview: (token: string, reviewId: string) =>
    request<{ reviews: ReviewRecord[] }>(
      `/api/admin/reviews/${encodeURIComponent(reviewId)}`,
      { method: "DELETE" },
      token
    ),

  downloadProjectZip: async (token: string): Promise<Blob> => {
    const res = await fetch("/api/admin/export-project", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      throw new ApiError(
        typeof data.error === "string" ? data.error : "ZIP жүктеу сәтсіз аяқталды.",
        res.status
      );
    }
    return res.blob();
  },
};
