"use client";

import { formatRupiah } from "@/lib/utils";
import type { CartItem } from "./types";

interface CartProps {
  items: CartItem[];
  onUpdateQty: (serviceId: number, qty: number) => void;
  onRemove: (serviceId: number) => void;
}

export function Cart({ items, onUpdateQty, onRemove }: CartProps) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-3">
          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
        </div>
        <p className="text-sm font-medium text-gray-600">Keranjang kosong</p>
        <p className="text-xs text-gray-400 mt-1">
          Pilih layanan dari daftar
          <span className="lg:hidden"> tab Layanan</span>
          <span className="hidden lg:inline"> di sebelah kiri</span>
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={item.serviceId} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 border border-gray-100">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{item.serviceName}</p>
            <p className="text-xs text-gray-500">{formatRupiah(item.snapshotPrice)}/{item.unit}</p>
          </div>

          {/* Qty control */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => item.quantity <= 0.5
                ? onRemove(item.serviceId)
                : onUpdateQty(item.serviceId, +(item.quantity - (item.serviceType === "KILOAN" ? 0.5 : 1)).toFixed(1))
              }
              className="w-7 h-7 rounded-md bg-white border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-red-50 hover:border-red-300 hover:text-red-600 transition-colors"
            >
              −
            </button>
            <input
              type="number"
              min={0.5}
              step={item.serviceType === "KILOAN" ? 0.5 : 1}
              value={item.quantity}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (v > 0) onUpdateQty(item.serviceId, v);
              }}
              className="w-14 text-center text-sm border border-gray-300 rounded-md py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={() => onUpdateQty(item.serviceId, +(item.quantity + (item.serviceType === "KILOAN" ? 0.5 : 1)).toFixed(1))}
              className="w-7 h-7 rounded-md bg-white border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 transition-colors"
            >
              +
            </button>
          </div>

          <div className="text-sm font-semibold text-gray-900 w-20 text-right">
            {formatRupiah(item.subtotal)}
          </div>

          <button
            onClick={() => onRemove(item.serviceId)}
            className="text-gray-300 hover:text-red-500 transition-colors ml-1"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}
