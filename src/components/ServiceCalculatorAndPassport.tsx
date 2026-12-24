import { useState, type FormEvent } from "react";
import { Calculator, CalendarCheck, FileCheck2, Search, ShieldCheck } from "lucide-react";
import { api } from "../api";
import type { CarPassportResponse, PublicUser, ServiceItem } from "../shared/types";
import { StatusBadge } from "./StatusBadge";

interface ServiceCalculatorAndPassportProps {
  currentUser: PublicUser | null;
  services: ServiceItem[];
  onBookWithService: (serviceId: number) => void;
}

type VehicleTier = "sedan" | "suv" | "premium";
type DriveMode = "normal" | "heavy";

interface MaintenanceTask {
  id: string;
  label: string;
  intervalKm: number;
  basePrice: number;
  minutes: number;
  serviceId: number;
  note: string;
}

const TASKS: MaintenanceTask[] = [
  {
    id: "oil",
    label: "Мотор майы (5W-30) және май/ауа сүзгілері",
    intervalKm: 10000,
    basePrice: 25000,
    minutes: 45,
    serviceId: 1,
    note: "Әр 10 000 км сайын ауыстыру қозғалтқыш ресурсын сақтайды.",
  },
  {
    id: "diag",
    label: "Компьютерлік OBD-II диагностика және сенсор тексерісі",
    intervalKm: 20000,
    basePrice: 15000,
    minutes: 40,
    serviceId: 2,
    note: "Жасырын электронды қателерді ерте анықтайды.",
  },
  {
    id: "brakes",
    label: "Тежегіш колодкасы, дискі мен суппорт профилактикасы",
    intervalKm: 30000,
    basePrice: 45000,
    minutes: 90,
    serviceId: 3,
    note: "Тозу 70%-дан асса, тежегіш жолы ұзарады.",
  },
  {
    id: "sparks",
    label: "Иридий оталдыру шамдары (свеча) және дроссель тазалау",
    intervalKm: 40000,
    basePrice: 35000,
    minutes: 75,
    serviceId: 5,
    note: "Отын шығынын 8–12% азайтады, оталуды жеңілдетеді.",
  },
  {
    id: "chassis",
    label: "Жүріс бөлігі (ходовая) диагностикасы және реттеу",
    intervalKm: 50000,
    basePrice: 40000,
    minutes: 120,
    serviceId: 6,
    note: "Амортизатор, шаровой және сайлентблок күйін бақылау.",
  },
  {
    id: "engine",
    label: "Қозғалтқыш тығыздағышы мен ГРМ түйінін тексеру",
    intervalKm: 90000,
    basePrice: 85000,
    minutes: 240,
    serviceId: 4,
    note: "Ірі пробегте күрделі ақаудың алдын алады.",
  },
];

const TIER_MULTIPLIER: Record<VehicleTier, { label: string; factor: number }> = {
  sedan: { label: "Жеңіл көлік", factor: 1.0 },
  suv: { label: "Кроссовер / SUV", factor: 1.18 },
  premium: { label: "Бизнес / Премиум", factor: 1.35 },
};

function recommendedTasksForMileage(mileage: number, driveMode: DriveMode): string[] {
  const effectiveKm = driveMode === "heavy" ? mileage + 5000 : mileage;
  const picked = ["oil", "diag"];
  if (effectiveKm >= 30000) picked.push("brakes");
  if (effectiveKm >= 40000 && effectiveKm % 40000 < 15000) picked.push("sparks");
  if (effectiveKm >= 50000) picked.push("chassis");
  if (effectiveKm >= 90000) picked.push("engine");
  return picked;
}

export function ServiceCalculatorAndPassport({
  currentUser,
  services,
  onBookWithService,
}: ServiceCalculatorAndPassportProps) {
  const [tier, setTier] = useState<VehicleTier>("sedan");
  const [mileage, setMileage] = useState<number>(65000);
  const [driveMode, setDriveMode] = useState<DriveMode>("normal");
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>(() =>
    recommendedTasksForMileage(65000, "normal")
  );

  const [plateInput, setPlateInput] = useState(
    currentUser?.plate && currentUser.plate !== "-" ? currentUser.plate : ""
  );
  const [passport, setPassport] = useState<CarPassportResponse | null>(null);
  const [passportError, setPassportError] = useState("");
  const [passportBusy, setPassportBusy] = useState(false);

  function applyMileageRecommendation(nextMileage: number, nextMode: DriveMode) {
    setMileage(nextMileage);
    setDriveMode(nextMode);
    setSelectedTaskIds(recommendedTasksForMileage(nextMileage, nextMode));
  }

  function toggleTask(id: string) {
    setSelectedTaskIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const factor = TIER_MULTIPLIER[tier].factor;
  const chosenTasks = TASKS.filter((t) => selectedTaskIds.includes(t.id));
  const rawPrice = chosenTasks.reduce(
    (sum, t) => sum + Math.round((t.basePrice * factor) / 500) * 500,
    0
  );
  const onlinePrice = Math.round((rawPrice * 0.9) / 500) * 500;
  const savings = rawPrice - onlinePrice;
  const totalMinutes = chosenTasks.reduce((sum, t) => sum + t.minutes, 0);
  const durationText =
    totalMinutes === 0
      ? "0 мин"
      : totalMinutes < 60
        ? `${totalMinutes} мин`
        : `${Math.floor(totalMinutes / 60)} сағ ${totalMinutes % 60 > 0 ? `${totalMinutes % 60} мин` : ""}`;
  const nextServiceMileage =
    Math.ceil((mileage + 1) / 10000) * 10000 + (driveMode === "heavy" ? 0 : 0);
  const primaryServiceId = chosenTasks[0]?.serviceId ?? services[0]?.id ?? 1;

  async function lookupPassport(plateQuery: string) {
    const clean = plateQuery.trim().toUpperCase();
    if (!clean) return;
    setPassportBusy(true);
    setPassportError("");
    try {
      const res = await api.getCarPassport(clean);
      setPassport(res);
    } catch (err) {
      setPassport(null);
      setPassportError(
        err instanceof Error ? err.message : "Бұл нөмір бойынша дерек табылмады."
      );
    } finally {
      setPassportBusy(false);
    }
  }

  function handlePassportSubmit(e: FormEvent) {
    e.preventDefault();
    lookupPassport(plateInput);
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* LEFT 7 COLS: MILEAGE & REPAIR CALCULATOR */}
      <div className="rounded-xl border border-slate-200/90 bg-white/95 p-5 backdrop-blur-xs sm:p-6 lg:col-span-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">
              Пробег бойынша ТО және жөндеу калькуляторы
            </h2>
          </div>
          <span className="text-xs font-medium text-emerald-700">
            Онлайн жазылуға -10% жеңілдік
          </span>
        </div>

        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Автокөлік класы
              </label>
              <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-slate-100 p-1">
                {(Object.keys(TIER_MULTIPLIER) as VehicleTier[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTier(key)}
                    className={`rounded-md px-2 py-1.5 text-xs font-semibold transition ${
                      tier === key
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {TIER_MULTIPLIER[key].label.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Пайдалану жағдайы
              </label>
              <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => applyMileageRecommendation(mileage, "normal")}
                  className={`rounded-md px-2 py-1.5 text-xs font-semibold transition ${
                    driveMode === "normal"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Қалыпты
                </button>
                <button
                  type="button"
                  onClick={() => applyMileageRecommendation(mileage, "heavy")}
                  className={`rounded-md px-2 py-1.5 text-xs font-semibold transition ${
                    driveMode === "heavy"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Қала / Тау / Қыс
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <label htmlFor="mileage-range" className="text-xs font-semibold text-slate-700">
                Қазіргі пробег (жүріс қашықтығы)
              </label>
              <span className="font-mono text-base font-bold text-blue-700 tabular-nums">
                {mileage.toLocaleString("ru-RU")} км
              </span>
            </div>
            <input
              id="mileage-range"
              type="range"
              min={10000}
              max={250000}
              step={5000}
              value={mileage}
              onChange={(e) => applyMileageRecommendation(Number(e.target.value), driveMode)}
              className="w-full accent-blue-600"
            />
            <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-500 tabular-nums">
              <span>10 000 км</span>
              <span>100 000 км</span>
              <span>250 000 км</span>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Пробегке сай ұсынылатын жұмыстар (таңдауға болады)
              </span>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {chosenTasks.length} таңдалды
              </span>
            </div>
            <div className="space-y-2">
              {TASKS.map((task) => {
                const active = selectedTaskIds.includes(task.id);
                const estPrice = Math.round((task.basePrice * factor) / 500) * 500;
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    className={`flex w-full items-start justify-between gap-3 rounded-lg border p-3 text-left transition ${
                      active
                        ? "border-blue-600 bg-blue-50/50"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={active}
                        readOnly
                        tabIndex={-1}
                        className="mt-0.5 h-4 w-4 accent-blue-600"
                      />
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{task.label}</div>
                        <div className="text-xs text-slate-500">
                          Регламент: әр {task.intervalKm.toLocaleString("ru-RU")} км · {task.note}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-bold text-slate-900 tabular-nums">
                      {estPrice.toLocaleString("ru-RU")} ₸
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#0b1628] p-4 text-white sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-300">
                  Портал арқылы онлайн жазылу бағасы (-10% үнем)
                </div>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="font-mono text-2xl font-bold text-white tabular-nums">
                    {onlinePrice.toLocaleString("ru-RU")} ₸
                  </span>
                  {savings > 0 && (
                    <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                      {rawPrice.toLocaleString("ru-RU")} ₸
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-300">
                  <span>Уақыт: {durationText}</span>
                  <span>·</span>
                  <span>Келесі ТО: {nextServiceMileage.toLocaleString("ru-RU")} км</span>
                  <span>·</span>
                  <span>Кепілдік: 12 ай</span>
                </div>
              </div>

              <button
                type="button"
                disabled={chosenTasks.length === 0}
                onClick={() => onBookWithService(primaryServiceId)}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition hover:bg-blue-500 disabled:opacity-50"
              >
                <CalendarCheck className="h-4 w-4" />
                Осы есеппен жазылу
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT 5 COLS: DIGITAL CAR SERVICE PASSPORT */}
      <div className="rounded-xl border border-slate-200/90 bg-white/95 p-5 backdrop-blur-xs sm:p-6 lg:col-span-5">
        <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
          <FileCheck2 className="h-4 w-4 text-blue-600" />
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Цифрлық сервис кітапшасы
            </h2>
          </div>
        </div>

        <p className="mb-3 text-xs leading-relaxed text-slate-600">
          Көліктің мемлекеттік нөмірі бойынша барлық ресми қызмет көрсету тарихын, шебер есебін
          және кепілдік мерзімін тексеріңіз. Көлік сатқанда немесе сатып алғанда өте пайдалы.
        </p>

        <form onSubmit={handlePassportSubmit} className="flex gap-2">
          <input
            type="text"
            value={plateInput}
            onChange={(e) => setPlateInput(e.target.value)}
            placeholder="Мысалы: 777 AAA 01"
            className="flex-1 rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={passportBusy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:bg-slate-800 disabled:opacity-60"
          >
            <Search className="h-3.5 w-3.5" />
            {passportBusy ? "..." : "Іздеу"}
          </button>
        </form>

        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span>Үлгі нөмірлер:</span>
          {["777 AAA 01", "540 KZA 02", "321 ZZZ 02"].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setPlateInput(sample);
                lookupPassport(sample);
              }}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-700"
            >
              {sample}
            </button>
          ))}
        </div>

        {passportError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {passportError}
          </div>
        )}

        {!passport && !passportError && (
          <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
            <ShieldCheck className="mx-auto h-7 w-7 text-blue-600" />
            <div className="mt-2 text-sm font-bold text-slate-900">
              Ашық қызмет тарихы және 12 ай кепілдік
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Жоғарыдағы нөмірлердің бірін басып немесе өз көлігіңіздің нөмірін енгізіп
              тексеріңіз.
            </p>
          </div>
        )}

        {passport && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div>
                <div className="text-sm font-bold text-slate-900">{passport.car}</div>
                <div className="font-mono text-xs text-slate-500">
                  {passport.plate} · {passport.entries.length} жазба
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Кепілдік белсенді
              </span>
            </div>

            <div className="space-y-2.5">
              {passport.entries.map((entry) => {
                const srv = services.find((s) => s.id === entry.serviceId);
                return (
                  <div
                    key={entry.id}
                    className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-slate-900">
                        {entry.id} · {entry.dateFmt}
                      </span>
                      <StatusBadge status={entry.status} />
                    </div>
                    <div className="font-semibold text-slate-800">{srv?.name ?? "Қызмет"}</div>
                    <div className="text-slate-600">
                      Шебер: {entry.mechanic} ·{" "}
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {entry.amount.toLocaleString("ru-RU")} ₸
                      </span>
                    </div>
                    {entry.comment && (
                      <div className="rounded bg-slate-50 p-2 text-slate-700">{entry.comment}</div>
                    )}
                    {entry.media.length > 0 && (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        {entry.media.map((m, i) => (
                          <img
                            key={`${m.src}-${i}`}
                            src={m.src}
                            alt={m.caption}
                            referrerPolicy="no-referrer"
                            className="h-16 w-full rounded border border-slate-200 object-cover"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
