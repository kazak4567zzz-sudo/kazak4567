import { Check, ClipboardList, Coins, Eye, Plus, Wrench } from "lucide-react";
import type { OrderRecord, ServiceItem } from "../shared/types";
import { StatusBadge } from "./StatusBadge";

interface AdminDashboardProps {
  orders: OrderRecord[];
  services: ServiceItem[];
  searchQuery: string;
  onNewOrder: () => void;
  onOpenDetail: (order: OrderRecord) => void;
  onNavigateOrders: () => void;
}

export function AdminDashboard({
  orders,
  services,
  searchQuery,
  onNewOrder,
  onOpenDetail,
  onNavigateOrders,
}: AdminDashboardProps) {
  const totalCount = 123 + orders.length;
  const activeOrders = orders.filter(
    (o) => o.status === "in_progress" || o.status === "diagnostics"
  ).length;
  const doneOrders = orders.filter((o) => o.status === "completed").length;
  const pendingOrders = orders.filter((o) => o.status === "pending").length;
  const totalRevenue = orders.reduce((sum, o) => sum + Number(o.amount || 0), 0);

  const days = ["Дс", "Сс", "Ср", "Бс", "Жм", "Сб", "Жс"];
  const vals = [10, 14, 11, 13.5, 16.5, 14.5, Math.min(25, 21 + Math.max(0, orders.length - 5))];
  const w = 560;
  const h = 195;
  const padL = 36;
  const padB = 28;
  const padT = 16;
  const padR = 16;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const maxV = 25;

  const pts = vals.map((v, i) => ({
    x: padL + (i / (vals.length - 1)) * plotW,
    y: padT + plotH - (Math.min(v, maxV) / maxV) * plotH,
    v,
    label: days[i],
  }));

  const linePath = pts
    .map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`))
    .join(" ");
  const areaPath = `${linePath} L ${pts[pts.length - 1].x} ${padT + plotH} L ${pts[0].x} ${
    padT + plotH
  } Z`;

  const cDone = 85 + doneOrders;
  const cProg = 32 + activeOrders;
  const cPend = 6 + pendingOrders;
  const cAll = cDone + cProg + cPend;
  const pDone = Math.round((cDone / cAll) * 100);
  const pProg = Math.round((cProg / cAll) * 100);
  const pPend = 100 - pDone - pProg;

  const q = searchQuery.trim().toLowerCase();
  const recent = orders
    .filter((o) => !q || `${o.id} ${o.client} ${o.car} ${o.plate}`.toLowerCase().includes(q))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Басқару панелі</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Автосервистің жалпы жұмысы туралы мәлімет
          </p>
        </div>
        <button
          type="button"
          onClick={onNewOrder}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Жаңа тапсырыс
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Барлық тапсырыс</div>
            <div className="mt-0.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {totalCount}
            </div>
            <div className="mt-1 text-xs font-semibold text-emerald-600">
              +12% <span className="font-normal text-slate-400">өткен аймен салыстырғанда</span>
            </div>
          </div>
        </div>

        <div className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Жөндеуде</div>
            <div className="mt-0.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {32 + activeOrders}
            </div>
            <div className="mt-1 text-xs font-semibold text-emerald-600">+6%</div>
          </div>
        </div>

        <div className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Check className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Аяқталған</div>
            <div className="mt-0.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {85 + doneOrders}
            </div>
            <div className="mt-1 text-xs font-semibold text-emerald-600">+18%</div>
          </div>
        </div>

        <div className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <Coins className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Жалпы түсім</div>
            <div className="mt-0.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {(3245000 + totalRevenue).toLocaleString("ru-RU")} ₸
            </div>
            <div className="mt-1 text-xs font-semibold text-emerald-600">+21%</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Тапсырыстар динамикасы</h2>
            <span className="text-xs text-slate-400">Апта күндері бойынша</span>
          </div>
          <svg viewBox={`0 0 ${w} ${h}`} className="block h-auto w-full">
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1d64f2" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#1d64f2" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {[0, 5, 10, 15, 20, 25].map((v) => {
              const y = padT + plotH - (v / maxV) * plotH;
              return (
                <g key={v}>
                  <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeWidth="1" />
                  <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">
                    {v}
                  </text>
                </g>
              );
            })}
            <path d={areaPath} fill="url(#areaGrad)" />
            <path d={linePath} fill="none" stroke="#1d64f2" strokeWidth="2.5" strokeLinejoin="round" />
            {pts.map((p) => (
              <g key={p.label}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="4.5"
                  fill="#ffffff"
                  stroke="#1d64f2"
                  strokeWidth="2.5"
                />
                <text x={p.x} y={h - 6} textAnchor="middle" fontSize="11" fill="#64748b">
                  {p.label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-slate-900">Тапсырыстар мәртебесі</h2>
          </div>
          <div className="flex flex-wrap items-center justify-around gap-5 pt-2">
            <svg width="164" height="164" viewBox="0 0 42 42">
              <circle
                cx="21"
                cy="21"
                r="15.915"
                fill="transparent"
                stroke="#16a34a"
                strokeWidth="5.5"
                strokeDasharray={`${pDone} ${100 - pDone}`}
                strokeDashoffset="25"
              />
              <circle
                cx="21"
                cy="21"
                r="15.915"
                fill="transparent"
                stroke="#1d64f2"
                strokeWidth="5.5"
                strokeDasharray={`${pProg} ${100 - pProg}`}
                strokeDashoffset={25 - pDone}
              />
              <circle
                cx="21"
                cy="21"
                r="15.915"
                fill="transparent"
                stroke="#e2e8f0"
                strokeWidth="5.5"
                strokeDasharray={`${pPend} ${100 - pPend}`}
                strokeDashoffset={25 - pDone - pProg}
              />
              <text
                x="21"
                y="20.5"
                textAnchor="middle"
                fontSize="6.2"
                fontWeight="700"
                fill="#0f172a"
              >
                {cAll}
              </text>
              <text x="21" y="25.5" textAnchor="middle" fontSize="2.7" fill="#64748b">
                тапсырыс
              </text>
            </svg>
            <div className="space-y-3 text-sm text-slate-700">
              <div className="flex items-center gap-2.5">
                <span className="h-3 w-3 rounded-xs bg-emerald-600" />
                <span>
                  Аяқталған —{" "}
                  <strong className="font-mono tabular-nums">
                    {cDone} ({pDone}%)
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="h-3 w-3 rounded-xs bg-blue-600" />
                <span>
                  Жөндеуде —{" "}
                  <strong className="font-mono tabular-nums">
                    {cProg} ({pProg}%)
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="h-3 w-3 rounded-xs bg-slate-300" />
                <span>
                  Қабылданды —{" "}
                  <strong className="font-mono tabular-nums">
                    {cPend} ({pPend}%)
                  </strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">Соңғы тапсырыстар</h2>
          <button
            type="button"
            onClick={onNavigateOrders}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
          >
            Барлық тапсырыстар →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                <th className="px-3 py-2.5">№</th>
                <th className="px-3 py-2.5">Клиент</th>
                <th className="px-3 py-2.5">Автокөлік</th>
                <th className="px-3 py-2.5">Қызмет түрі</th>
                <th className="px-3 py-2.5">Сомасы</th>
                <th className="px-3 py-2.5">Мәртебесі</th>
                <th className="px-3 py-2.5">Күні</th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent.map((o) => {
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
                    <td className="px-3 py-3 font-medium text-slate-900">{o.client}</td>
                    <td className="px-3 py-3 text-slate-700">{o.car}</td>
                    <td className="px-3 py-3 text-slate-600">{srv?.name ?? "Қызмет"}</td>
                    <td className="px-3 py-3 font-mono font-bold text-slate-900 tabular-nums">
                      {o.amount.toLocaleString("ru-RU")} ₸
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-slate-500 tabular-nums">
                      {o.dateFmt}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(o)}
                        title="Толығырақ"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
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
