import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Award,
  Calculator,
  Calendar,
  Camera,
  CheckCircle2,
  CreditCard,
  MapPin,
  Package,
  Pencil,
  Search,
  ShoppingCart,
  Star,
  Truck,
  Upload,
  UserCheck,
  Wrench,
  X,
} from "lucide-react";
import { api } from "../api";
import type {
  OrderRecord,
  PartOrderRecord,
  PartRecord,
  PublicUser,
  ReviewRecord,
  ServiceItem,
  SpecialistRecord,
  TowRequestRecord,
  TowTruckRecord,
} from "../shared/types";
import type { AuthModalMode } from "./AuthModal";
import {
  HeroWorkshopBackdrop,
  PartVisual,
  ReviewVisual,
  ServiceVisual,
  SpecialistVisual,
  TowTruckHeroBanner,
} from "./ClientVisuals";
import { ServiceCalculatorAndPassport } from "./ServiceCalculatorAndPassport";
import { SpecialistsDirectory } from "./SpecialistsDirectory";
import { StatusBadge } from "./StatusBadge";

export type ClientTabId =
  | "services-booking"
  | "specialists"
  | "calculator-passport"
  | "parts-store"
  | "tow-dispatch"
  | "reviews-gallery"
  | "my-history";

interface ClientPortalProps {
  currentUser: PublicUser | null;
  token: string | null;
  activeTab: ClientTabId;
  onTabChange: (tab: ClientTabId) => void;
  services: ServiceItem[];
  boxes: string[];
  slots: string[];
  todayIso: string;
  onOpenAuth: (mode: AuthModalMode) => void;
  onUserUpdated: (user: PublicUser) => void;
  onNotify: (msg: string) => void;
  onOrderCreated: () => void;
}

interface CartEntry {
  sku: string;
  name: string;
  price: number;
  qty: number;
  maxQty: number;
}

export function ClientPortal({
  currentUser,
  token,
  activeTab,
  onTabChange,
  services,
  boxes,
  slots,
  todayIso,
  onOpenAuth,
  onUserUpdated,
  onNotify,
  onOrderCreated,
}: ClientPortalProps) {
  // Booking & Tracking state
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [car, setCar] = useState("");
  const [plate, setPlate] = useState("");
  const [serviceId, setServiceId] = useState<number>(services[0]?.id ?? 1);
  const [preferredMechanic, setPreferredMechanic] = useState<string>("Тағайындалмаған");
  const [dateIso, setDateIso] = useState(todayIso);
  const [box, setBox] = useState(boxes[0] ?? "Бокс 1");
  const [selectedTime, setSelectedTime] = useState("");
  const [occupiedSlots, setOccupiedSlots] = useState<string[]>([]);
  const [bookingBusy, setBookingBusy] = useState(false);

  const [trackInput, setTrackInput] = useState("");
  const [trackedOrder, setTrackedOrder] = useState<OrderRecord | null>(null);
  const [trackError, setTrackError] = useState("");
  const [trackBusy, setTrackBusy] = useState(false);

  // Spare parts store & online payment state
  const [parts, setParts] = useState<PartRecord[]>([]);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [deliveryType, setDeliveryType] = useState<"pickup" | "delivery">("pickup");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"kaspi" | "card">("kaspi");
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [lastPartReceipt, setLastPartReceipt] = useState<PartOrderRecord | null>(null);

  // Tow trucks & dispatch state
  const [towTrucks, setTowTrucks] = useState<TowTruckRecord[]>([]);
  const [selectedTruckId, setSelectedTruckId] = useState<string>("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [destination, setDestination] = useState("AutoService орталығы");
  const [towNote, setTowNote] = useState("");
  const [towBusy, setTowBusy] = useState(false);
  const [lastTowRequest, setLastTowRequest] = useState<TowRequestRecord | null>(null);

  // Authenticated user history & profile edit
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [myPartOrders, setMyPartOrders] = useState<PartOrderRecord[]>([]);
  const [myTowRequests, setMyTowRequests] = useState<TowRequestRecord[]>([]);
  const [myHistoryLoading, setMyHistoryLoading] = useState(false);

  const [editingProfile, setEditingProfile] = useState(false);
  const [profName, setProfName] = useState("");
  const [profPhone, setProfPhone] = useState("");
  const [profCar, setProfCar] = useState("");
  const [profPlate, setProfPlate] = useState("");
  const [profBusy, setProfBusy] = useState(false);

  // Customer reviews & specialists showcase state
  const [specialists, setSpecialists] = useState<SpecialistRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [reviewFilterServiceId, setReviewFilterServiceId] = useState<number>(0);
  const [lightboxReview, setLightboxReview] = useState<ReviewRecord | null>(null);
  const [revName, setRevName] = useState("");
  const [revCar, setRevCar] = useState("");
  const [revServiceId, setRevServiceId] = useState<number>(services[0]?.id ?? 1);
  const [revRating, setRevRating] = useState<number>(5);
  const [revWorkDone, setRevWorkDone] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revMechanic, setRevMechanic] = useState("");
  const [revPhotoDataUrl, setRevPhotoDataUrl] = useState("");
  const [revPhotoName, setRevPhotoName] = useState("");
  const [revBusy, setRevBusy] = useState(false);

  useEffect(() => {
    if (currentUser && currentUser.role === "client") {
      setName(currentUser.name);
      setPhone(currentUser.phone);
      setCar(currentUser.car);
      setPlate(currentUser.plate);
      setProfName(currentUser.name);
      setProfPhone(currentUser.phone);
      setProfCar(currentUser.car);
      setProfPlate(currentUser.plate);
      setRevName(currentUser.name);
      setRevCar(currentUser.car);
    }
  }, [currentUser]);

  useEffect(() => {
    if (services.length > 0 && !services.some((s) => s.id === serviceId)) {
      setServiceId(services[0].id);
    }
    if (services.length > 0 && !services.some((s) => s.id === revServiceId)) {
      setRevServiceId(services[0].id);
    }
  }, [services, serviceId, revServiceId]);

  const loadStoreAndTow = async () => {
    try {
      const [partsRes, towRes, revRes, specRes] = await Promise.all([
        api.getParts(),
        api.getTowTrucks(),
        api.getReviews(),
        api.getSpecialists(),
      ]);
      setParts(partsRes.parts);
      setTowTrucks(towRes.towTrucks);
      setReviews(revRes.reviews);
      setSpecialists(specRes.specialists);
      const firstAvail = towRes.towTrucks.find((t) => t.status === "available");
      if (firstAvail) {
        setSelectedTruckId((prev) =>
          towRes.towTrucks.some((t) => t.id === prev && t.status === "available")
            ? prev
            : firstAvail.id
        );
      } else {
        setSelectedTruckId("");
      }
    } catch {
      // ignore initial error
    }
  };

  useEffect(() => {
    loadStoreAndTow();
  }, []);

  useEffect(() => {
    let active = true;
    api
      .getOccupiedSlots(dateIso, box)
      .then((res) => {
        if (!active) return;
        setOccupiedSlots(res.occupied);
        if (res.occupied.includes(selectedTime)) {
          setSelectedTime("");
        }
      })
      .catch(() => {
        if (active) setOccupiedSlots([]);
      });
    return () => {
      active = false;
    };
  }, [dateIso, box, selectedTime]);

  const refreshMyOrders = async () => {
    if (!token) return;
    setMyHistoryLoading(true);
    try {
      const res = await api.getMyOrders(token);
      setMyOrders(res.orders);
      setMyPartOrders(res.partOrders);
      setMyTowRequests(res.towRequests);
    } catch {
      // ignore
    } finally {
      setMyHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (!token || !currentUser) {
      setMyOrders([]);
      setMyPartOrders([]);
      setMyTowRequests([]);
      return;
    }
    refreshMyOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, currentUser]);

  async function handleBookingSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedTime) {
      onNotify("Уақытты (тайм-слот) таңдаңыз.");
      return;
    }
    setBookingBusy(true);
    try {
      const res = await api.createPublicBooking(
        {
          client: name.trim(),
          phone: phone.trim(),
          car: car.trim(),
          plate: plate.trim().toUpperCase(),
          serviceId,
          dateIso,
          box,
          time: selectedTime,
          mechanic: preferredMechanic !== "Тағайындалмаған" ? preferredMechanic : undefined,
        },
        token
      );
      onNotify(`Тапсырыс қабылданды: ${res.order.id}`);
      setSelectedTime("");
      const slotsRes = await api.getOccupiedSlots(dateIso, box);
      setOccupiedSlots(slotsRes.occupied);
      setTrackInput(res.order.id);
      setTrackedOrder(res.order);
      setTrackError("");
      await refreshMyOrders();
      onOrderCreated();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Тапсырыс жіберілмеді.");
    } finally {
      setBookingBusy(false);
    }
  }

  async function handleProfileSave(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setProfBusy(true);
    try {
      const res = await api.updateProfile(token, {
        name: profName.trim(),
        phone: profPhone.trim(),
        car: profCar.trim(),
        plate: profPlate.trim().toUpperCase(),
      });
      onUserUpdated(res.user);
      setEditingProfile(false);
      onNotify("Профиль деректері жаңартылды.");
      await refreshMyOrders();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Профиль жаңартылмады.");
    } finally {
      setProfBusy(false);
    }
  }

  async function runTrack(queryVal: string) {
    const q = queryVal.trim();
    if (!q) return;
    setTrackBusy(true);
    setTrackError("");
    try {
      const res = await api.trackOrder(q, token);
      setTrackedOrder(res.order);
    } catch (err) {
      setTrackedOrder(null);
      setTrackError(err instanceof Error ? err.message : "Тапсырыс табылмады.");
    } finally {
      setTrackBusy(false);
    }
  }

  async function handleApprove(order: OrderRecord, approved: boolean) {
    try {
      const res = await api.approveOrder(order.id, approved, order.plate, token);
      setTrackedOrder(res.order);
      await refreshMyOrders();
      onOrderCreated();
      onNotify(approved ? "Келісіміңіз расталды." : "Менеджерге хабар жіберілді.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Растау сәтсіз аяқталды.");
    }
  }

  function addToCart(part: PartRecord) {
    if (part.qty <= 0) {
      onNotify("Бұл бөлшек қоймада таусылған.");
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.sku === part.sku);
      if (existing) {
        if (existing.qty >= part.qty) {
          onNotify(`Қоймада барлығы ${part.qty} дана бар.`);
          return prev;
        }
        return prev.map((c) => (c.sku === part.sku ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        { sku: part.sku, name: part.name, price: part.price, qty: 1, maxQty: part.qty },
      ];
    });
  }

  function updateCartQty(sku: string, delta: number) {
    setCart((prev) =>
      prev
        .map((c) => {
          if (c.sku !== sku) return c;
          const next = Math.min(c.maxQty, c.qty + delta);
          return { ...c, qty: next };
        })
        .filter((c) => c.qty > 0)
    );
  }

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const cartItemsCount = cart.reduce((sum, item) => sum + item.qty, 0);

  async function handlePartsCheckout(e: FormEvent) {
    e.preventDefault();
    if (cart.length === 0) {
      onNotify("Алдымен бөлшектерді себетке қосыңыз.");
      return;
    }
    setCheckoutBusy(true);
    try {
      const res = await api.createPartsOrder(
        {
          client: name.trim(),
          phone: phone.trim(),
          deliveryType,
          address: deliveryAddress.trim(),
          paymentMethod,
          items: cart.map((c) => ({ sku: c.sku, qty: c.qty })),
        },
        token
      );
      setParts(res.parts);
      setCart([]);
      setLastPartReceipt(res.partOrder);
      onNotify(`Төлем сәтті өтті: ${res.partOrder.id}`);
      await refreshMyOrders();
      onOrderCreated();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Төлем сәтсіз аяқталды.");
    } finally {
      setCheckoutBusy(false);
    }
  }

  async function handleTowDispatch(e: FormEvent) {
    e.preventDefault();
    if (!selectedTruckId) {
      onNotify("Бос эвакуаторды таңдаңыз.");
      return;
    }
    setTowBusy(true);
    try {
      const res = await api.createTowRequest(
        {
          truckId: selectedTruckId,
          client: name.trim(),
          phone: phone.trim(),
          car: car.trim(),
          pickupAddress: pickupAddress.trim(),
          destination: destination.trim() || "AutoService орталығы",
          note: towNote.trim(),
        },
        token
      );
      setTowTrucks(res.towTrucks);
      setLastTowRequest(res.towRequest);
      setPickupAddress("");
      setTowNote("");
      const nextFree = res.towTrucks.find((t) => t.status === "available");
      setSelectedTruckId(nextFree?.id ?? "");
      onNotify(`Эвакуатор сұранысы жіберілді: ${res.towRequest.id}`);
      await refreshMyOrders();
      onOrderCreated();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Сұраныс жіберілмеді.");
    } finally {
      setTowBusy(false);
    }
  }

  function handleSelectService(id: number) {
    setServiceId(id);
    onTabChange("services-booking");
    setTimeout(() => {
      document
        .getElementById("client-booking-section")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  function handleSelectSpecialist(spec: SpecialistRecord) {
    setServiceId(spec.primaryServiceId);
    setPreferredMechanic(spec.shortName);
    onTabChange("services-booking");
    setTimeout(() => {
      document
        .getElementById("client-booking-section")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  async function handleReviewPhotoSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onNotify("Тек JPG, PNG немесе WebP фотосын таңдауға болады.");
      return;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(objectUrl);
          const canvas = document.createElement("canvas");
          const scale = Math.min(1, 960 / img.width);
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Canvas error"));
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          reject(new Error("Фотоны оқу мүмкін болмады."));
        };
        img.src = objectUrl;
      });
      setRevPhotoDataUrl(dataUrl);
      setRevPhotoName(file.name);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Фотоны өңдеу сәтсіз.");
    } finally {
      e.target.value = "";
    }
  }

  async function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    setRevBusy(true);
    try {
      const res = await api.createReview(
        {
          clientName: revName.trim(),
          car: revCar.trim(),
          serviceId: revServiceId,
          rating: revRating,
          workDone: revWorkDone.trim(),
          comment: revComment.trim(),
          mechanic: revMechanic.trim(),
          photoDataUrl: revPhotoDataUrl || undefined,
        },
        token
      );
      setReviews(res.reviews);
      setRevWorkDone("");
      setRevComment("");
      setRevMechanic("");
      setRevPhotoDataUrl("");
      setRevPhotoName("");
      setRevRating(5);
      onNotify("Рақмет! Пікіріңіз бен жөнделген фото сәтті жарияланды.");
      onOrderCreated();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Пікір жіберілмеді.");
    } finally {
      setRevBusy(false);
    }
  }

  const availableTrucksCount = towTrucks.filter((t) => t.status === "available").length;
  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : "5.0";
  const filteredReviews =
    reviewFilterServiceId === 0
      ? reviews
      : reviews.filter((r) => r.serviceId === reviewFilterServiceId);

  return (
    <div className="space-y-7">
      <section className="relative flex min-h-[380px] flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-[#081224] p-7 text-white shadow-xl sm:min-h-[450px] sm:p-10 lg:min-h-[520px] lg:p-14">
        <HeroWorkshopBackdrop />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 text-xs font-semibold text-blue-300 sm:text-sm">
          <span>AutoService · Кезексіз жөндеу · Цифрлық сервис кітапшасы</span>
          <span className="font-mono text-slate-300 tabular-nums">
            {boxes.length} бокс · {specialists.length || 4} шебер · 12 ай кепілдік
          </span>
        </div>

        <div className="relative z-10 mt-10 flex flex-wrap items-end justify-between gap-8">
          <div className="max-w-3xl">
            <h1 className="text-3xl font-bold tracking-tight text-white [text-wrap:balance] sm:text-4xl lg:text-5xl lg:leading-[1.1]">
              Көлігіңіздің барлық қызметі бір порталда
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base lg:text-lg">
              Бос бокс уақытын таңдаңыз, пробег бойынша ТО бағасын алдын ала есептеңіз,
              шебердің фото-есебін бекітіңіз және қажет кезде 15 минутта эвакуатор шақырыңыз.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onTabChange("calculator-passport")}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition hover:bg-blue-500"
              >
                <Calculator className="h-4 w-4" />
                Бағаны есептеу (-10%)
              </button>
              <button
                type="button"
                onClick={() => handleSelectService(services[0]?.id ?? 1)}
                className="rounded-lg border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 backdrop-blur-xs transition hover:bg-white/20"
              >
                Боксқа жазылу
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-2.5 rounded-lg border border-white/20 bg-[#0b1628]/80 px-4 py-2.5 text-sm backdrop-blur-sm">
                <UserCheck className="h-4 w-4 text-emerald-300" />
                <span>
                  {currentUser.name} ·{" "}
                  {currentUser.car !== "-" ? currentUser.car : currentUser.roleLabel}
                </span>
                {currentUser.role === "client" && (
                  <button
                    type="button"
                    onClick={() => setEditingProfile((v) => !v)}
                    className="ml-1 inline-flex items-center gap-1 rounded bg-white/15 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/25"
                  >
                    <Pencil className="h-3 w-3" />
                    Өңдеу
                  </button>
                )}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuth("login")}
                  className="rounded-lg border border-white/25 bg-[#0b1628]/70 px-6 py-3 text-sm font-semibold text-white whitespace-nowrap backdrop-blur-xs transition hover:bg-white/20"
                >
                  Кіру
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth("register")}
                  className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-slate-900 whitespace-nowrap transition hover:bg-blue-50"
                >
                  Тіркелу
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Segmented Client Navigation Tabs */}
      <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200/80 bg-white/95 p-2 shadow-sm backdrop-blur-sm">
        <button
          type="button"
          onClick={() => onTabChange("services-booking")}
          className={`inline-flex items-center gap-2 rounded-lg px-4.5 py-3 text-sm font-semibold whitespace-nowrap transition ${
            activeTab === "services-booking"
              ? "bg-blue-600 text-white"
              : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          <Wrench className="h-4 w-4" />
          Қызметтер және жазылу
        </button>

        <button
          type="button"
          onClick={() => onTabChange("specialists")}
          className={`inline-flex items-center gap-2 rounded-lg px-4.5 py-3 text-sm font-semibold whitespace-nowrap transition ${
            activeTab === "specialists"
              ? "bg-blue-600 text-white"
              : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          <Award className="h-4 w-4" />
          Мамандар ({specialists.length})
        </button>

        <button
          type="button"
          onClick={() => onTabChange("calculator-passport")}
          className={`inline-flex items-center gap-2 rounded-lg px-4.5 py-3 text-sm font-semibold whitespace-nowrap transition ${
            activeTab === "calculator-passport"
              ? "bg-blue-600 text-white"
              : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          <Calculator className="h-4 w-4" />
          ТО калькуляторы
        </button>

        <button
          type="button"
          onClick={() => onTabChange("parts-store")}
          className={`inline-flex items-center gap-2 rounded-lg px-4.5 py-3 text-sm font-semibold whitespace-nowrap transition ${
            activeTab === "parts-store"
              ? "bg-blue-600 text-white"
              : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          <Package className="h-4 w-4" />
          Запчастар дүкені
          {cartItemsCount > 0 && (
            <span className="rounded bg-white/20 px-1.5 py-0.5 font-mono text-xs tabular-nums">
              {cartItemsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onTabChange("tow-dispatch")}
          className={`inline-flex items-center gap-2 rounded-lg px-4.5 py-3 text-sm font-semibold whitespace-nowrap transition ${
            activeTab === "tow-dispatch"
              ? "bg-blue-600 text-white"
              : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          <Truck className="h-4 w-4" />
          Эвакуатор ({availableTrucksCount} бос)
        </button>

        <button
          type="button"
          onClick={() => onTabChange("reviews-gallery")}
          className={`inline-flex items-center gap-2 rounded-lg px-4.5 py-3 text-sm font-semibold whitespace-nowrap transition ${
            activeTab === "reviews-gallery"
              ? "bg-blue-600 text-white"
              : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          <Star className="h-4 w-4" />
          Пікірлер ({reviews.length})
        </button>

        {currentUser && (
          <button
            type="button"
            onClick={() => onTabChange("my-history")}
            className={`inline-flex items-center gap-2 rounded-lg px-4.5 py-3 text-sm font-semibold whitespace-nowrap transition ${
              activeTab === "my-history"
                ? "bg-blue-600 text-white"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Calendar className="h-4 w-4" />
            Тапсырыстарым
          </button>
        )}
      </div>

      {currentUser && currentUser.role === "client" && editingProfile && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h2 className="text-base font-bold text-slate-900">Жеке профильді өңдеу</h2>
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Жабу
            </button>
          </div>
          <form
            onSubmit={handleProfileSave}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
          >
            <input
              type="text"
              required
              value={profName}
              onChange={(e) => setProfName(e.target.value)}
              placeholder="Аты-жөні"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
            <input
              type="tel"
              required
              value={profPhone}
              onChange={(e) => setProfPhone(e.target.value)}
              placeholder="Телефон"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
            <input
              type="text"
              required
              value={profCar}
              onChange={(e) => setProfCar(e.target.value)}
              placeholder="Автокөлік"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
            <input
              type="text"
              required
              value={profPlate}
              onChange={(e) => setProfPlate(e.target.value)}
              placeholder="Мем. нөмірі"
              className="rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm uppercase focus:border-blue-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={profBusy}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
            >
              {profBusy ? "Сақталуда..." : "Сақтау"}
            </button>
          </form>
        </div>
      )}

      {/* TAB 1: SERVICES + ONLINE BOOKING + TRACKING */}
      {activeTab === "services-booking" && (
        <div className="space-y-7">
          <div className="rounded-xl border border-white/15 bg-[#0b1628]/85 p-6 text-white backdrop-blur-md sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
              <div>
                <h2 className="text-lg font-bold text-white">
                  AutoService порталы жүргізушіге не береді?
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  Қарапайым СТО-дан айырмашылығы — ашық баға, нақты уақыт және толық бақылау
                </p>
              </div>
              <button
                type="button"
                onClick={() => onTabChange("calculator-passport")}
                className="rounded-lg border border-blue-400/40 bg-blue-600/25 px-4 py-2 text-xs font-semibold text-blue-200 whitespace-nowrap hover:bg-blue-600/40 sm:text-sm"
              >
                Калькулятор мен кітапшаны ашу
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-white/10 bg-white/5 p-4.5">
                <div className="font-mono text-xs font-bold text-blue-300">01. Кезексіз бокс</div>
                <div className="mt-1.5 text-base font-semibold text-white">
                  Бос бокс пен сағатты өзіңіз таңдайсыз
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  Келген бойда уақытыңыз бос тұрады — кезекте 1–2 сағат жоғалтпайсыз.
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/5 p-4.5">
                <div className="font-mono text-xs font-bold text-blue-300">02. Фото-есеп</div>
                <div className="mt-1.5 text-base font-semibold text-white">
                  Жұмыс алдында фотомен келісім
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  Шебер ақау фотосын порталға салады, сіз растаған соң ғана бөлшек ауысады.
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/5 p-4.5">
                <div className="font-mono text-xs font-bold text-blue-300">03. -10% және Қойма</div>
                <div className="mt-1.5 text-base font-semibold text-white">
                  ТО калькуляторы мен онлайн запчастар
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  Пробегке сай ТО бағасын алдын ала есептеп, бөлшекті Kaspi QR-мен брондайсыз.
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/5 p-4.5">
                <div className="font-mono text-xs font-bold text-blue-300">04. Сервис кітапшасы</div>
                <div className="mt-1.5 text-base font-semibold text-white">
                  Көлік тарихы және 12 ай кепілдік
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  Мем. нөмір бойынша барлық ауыстырылған бөлшектер мен кепілдік сақталады.
                </p>
              </div>
            </div>
          </div>

          <div
            id="client-services-section"
            className="rounded-xl border border-slate-200/90 bg-white/95 p-6 backdrop-blur-xs sm:p-7"
          >
            <div className="mb-5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2">
                <Wrench className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">Қызметтер мен бағалар</h2>
              </div>
              <span className="text-sm text-slate-500">Қызметті таңдап, онлайн жазылыңыз</span>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s) => (
                <div
                  key={s.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-blue-400"
                >
                  <ServiceVisual serviceId={s.id} title={s.name} />
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="text-xs text-slate-500">
                        {s.cat} · {s.duration}
                      </div>
                      <div className="mt-1 text-lg font-bold text-slate-900">{s.name}</div>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                        {s.price.toLocaleString("ru-RU")} ₸
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSelectService(s.id)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:border-blue-600 hover:bg-blue-600 hover:text-white whitespace-nowrap transition"
                      >
                        Таңдау
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div
              id="client-booking-section"
              className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7"
            >
              <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3.5">
                <Calendar className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  Онлайн тапсырыс беру (Бокс және уақыт)
                </h2>
              </div>

              <form onSubmit={handleBookingSubmit} className="space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Аты-жөніңіз *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Телефон *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+7 777 123 45 67"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Автокөлік *
                    </label>
                    <input
                      type="text"
                      required
                      value={car}
                      onChange={(e) => setCar(e.target.value)}
                      placeholder="Toyota Camry 70"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Мем. нөмірі *
                    </label>
                    <input
                      type="text"
                      required
                      value={plate}
                      onChange={(e) => setPlate(e.target.value)}
                      placeholder="777 AAA 01"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Қызмет түрі *
                    </label>
                    <select
                      value={serviceId}
                      onChange={(e) => setServiceId(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} — {s.price.toLocaleString("ru-RU")} ₸
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Шебер таңдау (қалауыңызша)
                    </label>
                    <select
                      value={preferredMechanic}
                      onChange={(e) => setPreferredMechanic(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      <option value="Тағайындалмаған">Кез келген бос шебер</option>
                      {specialists.map((spec) => (
                        <option key={spec.id} value={spec.shortName}>
                          {spec.name} ({spec.experienceYears} жыл · ★ {spec.rating.toFixed(1)})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Күні *
                    </label>
                    <input
                      type="date"
                      required
                      value={dateIso}
                      onChange={(e) => setDateIso(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Бокс *
                    </label>
                    <select
                      value={box}
                      onChange={(e) => setBox(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      {boxes.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Уақыт (Тайм-слот) *
                    </label>
                    {selectedTime && (
                      <span className="font-mono text-xs font-semibold text-blue-600">
                        Таңдалды: {selectedTime}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {slots.map((slot) => {
                      const busy = occupiedSlots.includes(slot);
                      const active = selectedTime === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={busy}
                          onClick={() => setSelectedTime(slot)}
                          className={`rounded-lg border px-2 py-2 font-mono text-xs font-semibold tabular-nums transition ${
                            busy
                              ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through"
                              : active
                                ? "border-blue-600 bg-blue-600 text-white"
                                : "border-slate-200 bg-white text-slate-800 hover:border-blue-400"
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={bookingBusy}
                  className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {bookingBusy ? "Жіберілуде..." : "Тапсырыс беру"}
                </button>
              </form>
            </div>

            <div
              id="client-tracking-section"
              className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7"
            >
              <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3.5">
                <Search className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  Тапсырыс күйін тексеру және фото-есеп
                </h2>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runTrack(trackInput);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={trackInput}
                  onChange={(e) => setTrackInput(e.target.value)}
                  placeholder="Мысалы: #0127 немесе 540 KZA 02"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={trackBusy}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap transition hover:bg-slate-800 disabled:opacity-60"
                >
                  {trackBusy ? "..." : "Тексеру"}
                </button>
              </form>

              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Жылдам тексеру:</span>
                <button
                  type="button"
                  onClick={() => {
                    setTrackInput("#0127");
                    runTrack("#0127");
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700"
                >
                  #0127 (Фото-есеп бар)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTrackInput("#0128");
                    runTrack("#0128");
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700"
                >
                  #0128 (Аяқталды)
                </button>
              </div>

              {trackError && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {trackError}
                </div>
              )}

              {trackedOrder && (
                <div className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {trackedOrder.id}
                      </span>
                      <span className="mx-1.5 text-slate-400">·</span>
                      <span className="text-sm font-semibold text-slate-800">
                        {trackedOrder.car}
                      </span>
                    </div>
                    <StatusBadge status={trackedOrder.status} />
                  </div>

                  <div className="space-y-1 text-xs text-slate-600">
                    <div>
                      Бокс / Уақыт:{" "}
                      <strong className="font-mono text-slate-900">
                        {trackedOrder.box}, {trackedOrder.time}
                      </strong>{" "}
                      ({trackedOrder.dateFmt})
                    </div>
                    <div>
                      Шебер: <strong className="text-slate-900">{trackedOrder.mechanic}</strong> ·
                      Сомасы:{" "}
                      <strong className="font-mono text-slate-900 tabular-nums">
                        {trackedOrder.amount.toLocaleString("ru-RU")} ₸
                      </strong>
                    </div>
                    {trackedOrder.comment && (
                      <div className="pt-1 text-slate-800">
                        <strong>Шебер есебі:</strong> {trackedOrder.comment}
                      </div>
                    )}
                  </div>

                  {trackedOrder.media.length > 0 && (
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      {trackedOrder.media.map((m, idx) => (
                        <div
                          key={`${m.src}-${idx}`}
                          className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900"
                        >
                          <img
                            src={m.src}
                            alt={m.caption}
                            referrerPolicy="no-referrer"
                            className="h-28 w-full object-cover"
                          />
                          <div className="truncate px-2 py-1 text-[11px] text-slate-100">
                            {m.caption}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {trackedOrder.media.length > 0 && trackedOrder.approved === null && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => handleApprove(trackedOrder, true)}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Жөндеуге келісемін
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApprove(trackedOrder, false)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Қайта хабарласу
                      </button>
                    </div>
                  )}

                  {trackedOrder.approved === true && (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Клиент келісімі расталды
                    </div>
                  )}
                  {trackedOrder.approved === false && (
                    <div className="text-xs font-semibold text-amber-700">
                      Менеджердің хабарласуы сұралды
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {specialists.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-blue-600" />
                    <h2 className="text-lg font-bold text-slate-900">
                      Автосервис мамандары мен шеберлер рейтингі
                    </h2>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    Сертифицирленген мамандар: тәжірибесі, орындалған көліктер саны және клиент бағасы
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onTabChange("specialists")}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:border-blue-500 hover:bg-blue-50 whitespace-nowrap shrink-0 transition"
                >
                  Барлық мамандар және бағалау
                </button>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {specialists.map((spec) => (
                  <div
                    key={spec.id}
                    className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-blue-400"
                  >
                    <SpecialistVisual
                      src={spec.photoSrc}
                      name={spec.name}
                      specialty={spec.specialty}
                    />
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-blue-700">
                            {spec.specialty}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-amber-600 tabular-nums shrink-0">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                            {spec.rating.toFixed(1)} ({spec.ratingCount})
                          </span>
                        </div>
                        <h3 className="mt-1 text-base font-bold text-slate-900">{spec.name}</h3>
                        <div className="mt-2 flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2 font-mono text-xs text-slate-700 tabular-nums">
                          <span>Тәжірибе: {spec.experienceYears} жыл</span>
                          <span>{spec.completedJobs}+ көлік</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectSpecialist(spec)}
                        className="mt-3.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:border-blue-600 hover:bg-blue-600 hover:text-white"
                      >
                        Маманға жазылу
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {reviews.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Жөнделген көліктер мен клиент пікірлері
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Орындалған жұмыстардың нақты фотолары · Орташа баға: {averageRating} / 5.0
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onTabChange("reviews-gallery")}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:border-blue-500 hover:bg-blue-50 whitespace-nowrap shrink-0 transition"
                >
                  Барлық пікірлер және пікір жазу
                </button>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {reviews.slice(0, 2).map((rev) => (
                  <div
                    key={rev.id}
                    className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxReview(rev)}
                      className="block w-full text-left focus:outline-none"
                    >
                      <ReviewVisual
                        src={rev.photoSrc}
                        car={rev.car}
                        serviceName={rev.serviceName}
                      />
                    </button>
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span>
                            {rev.car} · {rev.serviceName}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-600 tabular-nums">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                            {rev.rating}.0
                          </span>
                        </div>
                        <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                          <span className="font-semibold text-slate-900">Жасалған жұмыс: </span>
                          {rev.workDone}
                        </div>
                        <p className="mt-3 text-sm text-slate-800">«{rev.comment}»</p>
                      </div>
                      <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                        <span className="font-semibold text-slate-900">{rev.clientName}</span>
                        <span>
                          Шебер: {rev.mechanic} · {rev.dateFmt}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 1A: CERTIFIED SPECIALISTS DIRECTORY */}
      {activeTab === "specialists" && (
        <SpecialistsDirectory
          specialists={specialists}
          onSpecialistsUpdated={setSpecialists}
          onBookWithSpecialist={handleSelectSpecialist}
          onNotify={onNotify}
        />
      )}

      {/* TAB 2: SPARE PARTS STORE + ONLINE PAYMENT */}
      {activeTab === "parts-store" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
              <div className="mb-5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-blue-600" />
                  <h2 className="text-lg font-bold text-slate-900">
                    Қосалқы бөлшектер мен шығын материалдары
                  </h2>
                </div>
                <span className="text-sm text-slate-500">Қоймадан тікелей онлайн тапсырыс</span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {parts.map((part) => {
                  const inStock = part.qty > 0;
                  return (
                    <div
                      key={part.sku}
                      className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
                    >
                      <PartVisual sku={part.sku} name={part.name} />
                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span className="font-mono font-semibold">{part.sku}</span>
                            <span
                              className={`font-semibold ${
                                !inStock
                                  ? "text-red-600"
                                  : part.qty <= 5
                                    ? "text-amber-600"
                                    : "text-emerald-700"
                              }`}
                            >
                              {inStock ? `Қоймада: ${part.qty} дана` : "Таусылды"}
                            </span>
                          </div>
                          <h3 className="mt-1 text-sm font-bold text-slate-900">{part.name}</h3>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2">
                          <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                            {part.price.toLocaleString("ru-RU")} ₸
                          </span>
                          <button
                            type="button"
                            disabled={!inStock}
                            onClick={() => addToCart(part)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap"
                          >
                            <ShoppingCart className="h-3.5 w-3.5" />
                            Себетке қосу
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-5 lg:col-span-4">
            <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-blue-600" />
                  <h2 className="text-lg font-bold text-slate-900">Себет және онлайн төлем</h2>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {cartItemsCount} дана
                </span>
              </div>

              {cart.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-500">
                  Себет бос. Сол жақтан қажетті бөлшектерді қосыңыз.
                </div>
              ) : (
                <div className="mb-4 space-y-2.5">
                  {cart.map((item) => (
                    <div
                      key={item.sku}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold text-slate-900">{item.name}</div>
                        <div className="font-mono text-slate-500 tabular-nums">
                          {item.price.toLocaleString("ru-RU")} ₸
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.sku, -1)}
                          className="h-6 w-6 rounded border border-slate-200 bg-white font-mono font-bold text-slate-700 hover:bg-slate-100"
                        >
                          -
                        </button>
                        <span className="w-5 text-center font-mono font-bold tabular-nums">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.sku, 1)}
                          className="h-6 w-6 rounded border border-slate-200 bg-white font-mono font-bold text-slate-700 hover:bg-slate-100"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 text-sm font-bold text-slate-900">
                    <span>Барлығы:</span>
                    <span className="font-mono tabular-nums">
                      {cartTotal.toLocaleString("ru-RU")} ₸
                    </span>
                  </div>
                </div>
              )}

              <form onSubmit={handlePartsCheckout} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Аты-жөніңіз *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Асқар Әлиев"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Телефон *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+7 777 123 45 67"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Алу тәсілі
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setDeliveryType("pickup")}
                      className={`rounded-md py-1.5 text-xs font-semibold transition ${
                        deliveryType === "pickup"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600"
                      }`}
                    >
                      Алып кету
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryType("delivery")}
                      className={`rounded-md py-1.5 text-xs font-semibold transition ${
                        deliveryType === "delivery"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600"
                      }`}
                    >
                      Жеткізу
                    </button>
                  </div>
                </div>

                {deliveryType === "delivery" && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Жеткізу мекенжайы *
                    </label>
                    <input
                      type="text"
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Көше, үй, пәтер..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Төлем әдісі
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("kaspi")}
                      className={`rounded-md py-1.5 text-xs font-semibold transition ${
                        paymentMethod === "kaspi"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600"
                      }`}
                    >
                      Kaspi QR
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod("card")}
                      className={`rounded-md py-1.5 text-xs font-semibold transition ${
                        paymentMethod === "card"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600"
                      }`}
                    >
                      Банк картасы
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={checkoutBusy || cart.length === 0}
                  className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                >
                  {checkoutBusy
                    ? "Төлем өңделуде..."
                    : `Онлайн төлеу (${cartTotal.toLocaleString("ru-RU")} ₸)`}
                </button>
              </form>

              {lastPartReceipt && (
                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950 space-y-1.5">
                  <div className="flex items-center justify-between font-bold">
                    <span>Түбіртек {lastPartReceipt.id}</span>
                    <span>Төленді</span>
                  </div>
                  <div>
                    Төлем:{" "}
                    {lastPartReceipt.paymentMethod === "kaspi" ? "Kaspi QR" : "Банк картасы"} ·{" "}
                    <span className="font-mono font-bold tabular-nums">
                      {lastPartReceipt.totalAmount.toLocaleString("ru-RU")} ₸
                    </span>
                  </div>
                  <div className="text-emerald-800">{lastPartReceipt.address}</div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TOW TRUCK DISPATCH (БОС / БОС ЕМЕС) */}
      {activeTab === "tow-dispatch" && (
        <div className="space-y-6">
          <TowTruckHeroBanner />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
                <div className="mb-5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                  <h2 className="text-lg font-bold text-slate-900">
                    Қолжетімді эвакуаторлар тізімі
                  </h2>
                  <span className="font-mono text-sm text-slate-500 tabular-nums">
                    {availableTrucksCount} / {towTrucks.length} бос
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {towTrucks.map((truck) => {
                    const isFree = truck.status === "available";
                    const isSelected = selectedTruckId === truck.id;
                    return (
                      <div
                        key={truck.id}
                        className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                          !isFree
                            ? "border-slate-200 bg-slate-50 opacity-75"
                            : isSelected
                              ? "border-blue-600 bg-blue-50/40"
                              : "border-slate-200 bg-white hover:border-blue-300"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-slate-500">
                              {truck.id} · {truck.plate}
                            </span>
                            <span
                              className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-semibold ${
                                isFree
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "border-amber-200 bg-amber-50 text-amber-800"
                              }`}
                            >
                              {isFree ? "Бос" : "Бос емес"}
                            </span>
                          </div>

                          <div className="mt-2 text-sm font-bold text-slate-900">{truck.name}</div>
                          <div className="text-xs text-slate-500">{truck.truckType}</div>

                          <div className="mt-3 space-y-1 text-xs text-slate-600">
                            <div>
                              Жүргізуші: <strong className="text-slate-900">{truck.driver}</strong>
                            </div>
                            <div>
                              Жүк көтергіштігі: <strong>{truck.capacity}</strong> · Келу:{" "}
                              <strong className="font-mono">~{truck.etaMin} мин</strong>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                          <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                            {truck.price.toLocaleString("ru-RU")} ₸
                          </span>
                          <button
                            type="button"
                            disabled={!isFree}
                            onClick={() => setSelectedTruckId(truck.id)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                              !isFree
                                ? "cursor-not-allowed bg-slate-200 text-slate-500"
                                : isSelected
                                  ? "bg-blue-600 text-white"
                                  : "border border-slate-200 bg-white text-slate-800 hover:border-blue-500 hover:text-blue-700"
                            }`}
                          >
                            {!isFree ? "Бос емес" : isSelected ? "Таңдалды" : "Таңдау"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
                <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3.5">
                  <MapPin className="h-5 w-5 text-blue-600" />
                  <h2 className="text-lg font-bold text-slate-900">Эвакуаторға сұраныс жіберу</h2>
                </div>

                <form onSubmit={handleTowDispatch} className="space-y-3">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    Таңдалған эвакуатор:{" "}
                    <strong className="text-slate-900">
                      {towTrucks.find((t) => t.id === selectedTruckId)?.name ||
                        "Бос эвакуатор таңдаңыз"}
                    </strong>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Аты-жөніңіз *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Телефон *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+7 777 123 45 67"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Автокөлік *
                    </label>
                    <input
                      type="text"
                      required
                      value={car}
                      onChange={(e) => setCar(e.target.value)}
                      placeholder="Toyota Camry 70"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Қай жерден алу керек (мекенжай) *
                    </label>
                    <input
                      type="text"
                      required
                      value={pickupAddress}
                      onChange={(e) => setPickupAddress(e.target.value)}
                      placeholder="Мысалы: Абай даңғылы, 45 маңы"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Қайда жеткізу керек
                    </label>
                    <input
                      type="text"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Себебі / Ескерту
                    </label>
                    <input
                      type="text"
                      value={towNote}
                      onChange={(e) => setTowNote(e.target.value)}
                      placeholder="Көлік оталмай тұр, доңғалақ бұғатталған..."
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={towBusy || !selectedTruckId}
                    className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                  >
                    {towBusy ? "Жіберілуде..." : "Эвакуаторға сұраныс жіберу"}
                  </button>
                </form>

                {lastTowRequest && (
                  <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3.5 text-xs text-slate-800 space-y-1">
                    <div className="flex items-center justify-between font-bold text-blue-900">
                      <span>Сұраныс {lastTowRequest.id} қабылданды</span>
                      <span>Жолға шықты</span>
                    </div>
                    <div>
                      Эвакуатор: <strong>{lastTowRequest.truckName}</strong>
                    </div>
                    <div>
                      Бағыт: {lastTowRequest.pickupAddress} → {lastTowRequest.destination}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MY HISTORY (ORDERS + PARTS + TOW) */}
      {activeTab === "my-history" && currentUser && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Сервис тапсырыстарым</h2>
                <p className="text-sm text-slate-500">
                  Аккаунтыңызға тіркелген жөндеу және диагностика тапсырыстары
                </p>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {myOrders.length} тапсырыс
              </span>
            </div>

            {myHistoryLoading ? (
              <div className="py-6 text-center text-sm text-slate-500">Жүктелуде...</div>
            ) : myOrders.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 py-6 text-center text-sm text-slate-500">
                Әзірге сервис тапсырыстарыңыз жоқ.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                      <th className="px-3 py-2.5">№</th>
                      <th className="px-3 py-2.5">Автокөлік</th>
                      <th className="px-3 py-2.5">Қызмет</th>
                      <th className="px-3 py-2.5">Бокс / Уақыт</th>
                      <th className="px-3 py-2.5">Сомасы</th>
                      <th className="px-3 py-2.5">Мәртебесі</th>
                      <th className="px-3 py-2.5 text-right">Есеп</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myOrders.map((o) => {
                      const srv = services.find((s) => s.id === o.serviceId);
                      return (
                        <tr key={o.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-3 font-mono text-xs font-semibold text-blue-600 tabular-nums">
                            {o.id}
                          </td>
                          <td className="px-3 py-3">
                            <div className="font-medium text-slate-900">{o.car}</div>
                            <div className="font-mono text-xs text-slate-500">{o.plate}</div>
                          </td>
                          <td className="px-3 py-3 text-slate-700">{srv?.name ?? "Қызмет"}</td>
                          <td className="px-3 py-3 font-mono text-xs text-slate-600 tabular-nums">
                            {o.box} · {o.dateFmt} {o.time}
                          </td>
                          <td className="px-3 py-3 font-mono font-semibold text-slate-900 tabular-nums">
                            {o.amount.toLocaleString("ru-RU")} ₸
                          </td>
                          <td className="px-3 py-3">
                            <StatusBadge status={o.status} />
                          </td>
                          <td className="px-3 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setTrackInput(o.id);
                                setTrackedOrder(o);
                                setTrackError("");
                                onTabChange("services-booking");
                                setTimeout(() => {
                                  document
                                    .getElementById("client-tracking-section")
                                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                                }, 80);
                              }}
                              className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                            >
                              Көру
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="mb-3 text-base font-bold text-slate-900">
                Сатып алынған запчастар ({myPartOrders.length})
              </h2>
              {myPartOrders.length === 0 ? (
                <p className="text-xs text-slate-500">Запчастар сатып алынбаған.</p>
              ) : (
                <div className="space-y-2.5">
                  {myPartOrders.map((po) => (
                    <div
                      key={po.id}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span className="font-mono">{po.id}</span>
                        <span className="font-mono tabular-nums">
                          {po.totalAmount.toLocaleString("ru-RU")} ₸
                        </span>
                      </div>
                      <div className="text-slate-600">
                        {po.items.map((i) => `${i.name} ×${i.qty}`).join(", ")}
                      </div>
                      <div className="text-slate-500">
                        {po.dateFmt} · {po.paymentMethod === "kaspi" ? "Kaspi QR" : "Карта"} ·{" "}
                        {po.status === "issued" ? "Берілді" : "Төленді"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="mb-3 text-base font-bold text-slate-900">
                Эвакуатор сұраныстары ({myTowRequests.length})
              </h2>
              {myTowRequests.length === 0 ? (
                <p className="text-xs text-slate-500">Эвакуатор сұраныстары жоқ.</p>
              ) : (
                <div className="space-y-2.5">
                  {myTowRequests.map((tr) => (
                    <div
                      key={tr.id}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span className="font-mono">{tr.id}</span>
                        <span className="font-mono tabular-nums">
                          {tr.price.toLocaleString("ru-RU")} ₸
                        </span>
                      </div>
                      <div className="text-slate-700 font-medium">{tr.truckName}</div>
                      <div className="text-slate-600">
                        {tr.pickupAddress} → {tr.destination}
                      </div>
                      <div className="text-slate-500">
                        {tr.dateFmt} ·{" "}
                        {tr.status === "completed"
                          ? "Аяқталды"
                          : tr.status === "on_way"
                            ? "Жолда"
                            : "Жіберілді"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1B: MILEAGE CALCULATOR & DIGITAL SERVICE PASSPORT */}
      {activeTab === "calculator-passport" && (
        <ServiceCalculatorAndPassport
          currentUser={currentUser}
          services={services}
          onBookWithService={(srvId) => handleSelectService(srvId)}
        />
      )}

      {/* TAB 5: REPAIRED CARS PHOTO GALLERY + CLIENT REVIEWS */}
      {activeTab === "reviews-gallery" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Жөнделген көліктер және клиент пікірлері
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Орындалған жөндеу жұмыстарының фото-есебі мен клиенттердің нақты пікірлері
                  </p>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-sm font-bold text-slate-900 tabular-nums">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                  <span>{averageRating}</span>
                  <span className="text-xs font-normal text-slate-500">
                    ({reviews.length} пікір)
                  </span>
                </div>
              </div>

              <div className="mb-4 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setReviewFilterServiceId(0)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                    reviewFilterServiceId === 0
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Барлығы
                </button>
                {services.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setReviewFilterServiceId(s.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                      reviewFilterServiceId === s.id
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>

              {filteredReviews.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
                  Бұл санат бойынша әзірге пікірлер жоқ. Бірінші болып пікір қалдырыңыз!
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {filteredReviews.map((rev) => (
                    <article
                      key={rev.id}
                      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxReview(rev)}
                        className="relative block w-full text-left focus:outline-none"
                      >
                        <ReviewVisual
                          src={rev.photoSrc}
                          car={rev.car}
                          serviceName={rev.serviceName}
                        />
                        <span className="sr-only">Фотоны үлкейтіп көру</span>
                      </button>

                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                            <span className="truncate font-medium text-slate-700">
                              {rev.car} · {rev.serviceName}
                            </span>
                            <span className="inline-flex shrink-0 items-center gap-0.5 font-mono font-bold text-amber-600 tabular-nums">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                              {rev.rating}.0
                            </span>
                          </div>

                          <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                            <div className="mb-0.5 font-semibold text-slate-900">
                              Орындалған жұмыс:
                            </div>
                            <p>{rev.workDone}</p>
                          </div>

                          <p className="mt-3 text-sm leading-relaxed text-slate-800">
                            «{rev.comment}»
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                          <span className="font-semibold text-slate-900">{rev.clientName}</span>
                          <span className="truncate font-mono tabular-nums">
                            {rev.mechanic} · {rev.dateFmt}
                          </span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
              <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3.5">
                <Camera className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  Пікір және фото қалдыру
                </h2>
              </div>

              <form onSubmit={handleReviewSubmit} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Аты-жөніңіз *
                  </label>
                  <input
                    type="text"
                    required
                    value={revName}
                    onChange={(e) => setRevName(e.target.value)}
                    placeholder="Мысалы: Айдос С."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Автокөлік *
                  </label>
                  <input
                    type="text"
                    required
                    value={revCar}
                    onChange={(e) => setRevCar(e.target.value)}
                    placeholder="Мысалы: Toyota Camry 70"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Қызмет түрі *
                  </label>
                  <select
                    value={revServiceId}
                    onChange={(e) => setRevServiceId(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Бағалау *
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRevRating(star)}
                        aria-label={`${star} жұлдыз`}
                        className="rounded-md p-1 transition hover:bg-slate-100"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            star <= revRating
                              ? "fill-amber-400 text-amber-500"
                              : "text-slate-300"
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 font-mono text-xs font-semibold text-slate-600 tabular-nums">
                      {revRating}.0 / 5.0
                    </span>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Қандай жұмыс жасалды? *
                  </label>
                  <input
                    type="text"
                    required
                    value={revWorkDone}
                    onChange={(e) => setRevWorkDone(e.target.value)}
                    placeholder="Мысалы: 5W-30 май мен сүзгілер ауыстырылды"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Пікіріңіз *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={revComment}
                    onChange={(e) => setRevComment(e.target.value)}
                    placeholder="Мысалы: Май ауыстырдым, қатты ұнады! Бәрі таза әрі жылдам."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Шебер (қалауыңызша)
                  </label>
                  <input
                    type="text"
                    value={revMechanic}
                    onChange={(e) => setRevMechanic(e.target.value)}
                    placeholder="Мысалы: Қайрат Б."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Жөнделген көліктің фотосы
                  </label>
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-blue-500 hover:text-blue-700">
                    <Upload className="h-4 w-4" />
                    <span>{revPhotoName ? revPhotoName : "Фото жүктеу (JPG / PNG)"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleReviewPhotoSelect}
                      className="hidden"
                    />
                  </label>
                  {revPhotoName && (
                    <button
                      type="button"
                      onClick={() => {
                        setRevPhotoDataUrl("");
                        setRevPhotoName("");
                      }}
                      className="mt-1.5 text-xs font-medium text-red-600 hover:underline"
                    >
                      Фотоны алып тастау
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={revBusy}
                  className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {revBusy ? "Жіберілуде..." : "Пікірді жариялау"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Photo & Work Summary Lightbox Modal */}
      {lightboxReview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setLightboxReview(null)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {lightboxReview.car} — {lightboxReview.serviceName}
                </h3>
                <p className="text-xs text-slate-500">
                  Клиент: {lightboxReview.clientName} · Шебер: {lightboxReview.mechanic} ·{" "}
                  {lightboxReview.dateFmt}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxReview(null)}
                aria-label="Жабу"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="bg-slate-900">
              <ReviewVisual
                src={lightboxReview.photoSrc}
                car={lightboxReview.car}
                serviceName={lightboxReview.serviceName}
              />
            </div>

            <div className="space-y-3 p-5">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                <span className="font-semibold text-slate-900">Орындалған жұмыс: </span>
                {lightboxReview.workDone}
              </div>
              <div className="flex items-start justify-between gap-4">
                <p className="text-sm text-slate-800">«{lightboxReview.comment}»</p>
                <span className="inline-flex shrink-0 items-center gap-1 font-mono text-sm font-bold text-amber-600 tabular-nums">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                  {lightboxReview.rating}.0
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
