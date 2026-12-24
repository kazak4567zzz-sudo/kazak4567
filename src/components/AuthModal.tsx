import { useState, type FormEvent } from "react";
import { ShieldCheck, UserPlus, LogIn, X } from "lucide-react";
import { api, ApiError } from "../api";
import type { PublicUser } from "../shared/types";

export type AuthModalMode = "login" | "register" | "admin-setup";

interface AuthModalProps {
  isOpen: boolean;
  mode: AuthModalMode;
  adminClaimed: boolean;
  envManaged: boolean;
  onModeChange: (mode: AuthModalMode) => void;
  onClose: () => void;
  onSuccess: (token: string, user: PublicUser, message: string) => void;
}

export function AuthModal({
  isOpen,
  mode,
  adminClaimed,
  envManaged,
  onModeChange,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [loginId, setLoginId] = useState("");
  const [loginPass, setLoginPass] = useState("");

  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regCar, setRegCar] = useState("");
  const [regPlate, setRegPlate] = useState("");
  const [regPass, setRegPass] = useState("");
  const [regPass2, setRegPass2] = useState("");

  const [adminPass, setAdminPass] = useState("");
  const [adminPass2, setAdminPass2] = useState("");

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const showAdminSetupTab = !adminClaimed && !envManaged;

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await api.login(loginId.trim(), loginPass);
      setLoginPass("");
      onSuccess(res.token, res.user, `Қош келдіңіз, ${res.user.name}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.needsAdminSetup && showAdminSetupTab) {
          onModeChange("admin-setup");
        }
      } else {
        setError("Кіру кезінде қате шықты.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (regPass !== regPass2) {
      setError("Құпиясөздер сәйкес келмейді.");
      return;
    }
    setBusy(true);
    try {
      const res = await api.register({
        name: regName.trim(),
        phone: regPhone.trim(),
        email: regEmail.trim(),
        car: regCar.trim(),
        plate: regPlate.trim().toUpperCase(),
        password: regPass,
      });
      setRegPass("");
      setRegPass2("");
      onSuccess(res.token, res.user, "Тіркелу сәтті аяқталды!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Тіркелу сәтсіз аяқталды.");
    } finally {
      setBusy(false);
    }
  }

  async function handleClaimAdmin(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (adminPass.length < 6) {
      setError("Құпиясөз кемінде 6 таңбадан тұруы тиіс.");
      return;
    }
    if (adminPass !== adminPass2) {
      setError("Құпиясөздер сәйкес келмейді.");
      return;
    }
    setBusy(true);
    try {
      const res = await api.claimAdmin(adminPass);
      setAdminPass("");
      setAdminPass2("");
      onSuccess(
        res.token,
        res.user,
        "Әкімші құпиясөзі орнатылды және жүйеге кірдіңіз."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Қате орын алды.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-lg font-bold text-slate-900">
            {mode === "login" && "Жүйеге кіру"}
            {mode === "register" && "Жаңа клиентті тіркеу"}
            {mode === "admin-setup" && "Әкімші құпиясөзін орнату"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Жабу"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-5 flex gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setError("");
              onModeChange("login");
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold whitespace-nowrap transition ${
              mode === "login"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            Кіру
          </button>
          <button
            type="button"
            onClick={() => {
              setError("");
              onModeChange("register");
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold whitespace-nowrap transition ${
              mode === "register"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Тіркелу
          </button>
          {showAdminSetupTab && (
            <button
              type="button"
              onClick={() => {
                setError("");
                onModeChange("admin-setup");
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold whitespace-nowrap transition ${
                mode === "admin-setup"
                  ? "bg-white text-blue-700 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Әкімші
            </button>
          )}
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {mode === "login" && (
          <form onSubmit={handleLogin} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Email немесе телефон *
              </label>
              <input
                type="text"
                required
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="email@example.kz немесе +7 777 ..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Құпиясөз *
              </label>
              <input
                type="password"
                required
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {busy ? "Тексерілуде..." : "Кіру"}
            </button>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 space-y-1.5">
              <div>
                Клиент болсаңыз, <strong>Тіркелу</strong> бөлімінде жеке аккаунт ашыңыз.
              </div>
              {showAdminSetupTab ? (
                <div>
                  Әкімші панеліне алғаш рет кіру үшін{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      onModeChange("admin-setup");
                    }}
                    className="font-semibold text-blue-600 underline"
                  >
                    Әкімші құпиясөзін орнатыңыз
                  </button>
                  .
                </div>
              ) : (
                <div>
                  Әкімші кіруі: <span className="font-mono text-slate-800">admin@autoservice.kz</span>
                </div>
              )}
            </div>
          </form>
        )}

        {mode === "register" && (
          <form onSubmit={handleRegister} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Аты-жөніңіз *
              </label>
              <input
                type="text"
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Мысалы: Данияр Нұрғалиев"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Телефон *
                </label>
                <input
                  type="tel"
                  required
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="+7 777 123 45 67"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="name@mail.kz"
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
                  value={regCar}
                  onChange={(e) => setRegCar(e.target.value)}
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
                  value={regPlate}
                  onChange={(e) => setRegPlate(e.target.value)}
                  placeholder="777 AAA 01"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Құпиясөз (6+ таңба) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPass}
                  onChange={(e) => setRegPass(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Растау *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPass2}
                  onChange={(e) => setRegPass2(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="mt-1 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {busy ? "Тіркелуде..." : "Тіркелу"}
            </button>
          </form>
        )}

        {mode === "admin-setup" && showAdminSetupTab && (
          <form onSubmit={handleClaimAdmin} className="space-y-3.5">
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
              Серверде әкімші құпиясөзі әлі орнатылмаған. Басқару панеліне кіру үшін
              құпиясөз орнатыңыз (логин:{" "}
              <span className="font-mono font-semibold">admin@autoservice.kz</span>).
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Жаңа әкімші құпиясөзі (6+ таңба) *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={adminPass}
                onChange={(e) => setAdminPass(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Құпиясөзді растау *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={adminPass2}
                onChange={(e) => setAdminPass2(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {busy ? "Сақталуда..." : "Құпиясөзді орнату және кіру"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
