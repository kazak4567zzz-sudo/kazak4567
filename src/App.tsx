import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  Bell,
  Car,
  CreditCard,
  FileText,
  Home,
  Info,
  LogIn,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  ShieldCheck,
  Truck,
  Users,
  Wrench,
} from "lucide-react";
import { api } from "./api";
import { AdminDashboard } from "./components/AdminDashboard";
import { NewOrderModal, OrderDetailModal } from "./components/AdminOrderModals";
import { AdminSections, type AdminSectionId } from "./components/AdminSections";
import { AuthModal, type AuthModalMode } from "./components/AuthModal";
import { ClientPortal, type ClientTabId } from "./components/ClientPortal";
import { AmbientGarageBackdrop } from "./components/ClientVisuals";
import type {
  AdminOverviewResponse,
  OrderRecord,
  PublicUser,
  ServiceItem,
} from "./shared/types";

type ViewId = "client-portal" | "dashboard" | AdminSectionId;

const ADMIN_NAV: { id: Exclude<ViewId, "client-portal">; label: string; icon: typeof Home }[] = [
  { id: "dashboard", label: "Басқару панелі", icon: Home },
  { id: "orders", label: "Тапсырыстар", icon: FileText },
  { id: "tow", label: "Эвакуаторлар", icon: Truck },
  { id: "clients", label: "Клиенттер", icon: Users },
  { id: "cars", label: "Автокөліктер", icon: Car },
  { id: "services", label: "Қызметтер", icon: Wrench },
  { id: "warehouse", label: "Қойма (бөлшектер)", icon: Package },
  { id: "payments", label: "Төлемдер", icon: CreditCard },
  { id: "reports", label: "Есептер мен рейтинг", icon: BarChart3 },
  { id: "settings", label: "Баптаулар", icon: Settings },
];

export default function App() {
  const todayIso = new Date().toISOString().split("T")[0];

  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<PublicUser | null>(null);

  const [adminClaimed, setAdminClaimed] = useState(true);
  const [envManaged, setEnvManaged] = useState(false);

  const [isAdminRoute, setIsAdminRoute] = useState(() =>
    typeof window !== "undefined" ? window.location.pathname.startsWith("/admin") : false
  );
  const [activeView, setActiveView] = useState<ViewId>("client-portal");
  const [clientTab, setClientTab] = useState<ClientTabId>("services-booking");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [boxes, setBoxes] = useState<string[]>(["Бокс 1", "Бокс 2", "Бокс 3"]);
  const [slots, setSlots] = useState<string[]>([
    "09:00",
    "10:30",
    "12:00",
    "14:00",
    "15:30",
    "17:00",
  ]);
  const [mechanics, setMechanics] = useState<string[]>(["Тағайындалмаған"]);
  const [workingHours, setWorkingHours] = useState("09:00 – 19:00");

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthModalMode>("login");

  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [detailOrder, setDetailOrder] = useState<OrderRecord | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const loadBootstrap = useCallback(async () => {
    try {
      const [catalogRes, adminRes] = await Promise.all([
        api.getCatalog(),
        api.getAdminStatus(),
      ]);
      setServices(catalogRes.services);
      setBoxes(catalogRes.boxes);
      setSlots(catalogRes.slots);
      setMechanics(catalogRes.mechanics);
      setWorkingHours(catalogRes.workingHours);
      setAdminClaimed(adminRes.adminClaimed);
      setEnvManaged(adminRes.envManaged);
    } catch {
      // ignore initial error
    }
  }, []);

  const loadAdminOverview = useCallback(
    async (authToken: string) => {
      setOverviewLoading(true);
      try {
        const res = await api.getAdminOverview(authToken);
        setOverview(res);
        setWorkingHours(res.workingHours);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Деректер жүктелмеді.");
      } finally {
        setOverviewLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    if (token && currentUser?.role === "admin") {
      loadAdminOverview(token);
    } else {
      setOverview(null);
    }
  }, [token, currentUser, loadAdminOverview]);

  function openAuth(mode: AuthModalMode) {
    setAuthMode(mode);
    setAuthModalOpen(true);
  }

  useEffect(() => {
    function handlePopState() {
      setIsAdminRoute(window.location.pathname.startsWith("/admin"));
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  function navigatePath(pathname: "/" | "/admin") {
    if (typeof window !== "undefined" && window.location.pathname !== pathname) {
      window.history.pushState({}, "", pathname);
    }
    setIsAdminRoute(pathname === "/admin");
  }

  function handleAuthSuccess(newToken: string, user: PublicUser, message: string) {
    setToken(newToken);
    setCurrentUser(user);
    setAdminClaimed(true);
    setAuthModalOpen(false);
    showToast(message);
    if (user.role === "admin") {
      setActiveView("dashboard");
      navigatePath("/admin");
    } else {
      setActiveView("client-portal");
      setClientTab("services-booking");
      navigatePath("/");
    }
  }

  function handleLogout() {
    setToken(null);
    setCurrentUser(null);
    setOverview(null);
    setActiveView("client-portal");
    setClientTab("services-booking");
    navigatePath("/");
    showToast("Жүйеден шықтыңыз.");
  }

  const isAdmin = currentUser?.role === "admin";
  const notifCount = overview?.messageLogs.length ?? 0;

  if (!isAdmin && isAdminRoute) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#07101f] p-5 text-white">
        <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0b1628] p-7 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">AutoService Әкімші</h1>
              <p className="text-xs text-slate-400">Қызметкерлерге арналған бөлек басқару панелі</p>
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-slate-300">
            Бұл бет тек автосервис әкімшісіне арналған. Тапсырыстар, қойма, эвакуатор және
            шеберлер рейтингін басқару үшін әкімші аккаунтымен кіріңіз.
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => openAuth(!adminClaimed && !envManaged ? "admin-setup" : "login")}
              className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              {!adminClaimed && !envManaged ? "Әкімші құпиясөзін орнату" : "Әкімші ретінде кіру"}
            </button>
            <button
              type="button"
              onClick={() => navigatePath("/")}
              className="w-full rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
            >
              Клиент порталына оралу
            </button>
          </div>
        </div>

        <AuthModal
          isOpen={authModalOpen}
          mode={authMode}
          adminClaimed={adminClaimed}
          envManaged={envManaged}
          onModeChange={setAuthMode}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={handleAuthSuccess}
        />

        {toastMsg && (
          <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
            {toastMsg}
          </div>
        )}
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="relative flex min-h-screen flex-col text-slate-900">
        <AmbientGarageBackdrop />
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex h-[72px] max-w-[1640px] items-center justify-between gap-8 px-5 sm:px-8">
            <span className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              AutoService
            </span>

            <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
              <button
                type="button"
                onClick={() => setClientTab("services-booking")}
                className={`transition whitespace-nowrap shrink-0 ${
                  clientTab === "services-booking"
                    ? "font-semibold text-blue-600"
                    : "hover:text-slate-900"
                }`}
              >
                Қызметтер
              </button>
              <button
                type="button"
                onClick={() => setClientTab("specialists")}
                className={`transition whitespace-nowrap shrink-0 ${
                  clientTab === "specialists"
                    ? "font-semibold text-blue-600"
                    : "hover:text-slate-900"
                }`}
              >
                Мамандар
              </button>
              <button
                type="button"
                onClick={() => setClientTab("calculator-passport")}
                className={`transition whitespace-nowrap shrink-0 ${
                  clientTab === "calculator-passport"
                    ? "font-semibold text-blue-600"
                    : "hover:text-slate-900"
                }`}
              >
                ТО калькуляторы
              </button>
              <button
                type="button"
                onClick={() => setClientTab("parts-store")}
                className={`transition whitespace-nowrap shrink-0 ${
                  clientTab === "parts-store"
                    ? "font-semibold text-blue-600"
                    : "hover:text-slate-900"
                }`}
              >
                Запчастар
              </button>
              <button
                type="button"
                onClick={() => setClientTab("tow-dispatch")}
                className={`transition whitespace-nowrap shrink-0 ${
                  clientTab === "tow-dispatch"
                    ? "font-semibold text-blue-600"
                    : "hover:text-slate-900"
                }`}
              >
                Эвакуатор
              </button>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              {currentUser ? (
                <>
                  <div className="hidden items-center gap-2.5 text-right sm:flex">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
                      {currentUser.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 whitespace-nowrap">
                      {currentUser.name}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 sm:text-sm"
                  >
                    <LogOut className="h-4 w-4" />
                    Шығу
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => openAuth("login")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <LogIn className="h-4 w-4" />
                    Кіру
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuth("register")}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                  >
                    Тіркелу
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1640px] flex-1 p-5 sm:p-8 lg:py-9">
          <ClientPortal
            currentUser={currentUser}
            token={token}
            activeTab={clientTab}
            onTabChange={setClientTab}
            services={services}
            boxes={boxes}
            slots={slots}
            todayIso={todayIso}
            onOpenAuth={openAuth}
            onUserUpdated={(u) => setCurrentUser(u)}
            onNotify={showToast}
            onOrderCreated={() => {}}
          />
        </main>

        <footer className="border-t border-white/15 bg-[#07101f]/80 py-5 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-3 px-5 text-sm text-slate-300 sm:px-8">
            <span>AutoService · Жұмыс режимі: {workingHours}</span>
            <button
              type="button"
              onClick={() => {
                navigatePath("/admin");
                openAuth(!adminClaimed && !envManaged ? "admin-setup" : "login");
              }}
              className="font-medium text-slate-300 hover:text-white hover:underline"
            >
              Қызметкерлер мен әкімші кіруі (/admin)
            </button>
          </div>
        </footer>

        <AuthModal
          isOpen={authModalOpen}
          mode={authMode}
          adminClaimed={adminClaimed}
          envManaged={envManaged}
          onModeChange={setAuthMode}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={handleAuthSuccess}
        />

        {toastMsg && (
          <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#0b1628] px-4 py-2.5 text-sm font-medium text-white shadow-lg">
            {toastMsg}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#f4f6f9] text-slate-900">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col justify-between bg-[#0b1628] px-3.5 py-5 text-slate-300 transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="mb-4 flex items-center gap-3 border-b border-white/10 px-2.5 pb-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <Car className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-white">AutoService</div>
              <div className="text-[11px] text-slate-400">Автосервис басқару жүйесі</div>
            </div>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto pr-0.5">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveView(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium whitespace-nowrap transition ${
                    active
                      ? "bg-blue-600 font-semibold text-white"
                      : "text-slate-300 hover:bg-[#15243d] hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}

            <div className="my-2 border-t border-white/10" />

            <button
              type="button"
              onClick={() => {
                setActiveView("client-portal");
                setSidebarOpen(false);
              }}
              className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium whitespace-nowrap transition ${
                activeView === "client-portal"
                  ? "bg-blue-600 font-semibold text-white"
                  : "text-slate-300 hover:bg-[#15243d] hover:text-white"
              }`}
            >
              <Users className="h-4 w-4 shrink-0" />
              Клиент порталы
            </button>
          </nav>
        </div>

        <div className="mt-4 flex items-center gap-2.5 rounded-lg border border-white/10 bg-[#132138] px-3.5 py-3">
          <Info className="h-4 w-4 shrink-0 text-slate-400" />
          <div>
            <div className="text-xs font-semibold text-white">Автосервис</div>
            <div className="text-[11px] text-slate-400">Жұмыс режимі: {workingHours}</div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:ml-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-7">
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Мәзір"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Тапсырыс немесе көлік іздеу..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setActiveView(activeView === "client-portal" ? "dashboard" : "client-portal")
              }
              className="hidden rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 whitespace-nowrap hover:bg-blue-100 sm:inline-flex"
            >
              {activeView === "client-portal" ? "Басқару панелі" : "Клиент порталы"}
            </button>

            <button
              type="button"
              onClick={() => setActiveView("reports")}
              title="Хабарламалар"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Bell className="h-4 w-4" />
              {notifCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 font-mono text-[10px] font-bold text-white">
                  {notifCount}
                </span>
              )}
            </button>

            <div className="h-6 w-px bg-slate-200" />

            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-xs font-bold text-slate-700">
                {currentUser.name.charAt(0).toUpperCase()}
              </div>
              <div className="hidden text-left sm:block">
                <div className="text-xs font-semibold text-slate-900">{currentUser.name}</div>
                <div className="text-[11px] text-slate-500">{currentUser.roleLabel}</div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Шығу"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Шығу</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1380px] flex-1 p-4 sm:p-7">
          {activeView === "client-portal" ? (
            <ClientPortal
              currentUser={currentUser}
              token={token}
              activeTab={clientTab}
              onTabChange={setClientTab}
              services={services}
              boxes={boxes}
              slots={slots}
              todayIso={todayIso}
              onOpenAuth={openAuth}
              onUserUpdated={(u) => setCurrentUser(u)}
              onNotify={showToast}
              onOrderCreated={() => {
                if (token) loadAdminOverview(token);
              }}
            />
          ) : overviewLoading && !overview ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Деректер жүктелуде...
            </div>
          ) : activeView === "dashboard" ? (
            <AdminDashboard
              orders={overview?.orders ?? []}
              services={services}
              searchQuery={globalSearch}
              onNewOrder={() => setNewOrderOpen(true)}
              onOpenDetail={(o) => setDetailOrder(o)}
              onNavigateOrders={() => setActiveView("orders")}
            />
          ) : (
            <AdminSections
              section={activeView}
              token={token!}
              orders={overview?.orders ?? []}
              clients={overview?.clients ?? []}
              parts={overview?.parts ?? []}
              partOrders={overview?.partOrders ?? []}
              towTrucks={overview?.towTrucks ?? []}
              towRequests={overview?.towRequests ?? []}
              reviews={overview?.reviews ?? []}
              specialists={overview?.specialists ?? []}
              services={services}
              boxes={boxes}
              slots={slots}
              mechanics={mechanics}
              messageLogs={overview?.messageLogs ?? []}
              workingHours={workingHours}
              todayIso={todayIso}
              globalSearch={globalSearch}
              onNewOrder={() => setNewOrderOpen(true)}
              onOpenDetail={(o) => setDetailOrder(o)}
              onOpenAuth={openAuth}
              onRefresh={() => loadAdminOverview(token!)}
              onNotify={showToast}
            />
          )}
        </main>
      </div>

      <AuthModal
        isOpen={authModalOpen}
        mode={authMode}
        adminClaimed={adminClaimed}
        envManaged={envManaged}
        onModeChange={setAuthMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      {token && (
        <>
          <NewOrderModal
            isOpen={newOrderOpen}
            token={token}
            services={services}
            boxes={boxes}
            slots={slots}
            mechanics={mechanics}
            todayIso={todayIso}
            onClose={() => setNewOrderOpen(false)}
            onCreated={() => loadAdminOverview(token)}
            onNotify={showToast}
          />
          <OrderDetailModal
            order={detailOrder}
            token={token}
            mechanics={mechanics}
            onClose={() => setDetailOrder(null)}
            onSaved={() => loadAdminOverview(token)}
            onNotify={showToast}
          />
        </>
      )}

      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 rounded-lg bg-[#0b1628] px-4 py-2.5 text-sm font-medium text-white shadow-lg">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
