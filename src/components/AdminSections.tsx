import { useState } from "react";
import { Download, Eye, Plus, Star } from "lucide-react";
import { api } from "../api";
import type {
  MessageLogRecord,
  OrderRecord,
  PartOrderRecord,
  PartRecord,
  PublicUser,
  ReviewRecord,
  ServiceItem,
  SpecialistRecord,
  TowRequestRecord,
  TowRequestStatus,
  TowTruckRecord,
  TowTruckStatus,
} from "../shared/types";
import { StatusBadge } from "./StatusBadge";
import type { AuthModalMode } from "./AuthModal";

export type AdminSectionId =
  | "orders"
  | "tow"
  | "clients"
  | "cars"
  | "services"
  | "warehouse"
  | "payments"
  | "reports"
  | "settings";

interface AdminSectionsProps {
  section: AdminSectionId;
  token: string;
  orders: OrderRecord[];
  clients: PublicUser[];
  parts: PartRecord[];
  partOrders: PartOrderRecord[];
  towTrucks: TowTruckRecord[];
  towRequests: TowRequestRecord[];
  reviews: ReviewRecord[];
  specialists: SpecialistRecord[];
  services: ServiceItem[];
  boxes: string[];
  slots: string[];
  mechanics: string[];
  messageLogs: MessageLogRecord[];
  workingHours: string;
  todayIso: string;
  globalSearch: string;
  onNewOrder: () => void;
  onOpenDetail: (order: OrderRecord) => void;
  onOpenAuth: (mode: AuthModalMode) => void;
  onRefresh: () => void;
  onNotify: (msg: string) => void;
}

export function AdminSections({
  section,
  token,
  orders,
  clients,
  parts,
  partOrders,
  towTrucks,
  towRequests,
  reviews,
  specialists,
  services,
  boxes,
  slots,
  mechanics,
  messageLogs,
  workingHours,
  todayIso,
  globalSearch,
  onNewOrder,
  onOpenDetail,
  onOpenAuth,
  onRefresh,
  onNotify,
}: AdminSectionsProps) {
  const [ordersSearch, setOrdersSearch] = useState("");
  const [ordersFilter, setOrdersFilter] = useState("all");
  const [scheduleDate, setScheduleDate] = useState(todayIso);
  const [hoursInput, setHoursInput] = useState(workingHours);
  const [zipBusy, setZipBusy] = useState(false);

  if (section === "orders") {
    const q = (ordersSearch || globalSearch).trim().toLowerCase();
    const filtered = orders.filter(
      (o) =>
        (ordersFilter === "all" || o.status === ordersFilter) &&
        `${o.id} ${o.client} ${o.car} ${o.plate}`.toLowerCase().includes(q)
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Тапсырыстар және бокстар кестесі
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Тапсырыстарды басқару, фото-есеп жүктеу және бокс уақытын бақылау
            </p>
          </div>
          <button
            type="button"
            onClick={onNewOrder}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Жаңа тапсырыс
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex flex-wrap gap-3">
            <input
              type="text"
              value={ordersSearch}
              onChange={(e) => setOrdersSearch(e.target.value)}
              placeholder="Іздеу (№, клиент, көлік)..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm sm:w-64 focus:border-blue-600 focus:outline-none"
            />
            <select
              value={ordersFilter}
              onChange={(e) => setOrdersFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm sm:w-52 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">Барлық мәртебелер</option>
              <option value="pending">Қабылданды</option>
              <option value="diagnostics">Диагностикада</option>
              <option value="in_progress">Жөндеуде</option>
              <option value="completed">Аяқталды</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <th className="px-3 py-2.5">№</th>
                  <th className="px-3 py-2.5">Клиент</th>
                  <th className="px-3 py-2.5">Автокөлік</th>
                  <th className="px-3 py-2.5">Бокс / Уақыт</th>
                  <th className="px-3 py-2.5">Қызмет түрі</th>
                  <th className="px-3 py-2.5">Шебер</th>
                  <th className="px-3 py-2.5">Сомасы</th>
                  <th className="px-3 py-2.5">Мәртебесі</th>
                  <th className="px-3 py-2.5">Әрекет</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-3 py-8 text-center text-slate-400">
                      Тапсырыс табылмады
                    </td>
                  </tr>
                ) : (
                  filtered.map((o) => {
                    const srv = services.find((s) => s.id === o.serviceId);
                    return (
                      <tr key={o.id} className="hover:bg-slate-50/70">
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => onOpenDetail(o)}
                            className="font-mono text-xs font-semibold text-blue-600 hover:underline tabular-nums"
                          >
                            {o.id}
                          </button>
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-medium text-slate-900">{o.client}</div>
                          <div className="text-xs text-slate-500">{o.phone}</div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="text-slate-900">{o.car}</div>
                          <div className="font-mono text-xs text-slate-500">{o.plate}</div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="text-slate-800">{o.box}</div>
                          <div className="font-mono text-xs text-slate-500 tabular-nums">
                            {o.dateFmt} · {o.time}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-slate-700">{srv?.name ?? "Қызмет"}</td>
                        <td className="px-3 py-3 text-slate-700">{o.mechanic}</td>
                        <td className="px-3 py-3 font-mono font-bold text-slate-900 tabular-nums">
                          {o.amount.toLocaleString("ru-RU")} ₸
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={o.status} />
                        </td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => onOpenDetail(o)}
                            title="Басқару"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">
              Бокстар мен тайм-слоттар күнтізбесі
            </h2>
            <input
              type="date"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-mono text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="overflow-x-auto">
            <div className="grid min-w-[680px] grid-cols-[88px_repeat(3,1fr)] gap-2.5">
              <div className="rounded-lg bg-[#0b1628] px-3 py-2.5 text-center text-xs font-semibold text-white">
                Уақыт
              </div>
              {boxes.map((b) => (
                <div
                  key={b}
                  className="rounded-lg bg-[#0b1628] px-3 py-2.5 text-center text-xs font-semibold text-white"
                >
                  {b}
                </div>
              ))}
              {slots.map((slot) => (
                <div key={slot} className="contents">
                  <div className="flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 font-mono text-xs font-bold text-slate-800 tabular-nums">
                    {slot}
                  </div>
                  {boxes.map((box) => {
                    const match = orders.find(
                      (o) =>
                        o.dateIso === scheduleDate &&
                        o.box === box &&
                        o.time === slot &&
                        o.status !== "completed"
                    );
                    if (match) {
                      return (
                        <button
                          key={`${slot}-${box}`}
                          type="button"
                          onClick={() => onOpenDetail(match)}
                          className="flex min-h-[70px] flex-col justify-between rounded-lg border border-blue-200 bg-blue-50 p-2.5 text-left transition hover:border-blue-400"
                        >
                          <span className="text-xs font-bold text-slate-900">
                            {match.car} ({match.id})
                          </span>
                          <span className="text-[11px] text-slate-600">
                            {match.client} · {match.mechanic}
                          </span>
                        </button>
                      );
                    }
                    return (
                      <div
                        key={`${slot}-${box}`}
                        className="flex min-h-[70px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/50 text-xs text-slate-400"
                      >
                        Бос
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (section === "clients") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Клиенттер базасы</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Тіркелген клиенттер мен олардың тапсырыс тарихы
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenAuth("register")}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Клиент тіркеу
          </button>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <th className="px-3 py-2.5">ID</th>
                  <th className="px-3 py-2.5">Аты-жөні</th>
                  <th className="px-3 py-2.5">Телефон</th>
                  <th className="px-3 py-2.5">Email</th>
                  <th className="px-3 py-2.5">Автокөлігі</th>
                  <th className="px-3 py-2.5">Мем. нөмірі</th>
                  <th className="px-3 py-2.5">Тапсырыстар</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clients.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-3 font-mono text-xs font-bold text-slate-800">
                      {c.id}
                    </td>
                    <td className="px-3 py-3 font-medium text-slate-900">{c.name}</td>
                    <td className="px-3 py-3 text-slate-700">{c.phone}</td>
                    <td className="px-3 py-3 text-slate-600">{c.email}</td>
                    <td className="px-3 py-3 text-slate-700">{c.car}</td>
                    <td className="px-3 py-3 font-mono text-xs font-bold text-slate-900">
                      {c.plate}
                    </td>
                    <td className="px-3 py-3 font-mono tabular-nums text-slate-700">
                      {c.orderCount ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (section === "cars") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Автокөліктер тізілімі
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Сервисте қызмет көрсетілген көліктер
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <th className="px-3 py-2.5">Мем. нөмірі</th>
                  <th className="px-3 py-2.5">Маркасы және моделі</th>
                  <th className="px-3 py-2.5">Иесі</th>
                  <th className="px-3 py-2.5">Соңғы қызметі</th>
                  <th className="px-3 py-2.5">Соңғы мәртебесі</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => {
                  const srv = services.find((s) => s.id === o.serviceId);
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-3 font-mono text-xs font-bold text-slate-900">
                        {o.plate}
                      </td>
                      <td className="px-3 py-3 text-slate-800">{o.car}</td>
                      <td className="px-3 py-3 text-slate-700">{o.client}</td>
                      <td className="px-3 py-3 text-slate-600">{srv?.name ?? "-"}</td>
                      <td className="px-3 py-3">
                        <StatusBadge status={o.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (section === "services") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Қызметтер прайс-парағы
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Автосервис көрсететін қызметтер мен бағалар
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <th className="px-3 py-2.5">Код</th>
                  <th className="px-3 py-2.5">Санаты</th>
                  <th className="px-3 py-2.5">Қызмет атауы</th>
                  <th className="px-3 py-2.5">Орындалу уақыты</th>
                  <th className="px-3 py-2.5">Бағасы</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {services.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-3 font-mono text-xs text-slate-600">SRV-0{s.id}</td>
                    <td className="px-3 py-3 text-slate-600">{s.cat}</td>
                    <td className="px-3 py-3 font-semibold text-slate-900">{s.name}</td>
                    <td className="px-3 py-3 text-slate-700">{s.duration}</td>
                    <td className="px-3 py-3 font-mono font-bold text-slate-900 tabular-nums">
                      {s.price.toLocaleString("ru-RU")} ₸
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (section === "warehouse") {
    async function handleAdjust(sku: string, delta: number) {
      try {
        await api.adjustPart(token, sku, delta);
        onRefresh();
      } catch (err) {
        onNotify(err instanceof Error ? err.message : "Жаңарту сәтсіз.");
      }
    }

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Қойма (қосалқы бөлшектер)
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Шығын материалдары мен бөлшектер қалдығы
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <th className="px-3 py-2.5">Артикул</th>
                  <th className="px-3 py-2.5">Атауы</th>
                  <th className="px-3 py-2.5">Бағасы</th>
                  <th className="px-3 py-2.5">Қалдығы</th>
                  <th className="px-3 py-2.5">Күйі</th>
                  <th className="px-3 py-2.5">Есептеу</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parts.map((p) => (
                  <tr key={p.sku} className="hover:bg-slate-50/70">
                    <td className="px-3 py-3 font-mono text-xs font-bold text-slate-900">
                      {p.sku}
                    </td>
                    <td className="px-3 py-3 text-slate-800">{p.name}</td>
                    <td className="px-3 py-3 font-mono font-bold text-slate-900 tabular-nums">
                      {p.price.toLocaleString("ru-RU")} ₸
                    </td>
                    <td className="px-3 py-3 font-mono font-semibold text-slate-900 tabular-nums">
                      {p.qty} дана
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
                          p.qty <= 5
                            ? "border-amber-200 bg-amber-50 text-amber-800"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {p.qty <= 5 ? "Азайып қалды" : "Қоймада бар"}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAdjust(p.sku, 1)}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdjust(p.sku, -1)}
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          -1
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Онлайн сатып алынған бөлшектер ({partOrders.length})
            </h2>
          </div>
          {partOrders.length === 0 ? (
            <p className="text-sm text-slate-500">Әзірге онлайн бөлшек тапсырыстары жоқ.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                    <th className="px-3 py-2.5">№</th>
                    <th className="px-3 py-2.5">Клиент</th>
                    <th className="px-3 py-2.5">Тауарлар</th>
                    <th className="px-3 py-2.5">Алу / Жеткізу</th>
                    <th className="px-3 py-2.5">Сомасы</th>
                    <th className="px-3 py-2.5">Күйі</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {partOrders.map((po) => (
                    <tr key={po.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-3 font-mono text-xs font-bold text-blue-600">
                        {po.id}
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium text-slate-900">{po.client}</div>
                        <div className="text-xs text-slate-500">{po.phone}</div>
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-700">
                        {po.items.map((i) => `${i.name} ×${i.qty}`).join(", ")}
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-600">{po.address}</td>
                      <td className="px-3 py-3 font-mono font-bold text-slate-900 tabular-nums">
                        {po.totalAmount.toLocaleString("ru-RU")} ₸
                      </td>
                      <td className="px-3 py-3">
                        {po.status === "issued" ? (
                          <span className="inline-flex rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            Берілді
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await api.updatePartOrderStatus(token, po.id, "issued");
                                onRefresh();
                                onNotify(`${po.id} берілді деп белгіленді.`);
                              } catch (err) {
                                onNotify(
                                  err instanceof Error ? err.message : "Жаңарту сәтсіз."
                                );
                              }
                            }}
                            className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 whitespace-nowrap"
                          >
                            Төленді · Берілді ету
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (section === "tow") {
    async function toggleTruck(truckId: string, nextStatus: TowTruckStatus) {
      try {
        await api.updateTowTruckStatus(token, truckId, nextStatus);
        onRefresh();
        onNotify("Эвакуатор күйі жаңартылды.");
      } catch (err) {
        onNotify(err instanceof Error ? err.message : "Күй жаңартылмады.");
      }
    }

    async function changeReqStatus(reqId: string, status: TowRequestStatus) {
      try {
        await api.updateTowRequestStatus(token, reqId, status);
        onRefresh();
        onNotify("Сұраныс мәртебесі жаңартылды.");
      } catch (err) {
        onNotify(err instanceof Error ? err.message : "Жаңарту сәтсіз.");
      }
    }

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Эвакуаторлар және сұраныстар
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Эвакуаторлардың «Бос / Бос емес» мәртебесін және клиент сұраныстарын басқару
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {towTrucks.map((t) => {
            const isFree = t.status === "available";
            return (
              <div
                key={t.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-500">{t.id}</span>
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
                  <div className="mt-2 text-sm font-bold text-slate-900">{t.name}</div>
                  <div className="text-xs text-slate-500">
                    {t.driver} · {t.plate}
                  </div>
                  <div className="mt-2 font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {t.price.toLocaleString("ru-RU")} ₸
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleTruck(t.id, isFree ? "busy" : "available")}
                  className="mt-4 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  {isFree ? "Бос емес ету" : "Бос ету"}
                </button>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-base font-bold text-slate-900">
            Түскен эвакуатор сұраныстары ({towRequests.length})
          </h2>
          {towRequests.length === 0 ? (
            <p className="text-sm text-slate-500">Әзірге эвакуатор сұраныстары жоқ.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                    <th className="px-3 py-2.5">№</th>
                    <th className="px-3 py-2.5">Клиент / Көлік</th>
                    <th className="px-3 py-2.5">Эвакуатор</th>
                    <th className="px-3 py-2.5">Мекенжай</th>
                    <th className="px-3 py-2.5">Сомасы</th>
                    <th className="px-3 py-2.5">Мәртебесі</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {towRequests.map((tr) => (
                    <tr key={tr.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-3 font-mono text-xs font-bold text-blue-600">
                        {tr.id}
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium text-slate-900">
                          {tr.client} · {tr.car}
                        </div>
                        <div className="text-xs text-slate-500">{tr.phone}</div>
                      </td>
                      <td className="px-3 py-3 text-slate-700">{tr.truckName}</td>
                      <td className="px-3 py-3 text-xs text-slate-600">
                        <div>{tr.pickupAddress}</div>
                        <div className="text-slate-400">→ {tr.destination}</div>
                      </td>
                      <td className="px-3 py-3 font-mono font-bold text-slate-900 tabular-nums">
                        {tr.price.toLocaleString("ru-RU")} ₸
                      </td>
                      <td className="px-3 py-3">
                        <select
                          value={tr.status}
                          onChange={(e) =>
                            changeReqStatus(tr.id, e.target.value as TowRequestStatus)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                        >
                          <option value="dispatched">Жіберілді</option>
                          <option value="on_way">Жолда</option>
                          <option value="completed">Аяқталды (босату)</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (section === "payments") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Төлемдер және касса</h1>
          <p className="mt-0.5 text-sm text-slate-500">Тапсырыстар бойынша қаржылық есеп</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <th className="px-3 py-2.5">Тапсырыс №</th>
                  <th className="px-3 py-2.5">Клиент</th>
                  <th className="px-3 py-2.5">Қызмет</th>
                  <th className="px-3 py-2.5">Сомасы</th>
                  <th className="px-3 py-2.5">Төлем түрі</th>
                  <th className="px-3 py-2.5">Төлем күйі</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => {
                  const srv = services.find((s) => s.id === o.serviceId);
                  const paid = o.status === "completed";
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => onOpenDetail(o)}
                          className="font-mono text-xs font-semibold text-blue-600 hover:underline tabular-nums"
                        >
                          {o.id}
                        </button>
                      </td>
                      <td className="px-3 py-3 text-slate-900">{o.client}</td>
                      <td className="px-3 py-3 text-slate-600">{srv?.name ?? "-"}</td>
                      <td className="px-3 py-3 font-mono font-bold text-slate-900 tabular-nums">
                        {o.amount.toLocaleString("ru-RU")} ₸
                      </td>
                      <td className="px-3 py-3 text-slate-700">
                        {paid ? "Kaspi QR / Карта" : "Күтілуде"}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-md border px-2.5 py-0.5 text-xs font-semibold ${
                            paid
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          {paid ? "Төленді" : "Төленбеген"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (section === "reports") {
    const activeMechanics = mechanics.slice(1);
    const maxCount = Math.max(
      1,
      ...activeMechanics.map((m) => orders.filter((o) => o.mechanic === m).length)
    );

    const rankedSpecs = [...specialists].sort(
      (a, b) => b.rating - a.rating || b.ratingCount - a.ratingCount
    );
    const totalSpecVotes = specialists.reduce((sum, s) => sum + s.ratingCount, 0);
    const avgSpecRating =
      totalSpecVotes > 0
        ? (
            specialists.reduce((sum, s) => sum + s.rating * s.ratingCount, 0) /
            totalSpecVotes
          ).toFixed(2)
        : "0.00";
    const avgRevRating =
      reviews.length > 0
        ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
        : "0.0";

    const starDist = [5, 4, 3, 2, 1].map((star) => {
      const count = reviews.filter((r) => r.rating === star).length;
      const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
      return { star, count, pct };
    });

    async function handleClearLogs() {
      try {
        await api.clearLogs(token);
        onRefresh();
        onNotify("Хабарламалар журналы тазартылды.");
      } catch (err) {
        onNotify(err instanceof Error ? err.message : "Тазарту сәтсіз.");
      }
    }

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Есептер, рейтинг және хабарламалар
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Шеберлер рейтингі, клиент пікірлерінің статистикасы және хабарлама тарихы
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">Шеберлер рейтингі (Көшбасшылар)</h2>
              <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                Орташа: {avgSpecRating} ({totalSpecVotes} дауыс)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Шебер</th>
                    <th className="px-3 py-2">Рейтинг</th>
                    <th className="px-3 py-2 text-right">Дауыс</th>
                    <th className="px-3 py-2 text-right">Тапсырыс</th>
                    <th className="px-3 py-2 text-right">Тәжірибе</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rankedSpecs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-3 py-6 text-center text-slate-400">
                        Мамандар дерегі жоқ
                      </td>
                    </tr>
                  ) : (
                    rankedSpecs.map((spec, idx) => {
                      const assignedCount = orders.filter((o) => o.mechanic === spec.shortName).length;
                      return (
                        <tr key={spec.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2.5 font-mono text-xs font-bold text-slate-900 tabular-nums">
                            #{idx + 1}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-semibold text-slate-900">{spec.name}</div>
                            <div className="text-xs text-slate-500">{spec.specialty}</div>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-600 tabular-nums">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                              {spec.rating.toFixed(1)}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-slate-600 tabular-nums">
                            {spec.ratingCount}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                            {assignedCount}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-slate-600 tabular-nums">
                            {spec.experienceYears} жыл
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4">
            <h2 className="mb-1 text-base font-bold text-slate-900">Пікірлер бағасы</h2>
            <div className="mb-4 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {avgRevRating}
              </span>
              <span className="text-xs text-slate-500">/ 5.0 · {reviews.length} пікір</span>
            </div>
            <div className="space-y-2.5">
              {starDist.map((row) => (
                <div key={row.star} className="flex items-center gap-2.5 text-xs">
                  <span className="w-8 font-mono font-semibold text-slate-700 tabular-nums">
                    {row.star} ★
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right font-mono text-slate-500 tabular-nums">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-base font-bold text-slate-900">Механиктер жүктемесі</h2>
          <div className="space-y-3.5">
            {activeMechanics.map((m) => {
              const count = orders.filter((o) => o.mechanic === m).length;
              const pct = Math.round((count / maxCount) * 100);
              return (
                <div key={m}>
                  <div className="mb-1.5 flex justify-between text-xs font-semibold text-slate-700">
                    <span>{m}</span>
                    <span className="font-mono tabular-nums">{count} тапсырыс</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              Клиент пікірлері мен жөндеу фото-есептері ({reviews.length})
            </h2>
          </div>
          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500">Пікірлер жоқ</p>
          ) : (
            <div className="space-y-2.5">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="font-bold text-slate-900">
                      {rev.clientName} · {rev.car} ({rev.serviceName}) · ★ {rev.rating}.0
                    </div>
                    <div className="text-slate-600">
                      <span className="font-semibold text-slate-800">Жұмыс:</span> {rev.workDone}
                    </div>
                    <div className="text-slate-800">«{rev.comment}»</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await api.deleteReview(token, rev.id);
                        onRefresh();
                        onNotify("Пікір өшірілді.");
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : "Өшіру сәтсіз.");
                      }
                    }}
                    className="rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 whitespace-nowrap"
                  >
                    Өшіру
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">
              WhatsApp / Telegram хабарламалар журналы
            </h2>
            <button
              type="button"
              onClick={handleClearLogs}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Тазалау
            </button>
          </div>
          {messageLogs.length === 0 ? (
            <p className="text-sm text-slate-500">Хабарламалар жоқ</p>
          ) : (
            <div className="space-y-2.5">
              {messageLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm"
                >
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <strong className="text-slate-900">
                      {log.channel} — {log.recipient}
                    </strong>
                    <span className="font-mono text-slate-500 tabular-nums">{log.time}</span>
                  </div>
                  <p className="text-xs text-slate-700">{log.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // settings
  async function handleSaveSettings() {
    try {
      await api.updateSettings(token, hoursInput.trim());
      onRefresh();
      onNotify("Баптаулар сақталды.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Сақтау сәтсіз.");
    }
  }

  async function handleResetDemo() {
    try {
      await api.resetDemo(token);
      onRefresh();
      onNotify("Демо деректер қалпына келтірілді.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Қалпына келтіру сәтсіз.");
    }
  }

  const portalUrl = typeof window !== "undefined" ? window.location.origin : "";
  const adminUrl = portalUrl ? `${portalUrl}/admin` : "/admin";

  function handleCopyLink(url: string, msg: string) {
    if (!url) return;
    navigator.clipboard?.writeText(url);
    onNotify(msg);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Жүйе баптаулары</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Сервис жұмыс уақыты, бөлек клиент пен әкімші сілтемелері және дерекқор баптаулары
        </p>
      </div>
      <div className="max-w-xl space-y-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Автосервис жұмыс режимі
            </label>
            <input
              type="text"
              value={hoursInput}
              onChange={(e) => setHoursInput(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleSaveSettings}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Сақтау
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Демо деректерді қалпына келтіру
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Бөлек кіру сілтемелері</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Клиент порталы мен әкімші панелі толық бөлек мекенжайлар мен құқықтар арқылы жұмыс істейді.
            </p>
          </div>
          <div className="space-y-3">
            <div>
              <div className="mb-1 text-xs font-semibold text-slate-700">
                Клиенттерге арналған портал
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={portalUrl}
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700"
                />
                <button
                  type="button"
                  onClick={() => handleCopyLink(portalUrl, "Клиент порталы сілтемесі көшірілді.")}
                  className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  Көшіру
                </button>
              </div>
            </div>
            <div>
              <div className="mb-1 text-xs font-semibold text-slate-700">
                Әкімші панелі (тек қызметкерлерге)
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={adminUrl}
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700"
                />
                <button
                  type="button"
                  onClick={() => handleCopyLink(adminUrl, "Әкімші панелі сілтемесі көшірілді.")}
                  className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  Көшіру
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Жоба файлдарын сақтау (ZIP)</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Барлық бастапқы код пен суреттерді (құпия .env және уақытша дерекқорсыз) бір ZIP
              мұрағаты ретінде компьютерге тегін жүктеп алыңыз.
            </p>
          </div>
          <button
            type="button"
            disabled={zipBusy}
            onClick={async () => {
              setZipBusy(true);
              try {
                const blob = await api.downloadProjectZip(token);
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "autoservice-project.zip";
                document.body.appendChild(a);
                a.click();
                a.remove();
                URL.revokeObjectURL(url);
                onNotify("autoservice-project.zip жүктелді.");
              } catch (err) {
                onNotify(err instanceof Error ? err.message : "ZIP жүктеу сәтсіз.");
              } finally {
                setZipBusy(false);
              }
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {zipBusy ? "Дайындалуда..." : "ZIP жүктеп алу"}
          </button>
        </div>
      </div>
    </div>
  );
}
