import { useState } from "react";
import { Award, CalendarCheck, Star, Trophy, Wrench } from "lucide-react";
import { api } from "../api";
import type { SpecialistRecord } from "../shared/types";
import { SpecialistVisual } from "./ClientVisuals";

interface SpecialistsDirectoryProps {
  specialists: SpecialistRecord[];
  onSpecialistsUpdated: (list: SpecialistRecord[]) => void;
  onBookWithSpecialist: (spec: SpecialistRecord) => void;
  onNotify: (msg: string) => void;
}

type SortKey = "rating" | "experience" | "jobs";

export function SpecialistsDirectory({
  specialists,
  onSpecialistsUpdated,
  onBookWithSpecialist,
  onNotify,
}: SpecialistsDirectoryProps) {
  const [filterSpecialty, setFilterSpecialty] = useState("all");
  const [sortBy, setSortBy] = useState<SortKey>("rating");
  const [ratingTargetId, setRatingTargetId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const rankedByRating = [...specialists].sort(
    (a, b) =>
      b.rating - a.rating ||
      b.ratingCount - a.ratingCount ||
      b.completedJobs - a.completedJobs
  );

  const rankMap = new Map<string, number>();
  rankedByRating.forEach((s, idx) => rankMap.set(s.id, idx + 1));

  const totalVotes = specialists.reduce((sum, s) => sum + s.ratingCount, 0);
  const overallRating =
    totalVotes > 0
      ? (
          specialists.reduce((sum, s) => sum + s.rating * s.ratingCount, 0) /
          totalVotes
        ).toFixed(2)
      : "5.00";
  const topSpecialist = rankedByRating[0];

  const sorted = [...specialists].sort((a, b) => {
    if (sortBy === "experience") return b.experienceYears - a.experienceYears || b.rating - a.rating;
    if (sortBy === "jobs") return b.completedJobs - a.completedJobs || b.rating - a.rating;
    return b.rating - a.rating || b.ratingCount - a.ratingCount || b.completedJobs - a.completedJobs;
  });

  const filtered =
    filterSpecialty === "all"
      ? sorted
      : sorted.filter((s) => s.id === filterSpecialty);

  async function handleRate(spec: SpecialistRecord, stars: number) {
    setBusyId(spec.id);
    try {
      const res = await api.rateSpecialist(spec.id, stars);
      onSpecialistsUpdated(res.specialists);
      setRatingTargetId(null);
      onNotify(`${spec.name} маманына ${stars} жұлдыз баға қойылды.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Баға сақталмады.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Rating Summary & Leaderboard */}
      {specialists.length > 0 && (
        <div className="rounded-xl border border-slate-200/90 bg-white/95 p-6 backdrop-blur-xs sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-amber-500" />
                <h2 className="text-lg font-bold text-slate-900">
                  Шеберлер рейтингі және көшбасшылар кестесі
                </h2>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                Клиенттер қойған нақты жұлдызды бағалар негізінде автоматты түрде жаңартылады
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5 text-right">
              <div>
                <div className="text-xs text-slate-500">Жалпы сервис бағасы</div>
                <div className="mt-0.5 flex items-center justify-end gap-1.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                  <span>{overallRating}</span>
                  <span className="text-xs font-normal text-slate-500">/ 5.0</span>
                </div>
              </div>
              <div className="h-8 w-px bg-slate-200" />
              <div>
                <div className="text-xs text-slate-500">Жалпы дауыс</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {totalVotes}
                </div>
              </div>
              {topSpecialist && (
                <>
                  <div className="hidden h-8 w-px bg-slate-200 sm:block" />
                  <div className="hidden sm:block">
                    <div className="text-xs text-slate-500">№1 көшбасшы</div>
                    <div className="mt-0.5 text-sm font-bold text-blue-700">
                      {topSpecialist.shortName} ({topSpecialist.rating.toFixed(1)})
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <th className="px-3.5 py-2.5">Орын</th>
                  <th className="px-3.5 py-2.5">Маман</th>
                  <th className="px-3.5 py-2.5">Мамандануы</th>
                  <th className="px-3.5 py-2.5">Рейтинг</th>
                  <th className="px-3.5 py-2.5 text-right">Баға саны</th>
                  <th className="px-3.5 py-2.5 text-right">Тәжірибе</th>
                  <th className="px-3.5 py-2.5 text-right">Жөнделген көлік</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rankedByRating.map((spec, idx) => (
                  <tr key={spec.id} className="hover:bg-slate-50/70">
                    <td className="px-3.5 py-3 font-mono text-sm font-bold text-slate-900 tabular-nums">
                      #{idx + 1}
                    </td>
                    <td className="px-3.5 py-3 font-semibold text-slate-900">{spec.name}</td>
                    <td className="px-3.5 py-3 text-slate-600">{spec.specialty}</td>
                    <td className="px-3.5 py-3">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-600 tabular-nums">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                          {spec.rating.toFixed(1)}
                        </span>
                        <div className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-slate-100 sm:block">
                          <div
                            className="h-full rounded-full bg-amber-400"
                            style={{ width: `${Math.round((spec.rating / 5) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono text-slate-600 tabular-nums">
                      {spec.ratingCount}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono text-slate-700 tabular-nums">
                      {spec.experienceYears} жыл
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {spec.completedJobs.toLocaleString("ru-RU")}+
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Specialist Cards Grid */}
      <div className="rounded-xl border border-slate-200/90 bg-white/95 p-6 backdrop-blur-xs sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Сертифицирленген автосервис мамандары
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Әр шебердің еңбек өтілі, мамандануы және клиенттер қойған нақты рейтингі
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: "rating", label: "Рейтинг" },
                { id: "experience", label: "Тәжірибе" },
                { id: "jobs", label: "Көлік саны" },
              ] as { id: SortKey; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                  sortBy === opt.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilterSpecialty("all")}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition ${
              filterSpecialty === "all"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Барлық мамандар
          </button>
          {specialists.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setFilterSpecialty(s.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition ${
                filterSpecialty === s.id
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {s.specialty}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
            Мамандар тізімі жүктелуде...
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {filtered.map((spec) => {
              const isRatingOpen = ratingTargetId === spec.id;
              const rank = rankMap.get(spec.id) ?? 1;
              return (
                <article
                  key={spec.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-blue-400"
                >
                  <SpecialistVisual
                    src={spec.photoSrc}
                    name={spec.name}
                    specialty={spec.specialty}
                  />

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xs font-semibold text-blue-700">
                            <span className="font-mono text-slate-500">#{rank}</span> ·{" "}
                            {spec.specialty}
                          </div>
                          <h3 className="mt-0.5 text-lg font-bold text-slate-900">{spec.name}</h3>
                        </div>
                        <div className="flex items-center gap-1 font-mono text-sm font-bold text-amber-600 tabular-nums shrink-0">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                          <span>{spec.rating.toFixed(1)}</span>
                          <span className="text-xs font-normal text-slate-500">
                            ({spec.ratingCount})
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                        <div>
                          <div className="text-slate-500">Тәжірибесі</div>
                          <div className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums">
                            {spec.experienceYears} жыл
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Жөнделген көлік</div>
                          <div className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums">
                            {spec.completedJobs.toLocaleString("ru-RU")}+
                          </div>
                        </div>
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-slate-600">{spec.bio}</p>

                      <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                        <Wrench className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>Негізгі брендтер: {spec.brands}</span>
                      </div>
                    </div>

                    <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                      {isRatingOpen && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2">
                          <span className="text-xs font-semibold text-slate-800">
                            Баға беріңіз:
                          </span>
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                disabled={busyId === spec.id}
                                onClick={() => handleRate(spec, star)}
                                aria-label={`${star} жұлдыз`}
                                className="rounded p-1 transition hover:bg-amber-100 disabled:opacity-50"
                              >
                                <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            setRatingTargetId((prev) => (prev === spec.id ? null : spec.id))
                          }
                          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                        >
                          {isRatingOpen ? "Жабу" : "Бағалау"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onBookWithSpecialist(spec)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
                        >
                          <CalendarCheck className="h-3.5 w-3.5" />
                          Маманға жазылу
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
