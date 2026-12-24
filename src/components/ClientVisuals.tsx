import { useState } from "react";
import { Truck, Wrench } from "lucide-react";

const SERVICE_PHOTOS: Record<number, { src: string; alt: string }> = {
  1: {
    src: "/src/assets/images/service_oil_maintenance_1796416711661.jpg",
    alt: "Мотор майын ауыстыру қызметі",
  },
  2: {
    src: "/src/assets/images/service_car_diagnostics_1796416710890.jpg",
    alt: "Автокөлікті компьютерлік диагностикалау",
  },
  3: {
    src: "/src/assets/images/service_brakes_chassis_1796416710949.jpg",
    alt: "Тежегіш жүйесі мен суппорт жөндеу",
  },
};

const PART_PHOTOS: Record<string, { src: string; alt: string }> = {
  "OIL-5W30": {
    src: "/src/assets/images/part_motor_oil_kit_1796416711287.jpg",
    alt: "Мотор майы 5W-30 синтетика",
  },
  "BRK-405": {
    src: "/src/assets/images/part_brake_pads_kit_1796416711192.jpg",
    alt: "Алдыңғы тежегіш колодкасы жинағы",
  },
};

export function ServiceVisual({ serviceId, title }: { serviceId: number; title: string }) {
  const [failed, setFailed] = useState(false);
  const photo = SERVICE_PHOTOS[serviceId];

  if (photo && !failed) {
    return (
      <div className="aspect-[4/3] w-full overflow-hidden bg-slate-900">
        <img
          src={photo.src}
          alt={photo.alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#17253d] to-[#1e293b] p-4">
      {serviceId === 4 ? (
        <svg viewBox="0 0 240 160" className="h-full w-full" aria-label={title}>
          <rect x="48" y="34" width="144" height="92" rx="10" fill="none" stroke="#334155" strokeWidth="2" />
          <rect x="68" y="50" width="32" height="58" rx="4" fill="#1e293b" stroke="#60a5fa" strokeWidth="2" />
          <rect x="104" y="44" width="32" height="58" rx="4" fill="#1e293b" stroke="#60a5fa" strokeWidth="2" />
          <rect x="140" y="54" width="32" height="58" rx="4" fill="#1e293b" stroke="#60a5fa" strokeWidth="2" />
          <line x1="60" y1="120" x2="180" y2="120" stroke="#94a3b8" strokeWidth="3" />
          <circle cx="84" cy="120" r="6" fill="#3b82f6" />
          <circle cx="120" cy="120" r="6" fill="#3b82f6" />
          <circle cx="156" cy="120" r="6" fill="#3b82f6" />
        </svg>
      ) : serviceId === 5 ? (
        <svg viewBox="0 0 240 160" className="h-full w-full" aria-label={title}>
          <rect x="44" y="38" width="152" height="84" rx="8" fill="#111c33" stroke="#334155" strokeWidth="2" />
          <polyline
            points="58,82 82,82 94,54 110,108 126,64 142,92 156,82 182,82"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="58" cy="82" r="4" fill="#38bdf8" />
          <circle cx="182" cy="82" r="4" fill="#38bdf8" />
        </svg>
      ) : (
        <div className="flex flex-col items-center gap-2 text-slate-300">
          <Wrench className="h-8 w-8 text-blue-400" />
          <span className="text-xs font-semibold text-slate-300">{title}</span>
        </div>
      )}
    </div>
  );
}

export function PartVisual({ sku, name }: { sku: string; name: string }) {
  const [failed, setFailed] = useState(false);
  const photo = PART_PHOTOS[sku];

  if (photo && !failed) {
    return (
      <div className="aspect-[4/3] w-full overflow-hidden bg-slate-900">
        <img
          src={photo.src}
          alt={photo.alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className="flex aspect-[4/3] w-full items-center justify-center bg-gradient-to-br from-[#0f172a] to-[#1e293b] p-4">
      {sku.startsWith("FLT") ? (
        <svg viewBox="0 0 240 160" className="h-full w-full" aria-label={name}>
          <rect x="82" y="34" width="76" height="92" rx="10" fill="#1e293b" stroke="#60a5fa" strokeWidth="2.5" />
          <ellipse cx="120" cy="34" rx="38" ry="9" fill="#0f172a" stroke="#60a5fa" strokeWidth="2" />
          <line x1="96" y1="52" x2="96" y2="112" stroke="#475569" strokeWidth="3" />
          <line x1="112" y1="52" x2="112" y2="112" stroke="#475569" strokeWidth="3" />
          <line x1="128" y1="52" x2="128" y2="112" stroke="#475569" strokeWidth="3" />
          <line x1="144" y1="52" x2="144" y2="112" stroke="#475569" strokeWidth="3" />
        </svg>
      ) : (
        <svg viewBox="0 0 240 160" className="h-full w-full" aria-label={name}>
          <rect x="108" y="26" width="24" height="50" rx="4" fill="#e2e8f0" />
          <rect x="102" y="76" width="36" height="18" rx="3" fill="#64748b" />
          <rect x="108" y="94" width="24" height="32" rx="2" fill="#94a3b8" />
          <path d="M120 126 L120 138 L128 134" fill="none" stroke="#38bdf8" strokeWidth="3" />
        </svg>
      )}
    </div>
  );
}

export function TowTruckHeroBanner() {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex h-48 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#0b1628] to-[#1e293b] text-white">
        <Truck className="h-12 w-12 text-amber-400" />
      </div>
    );
  }

  return (
    <div className="relative h-52 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-900 sm:h-64">
      <img
        src="/src/assets/images/tow_truck_flatbed_1796416713050.jpg"
        alt="AutoService тәулік бойы эвакуатор қызметі"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-5 text-white sm:p-6">
        <div className="text-xs font-semibold text-amber-300">24/7 Жедел көмек · Қала ішінде</div>
        <h2 className="mt-1 text-lg font-bold tracking-tight sm:text-xl">
          Бос эвакуаторды таңдап, бір батырмамен сұраныс жіберіңіз
        </h2>
        <p className="mt-1 max-w-xl text-xs text-slate-200 sm:text-sm">
          Әр эвакуатордың нақты «Бос / Бос емес» күйі мен келу уақыты тікелей көрсетіледі.
        </p>
      </div>
    </div>
  );
}

export function ReviewVisual({
  src,
  car,
  serviceName,
}: {
  src: string;
  car: string;
  serviceName: string;
}) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <div className="aspect-[4/3] w-full overflow-hidden bg-slate-900">
        <img
          src={src}
          alt={`${car} — ${serviceName}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0b1628] via-[#132544] to-[#1e293b] p-5 text-center text-slate-200">
      <Wrench className="h-8 w-8 text-blue-400" />
      <div className="text-sm font-bold text-white">{car}</div>
      <div className="text-xs text-slate-300">{serviceName}</div>
    </div>
  );
}

export function AmbientGarageBackdrop() {
  const [failed, setFailed] = useState(false);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#07101f]"
    >
      {!failed && (
        <img
          src="/src/assets/images/bg_garage_ambient_backdrop_1796418419573.jpg"
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full scale-105 object-cover blur-[7px] brightness-[0.65]"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-[#07101f]/70 via-[#0b1628]/60 to-[#07101f]/85" />
    </div>
  );
}

export function HeroWorkshopBackdrop() {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#081224] via-[#12264a] to-[#0f172a]"
      />
    );
  }

  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-[#081224]">
      <img
        src="/src/assets/images/hero_luxury_autoservice_bay_1796418419350.jpg"
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#07101f]/95 via-[#07101f]/80 to-[#07101f]/30" />
    </div>
  );
}

export function SpecialistVisual({
  src,
  name,
  specialty,
}: {
  src: string;
  name: string;
  specialty: string;
}) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <div className="aspect-[4/3] w-full overflow-hidden bg-slate-900">
        <img
          src={src}
          alt={`${name} — ${specialty}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0b1628] via-[#152847] to-[#1e293b] p-5 text-center text-white">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600/30 text-lg font-bold text-blue-200">
        {name.charAt(0).toUpperCase()}
      </div>
      <div className="text-sm font-bold">{name}</div>
      <div className="text-xs text-slate-300">{specialty}</div>
    </div>
  );
}
