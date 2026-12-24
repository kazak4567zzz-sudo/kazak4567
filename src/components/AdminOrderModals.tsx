import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Upload, X } from "lucide-react";
import { api } from "../api";
import type { MediaItem, OrderRecord, OrderStatus, ServiceItem } from "../shared/types";

interface NewOrderModalProps {
  isOpen: boolean;
  token: string;
  services: ServiceItem[];
  boxes: string[];
  slots: string[];
  mechanics: string[];
  todayIso: string;
  onClose: () => void;
  onCreated: (order: OrderRecord) => void;
  onNotify: (msg: string) => void;
}

export function NewOrderModal({
  isOpen,
  token,
  services,
  boxes,
  slots,
  mechanics,
  todayIso,
  onClose,
  onCreated,
  onNotify,
}: NewOrderModalProps) {
  const [client, setClient] = useState("");
  const [phone, setPhone] = useState("");
  const [car, setCar] = useState("");
  const [plate, setPlate] = useState("");
  const [serviceId, setServiceId] = useState<number>(services[0]?.id ?? 1);
  const [mechanic, setMechanic] = useState(mechanics[0] ?? "Тағайындалмаған");
  const [dateIso, setDateIso] = useState(todayIso);
  const [box, setBox] = useState(boxes[0] ?? "Бокс 1");
  const [time, setTime] = useState(slots[0] ?? "09:00");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setServiceId(services[0]?.id ?? 1);
      setMechanic(mechanics[0] ?? "Тағайындалмаған");
      setDateIso(todayIso);
      setBox(boxes[0] ?? "Бокс 1");
      setTime(slots[0] ?? "09:00");
    }
  }, [isOpen, services, mechanics, boxes, slots, todayIso]);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await api.createAdminOrder(token, {
        client: client.trim(),
        phone: phone.trim(),
        car: car.trim(),
        plate: plate.trim().toUpperCase(),
        serviceId,
        dateIso,
        box,
        time,
        mechanic,
      });
      setClient("");
      setPhone("");
      setCar("");
      setPlate("");
      onCreated(res.order);
      onClose();
      onNotify(`Тапсырыс ${res.order.id} қосылды.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Тапсырыс қосылмады.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-lg font-bold text-slate-900">Жаңа тапсырыс қосу</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Клиент аты-жөні *
              </label>
              <input
                type="text"
                required
                value={client}
                onChange={(e) => setClient(e.target.value)}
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
                placeholder="+7 777 ..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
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
                placeholder="Kia K5"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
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
                placeholder="123 ABC 01"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm uppercase focus:border-blue-600 focus:outline-none"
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
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.price.toLocaleString("ru-RU")} ₸)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Шебер
              </label>
              <select
                value={mechanic}
                onChange={(e) => setMechanic(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                {mechanics.map((m) => (
                  <option key={m} value={m}>
                    {m}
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
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Бокс / Уақыт
              </label>
              <div className="flex gap-2">
                <select
                  value={box}
                  onChange={(e) => setBox(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  {boxes.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <select
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
                >
                  {slots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {busy ? "Сақталуда..." : "Тапсырысты сақтау"}
          </button>
        </form>
      </div>
    </div>
  );
}

interface OrderDetailModalProps {
  order: OrderRecord | null;
  token: string;
  mechanics: string[];
  onClose: () => void;
  onSaved: () => void;
  onNotify: (msg: string) => void;
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Қабылданды",
  diagnostics: "Диагностикада",
  in_progress: "Жөндеуде",
  completed: "Аяқталды",
};

export function OrderDetailModal({
  order,
  token,
  mechanics,
  onClose,
  onSaved,
  onNotify,
}: OrderDetailModalProps) {
  const [status, setStatus] = useState<OrderStatus>("pending");
  const [mechanic, setMechanic] = useState("");
  const [comment, setComment] = useState("");
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (order) {
      setStatus(order.status);
      setMechanic(order.mechanic);
      setComment(order.comment || "");
      setMedia(order.media || []);
    }
  }, [order]);

  if (!order) return null;

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onNotify("Тек сурет файлдарын (JPG, PNG, WebP) жүктеуге болады.");
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement("canvas");
            const scale = Math.min(1, 800 / img.width);
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              reject(new Error("Canvas error"));
              return;
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/jpeg", 0.8));
          };
          img.onerror = () => reject(new Error("Суретті оқу мүмкін болмады."));
          img.src = String(reader.result);
        };
        reader.onerror = () => reject(new Error("Файлды оқу қатесі."));
        reader.readAsDataURL(file);
      });

      const res = await api.uploadMedia(token, dataUrl, file.name.slice(0, 60));
      setMedia((prev) => [...prev, res.media]);
      onNotify("Фото серверге жүктелді.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Жүктеу сәтсіз аяқталды.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function addDemoPhoto(kind: "brake" | "oil") {
    const item: MediaItem =
      kind === "brake"
        ? { type: "image", src: "/api/demo-media/brake.svg", caption: "Тежегіш колодкасы" }
        : { type: "image", src: "/api/demo-media/oil.svg", caption: "Май сүзгісі" };
    setMedia((prev) => [...prev, item]);
  }

  async function handleSave() {
    if (!order) return;
    setSaving(true);
    try {
      await api.updateOrder(token, order.id, {
        status,
        mechanic,
        comment,
        media,
      });
      onSaved();
      onClose();
      onNotify(`${order.id} мәліметі сақталды.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Сақтау сәтсіз аяқталды.");
    } finally {
      setSaving(false);
    }
  }

  async function handleTelegramNotify() {
    if (!order) return;
    try {
      await api.notifyOrder(token, order.id, "Telegram Bot");
      onSaved();
      onNotify("Telegram хабарламасы журналға жіберілді.");
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Хабарлама жіберілмеді.");
    }
  }

  const cleanPhone = order.phone.replace(/\D/g, "");
  const waText = `Сәлеметсіз бе, ${order.client}. ${order.car} көлігіңіз бойынша ${order.id} тапсырысының күйі: ${STATUS_LABELS[status]}.`;
  const waUrl = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(waText)}` : "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-lg font-bold text-slate-900">
            Тапсырыс {order.id} — {order.car}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
          <div>
            <strong>Клиент:</strong> {order.client} ({order.phone})
          </div>
          <div>
            <strong>Көлік / Мем. нөмір:</strong> {order.car} (
            <span className="font-mono font-semibold">{order.plate}</span>)
          </div>
          <div>
            <strong>Уақыт / Бокс:</strong>{" "}
            <span className="font-mono">
              {order.dateFmt} · {order.time}
            </span>{" "}
            ({order.box}) · <strong>Сомасы:</strong>{" "}
            <span className="font-mono font-bold tabular-nums">
              {order.amount.toLocaleString("ru-RU")} ₸
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 mb-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Мәртебесі</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OrderStatus)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="pending">Қабылданды</option>
              <option value="diagnostics">Диагностикада</option>
              <option value="in_progress">Жөндеуде</option>
              <option value="completed">Аяқталды</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Жауапты шебер
            </label>
            <select
              value={mechanic}
              onChange={(e) => setMechanic(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              {mechanics.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2.5">
          <label className="block text-xs font-semibold text-slate-700">
            Шебердің фото есебі және қорытындысы
          </label>
          <textarea
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Ақау сипаттамасы..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Жүктелуде..." : "Фото жүктеу"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>
            <button
              type="button"
              onClick={() => addDemoPhoto("brake")}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400"
            >
              + Тежегіш фотосы
            </button>
            <button
              type="button"
              onClick={() => addDemoPhoto("oil")}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400"
            >
              + Май сүзгісі фотосы
            </button>
          </div>

          {media.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 pt-1">
              {media.map((m, idx) => (
                <div
                  key={`${m.src}-${idx}`}
                  className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900"
                >
                  <img
                    src={m.src}
                    alt={m.caption}
                    referrerPolicy="no-referrer"
                    className="h-24 w-full object-cover"
                  />
                  <div className="flex items-center justify-between gap-1 px-2 py-1 text-[11px] text-slate-100">
                    <span className="truncate">{m.caption}</span>
                    <button
                      type="button"
                      onClick={() => setMedia((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-red-400 hover:text-red-300"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap gap-2">
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
              >
                WhatsApp жіберу
              </a>
            )}
            <button
              type="button"
              onClick={handleTelegramNotify}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Telegram Bot
            </button>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
          >
            {saving ? "Сақталуда..." : "Өзгерістерді сақтау"}
          </button>
        </div>
      </div>
    </div>
  );
}
