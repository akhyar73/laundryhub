"use client";

import { useCallback, useEffect, useState } from "react";
import { OrderCard, type OrderData } from "@/components/orders/order-card";

type StatusFilter = "ALL" | "PENDING" | "PROCESSING" | "DONE" | "CANCELLED";
type PayFilter = "ALL" | "LUNAS" | "PIUTANG";

const STATUS_TABS: { key: StatusFilter; label: string }[] = [
  { key: "ALL",        label: "Semua" },
  { key: "PENDING",    label: "Antri" },
  { key: "PROCESSING", label: "Proses" },
  { key: "DONE",       label: "Selesai" },
  { key: "CANCELLED",  label: "Batal" },
];

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [payFilter, setPayFilter] = useState<PayFilter>("ALL");
  const [search, setSearch] = useState("");

  const fetchOrders = useCallback(async (p = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(p) });
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      const res = await fetch(`/api/orders?${params}`);
      const data = await res.json();
      setOrders(data.orders.map((o: any) => ({
        ...o,
        items: o.items ?? [],
      })));
      setTotal(data.total);
      setPage(p);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { fetchOrders(1); }, [fetchOrders]);

  const updateOrder = (id: number, patch: Partial<OrderData>) => {
    setOrders((prev) => prev.map((o) => o.id === id ? { ...o, ...patch } : o));
  };

  // Client-side search + pay filter
  const filtered = orders.filter((o) => {
    const matchSearch =
      o.orderCode.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName.toLowerCase().includes(search.toLowerCase()) ||
      (o.customerPhone ?? "").includes(search);
    const matchPay = payFilter === "ALL" || o.paymentStatus === payFilter;
    return matchSearch && matchPay;
  });

  // Count per status tab (from loaded orders)
  const counts = STATUS_TABS.reduce((acc, tab) => {
    acc[tab.key] = tab.key === "ALL"
      ? orders.length
      : orders.filter((o) => o.orderStatus === tab.key).length;
    return acc;
  }, {} as Record<StatusFilter, number>);

  const piutangCount = orders.filter((o) => o.paymentStatus === "PIUTANG" && o.orderStatus !== "CANCELLED").length;

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manajemen Order</h1>
          <p className="text-sm text-gray-500 mt-1">Update status & catat pembayaran piutang</p>
        </div>
        {piutangCount > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 bg-red-50 border border-red-200 rounded-xl">
            <span className="text-sm font-semibold text-red-600">{piutangCount}</span>
            <span className="text-sm text-red-500">order belum dibayar</span>
          </div>
        )}
      </div>

      {/* Status tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusFilter(tab.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors border ${
              statusFilter === tab.key
                ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
            }`}
          >
            {tab.label}
            {counts[tab.key] > 0 && (
              <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-xs ${
                statusFilter === tab.key ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-500"
              }`}>
                {counts[tab.key]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Search + Pay filter */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48 max-w-sm">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            placeholder="Cari nama / kode / no. HP..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex bg-gray-100 rounded-xl p-1 gap-0.5">
          {(["ALL", "LUNAS", "PIUTANG"] as PayFilter[]).map((f) => (
            <button
              key={f}
              onClick={() => setPayFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                payFilter === f ? "bg-white shadow-sm text-gray-900" : "text-gray-500"
              }`}
            >
              {f === "ALL" ? "Semua Bayar" : f}
            </button>
          ))}
        </div>

        <button
          onClick={() => fetchOrders(1)}
          className="p-2 rounded-xl border border-gray-200 bg-white text-gray-500 hover:bg-gray-50 hover:text-blue-600 transition-colors"
          title="Refresh"
        >
          <svg className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      {/* Order list */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-gray-400">
          <svg className="animate-spin w-6 h-6 mr-2" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
          </svg>
          Memuat order...
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <svg className="w-12 h-12 mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p className="font-medium text-gray-500">Tidak ada order ditemukan</p>
          <p className="text-sm mt-1">Coba ubah filter atau buat transaksi baru di POS</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filtered.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onUpdate={(patch) => updateOrder(order.id, patch)}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {total > 20 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            disabled={page === 1 || loading}
            onClick={() => fetchOrders(page - 1)}
            className="flex items-center gap-1.5 px-4 py-2 text-sm border border-gray-200 rounded-xl disabled:opacity-40 hover:bg-gray-50 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Sebelumnya
          </button>
          <span className="text-sm text-gray-500">
            Halaman {page} · {total} order
          </span>
          <button
            disabled={page * 20 >= total || loading}
            onClick={() => fetchOrders(page + 1)}
            className="flex items-center gap-1.5 px-4 py-2 text-sm border border-gray-200 rounded-xl disabled:opacity-40 hover:bg-gray-50 transition-colors"
          >
            Berikutnya
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
