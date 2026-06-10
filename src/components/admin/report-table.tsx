"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { formatRupiah } from "@/lib/utils";

interface OrderItem {
  serviceName: string;
  serviceType: string;
  snapshotPrice: number;
  quantity: number;
  subtotal: number;
}

interface ReportOrder {
  id: number;
  orderCode: string;
  customerName: string;
  customerPhone: string | null;
  orderStatus: string;
  paymentStatus: string;
  totalAmount: number;
  paidAmount: number;
  createdAt: string;
  pickupAt: string | null;
  items: OrderItem[];
}

interface ReportTableProps {
  orders: ReportOrder[];
}

const orderStatusMap: Record<string, { label: string; variant: "default" | "info" | "success" | "warning" | "danger" }> = {
  PENDING:    { label: "Menunggu",  variant: "warning" },
  PROCESSING: { label: "Proses",    variant: "info" },
  DONE:       { label: "Selesai",   variant: "success" },
  CANCELLED:  { label: "Batal",     variant: "danger" },
};

const paymentVariant = (s: string): "success" | "danger" => s === "LUNAS" ? "success" : "danger";

export function ReportTable({ orders }: ReportTableProps) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState("");
  const [payFilter, setPayFilter] = useState<"ALL" | "LUNAS" | "PIUTANG">("ALL");

  const toggle = (id: number) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const filtered = orders.filter((o) => {
    const matchSearch =
      o.orderCode.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName.toLowerCase().includes(search.toLowerCase());
    const matchPay = payFilter === "ALL" || o.paymentStatus === payFilter;
    return matchSearch && matchPay;
  });

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      {/* Toolbar */}
      <div className="px-4 py-3 border-b border-gray-100 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            placeholder="Cari kode / nama..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex bg-gray-100 rounded-lg p-0.5 gap-0.5">
          {(["ALL", "LUNAS", "PIUTANG"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setPayFilter(f)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                payFilter === f ? "bg-white shadow-sm text-gray-900" : "text-gray-500"
              }`}
            >
              {f === "ALL" ? "Semua" : f}
            </button>
          ))}
        </div>

        <span className="text-xs text-gray-400 ml-auto">{filtered.length} transaksi</span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="w-8 px-3 py-3" />
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Kode</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Pelanggan</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Tanggal</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Total</th>
              <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Order</th>
              <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Bayar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-gray-400 text-sm">
                  Tidak ada transaksi dalam periode ini
                </td>
              </tr>
            ) : (
              filtered.map((order) => {
                const isOpen = expanded.has(order.id);
                const statusInfo = orderStatusMap[order.orderStatus] ?? { label: order.orderStatus, variant: "default" as const };
                return (
                  <>
                    <tr
                      key={order.id}
                      onClick={() => toggle(order.id)}
                      className="hover:bg-gray-50 cursor-pointer transition-colors"
                    >
                      <td className="px-3 py-3 text-gray-400">
                        <svg className={`w-4 h-4 transition-transform ${isOpen ? "rotate-90" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-blue-600 font-medium">{order.orderCode}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{order.customerName}</div>
                        {order.customerPhone && <div className="text-xs text-gray-400">{order.customerPhone}</div>}
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {new Date(order.createdAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-900">{formatRupiah(order.totalAmount)}</td>
                      <td className="px-4 py-3 text-center"><Badge variant={statusInfo.variant}>{statusInfo.label}</Badge></td>
                      <td className="px-4 py-3 text-center"><Badge variant={paymentVariant(order.paymentStatus)}>{order.paymentStatus}</Badge></td>
                    </tr>

                    {/* Expanded detail */}
                    {isOpen && (
                      <tr key={`${order.id}-detail`} className="bg-blue-50/40">
                        <td colSpan={7} className="px-8 py-3">
                          <div className="text-xs text-gray-500 mb-2 font-semibold uppercase tracking-wide">Detail Layanan</div>
                          <div className="space-y-1">
                            {order.items.map((item, i) => (
                              <div key={i} className="flex justify-between text-xs text-gray-700 py-1 border-b border-blue-100 last:border-0">
                                <span>{item.serviceName}</span>
                                <span className="text-gray-500">
                                  {item.quantity} {item.serviceType === "KILOAN" ? "kg" : "pcs"} × {formatRupiah(item.snapshotPrice)}
                                </span>
                                <span className="font-medium">{formatRupiah(item.subtotal)}</span>
                              </div>
                            ))}
                          </div>
                          {order.paymentStatus === "PIUTANG" && (
                            <p className="text-xs text-red-500 mt-2 font-medium">
                              Sisa tagihan: {formatRupiah(order.totalAmount - order.paidAmount)}
                            </p>
                          )}
                        </td>
                      </tr>
                    )}
                  </>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
