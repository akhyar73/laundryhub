"use client";

import { formatRupiah } from "@/lib/utils";
import type { CartItem, ServiceOption } from "./types";

interface ServiceSelectorProps {
  services: ServiceOption[];
  onAdd: (item: CartItem) => void;
}

const typeLabel: Record<string, string> = {
  KILOAN: "Kiloan",
  SATUAN: "Satuan",
  EXPRESS: "Express",
};

const typeBadge: Record<string, string> = {
  KILOAN: "bg-blue-100 text-blue-700",
  SATUAN: "bg-purple-100 text-purple-700",
  EXPRESS: "bg-orange-100 text-orange-700",
};

export function ServiceSelector({ services, onAdd }: ServiceSelectorProps) {
  const grouped = services.reduce<Record<string, ServiceOption[]>>((acc, svc) => {
    if (!acc[svc.type]) acc[svc.type] = [];
    acc[svc.type].push(svc);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      {Object.entries(grouped).map(([type, svcs]) => (
        <div key={type}>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            {typeLabel[type] ?? type}
          </p>
          <div className="grid grid-cols-1 gap-2">
            {svcs.map((svc) => (
              <button
                key={svc.id}
                onClick={() => onAdd({
                  serviceId: svc.id,
                  serviceName: svc.name,
                  serviceType: svc.type,
                  snapshotPrice: svc.price,
                  unit: svc.unit,
                  quantity: 1,
                  subtotal: svc.price,
                })}
                className="flex items-center justify-between w-full px-4 py-3 rounded-lg border border-gray-200 bg-white hover:border-blue-400 hover:bg-blue-50 transition-colors text-left group"
              >
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${typeBadge[svc.type]}`}>
                    {typeLabel[svc.type]}
                  </span>
                  <span className="text-sm font-medium text-gray-800">{svc.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-gray-700">
                    {formatRupiah(svc.price)}<span className="text-gray-400 font-normal">/{svc.unit}</span>
                  </span>
                  <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-lg leading-none group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    +
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
