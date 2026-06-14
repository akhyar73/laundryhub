"use client";

import { useCallback, useState } from "react";
import { DateRangeFilter } from "@/components/admin/date-range-filter";
import { ReportTable } from "@/components/admin/report-table";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { exportReportToExcel } from "@/lib/excel";
import { toast } from "@/lib/toast";

interface ReportStats {
  totalOmset: number;
  totalPiutang: number;
  totalOrders: number;
  totalLunas: number;
  totalKg: number;
  dateFrom: string;
  dateTo: string;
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
  items: { serviceName: string; serviceType: string; snapshotPrice: number; quantity: number; subtotal: number }[];
}

interface MonthlyData {
  month: string;
  omset: number;
  piutang: number;
  orders: number;
}

const thisMonthFrom = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
};
const today = () => new Date().toISOString().slice(0, 10);

export default function ReportsPage() {
  const [dateRange, setDateRange] = useState({ from: thisMonthFrom(), to: today() });
  const [stats, setStats] = useState<ReportStats | null>(null);
  const [orders, setOrders] = useState<ReportOrder[]>([]);
  const [monthly, setMonthly] = useState<MonthlyData[]>([]);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [fetched, setFetched] = useState(false);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports?from=${dateRange.from}&to=${dateRange.to}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setStats(data.stats);
      setOrders(data.orders);
      setMonthly(data.monthly);
      setFetched(true);
    } catch (err: any) {
      toast.error(err.message ?? "Gagal memuat laporan");
    } finally {
      setLoading(false);
    }
  }, [dateRange]);

  const handleExport = async () => {
    if (!stats) return;
    setExporting(true);
    try {
      exportReportToExcel(stats, orders, monthly, "laporan-laundryhub");
    } finally {
      setExporting(false);
    }
  };

  const iconClass = "w-6 h-6 text-white";

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Laporan & Export</h1>
          <p className="text-sm text-gray-500 mt-1">Analitik transaksi berdasarkan rentang tanggal</p>
        </div>

        {fetched && stats && (
          <Button
            variant="outline"
            onClick={handleExport}
            loading={exporting}
            className="border-green-400 text-green-700 hover:bg-green-50"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Export Excel
          </Button>
        )}
      </div>

      {/* Filter */}
      <DateRangeFilter
        value={dateRange}
        onChange={setDateRange}
        onApply={fetchReport}
        loading={loading}
      />

      {/* Empty state */}
      {!fetched && !loading && (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-16 text-center">
          <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p className="text-gray-500 font-medium">Pilih periode dan klik <strong>Tampilkan</strong></p>
          <p className="text-gray-400 text-sm mt-1">Laporan akan dimuat berdasarkan rentang tanggal yang dipilih</p>
        </div>
      )}

      {/* Results */}
      {fetched && stats && (
        <>
          {/* Periode info */}
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            Menampilkan data <strong className="text-gray-700">{stats.dateFrom}</strong>
            {" "}&mdash;{" "}
            <strong className="text-gray-700">{stats.dateTo}</strong>
          </div>

          {/* Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              title="Total Omset (Lunas)"
              value={stats.totalOmset}
              isCurrency
              iconBg="bg-blue-500"
              icon={<svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>}
            />
            <StatCard
              title="Total Piutang"
              value={stats.totalPiutang}
              isCurrency
              iconBg="bg-red-500"
              icon={<svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>}
            />
            <StatCard
              title="Total Transaksi"
              value={stats.totalOrders}
              iconBg="bg-purple-500"
              icon={<svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>}
            />
            <StatCard
              title="Total Kg (Kiloan)"
              value={`${stats.totalKg.toFixed(1)} kg`}
              iconBg="bg-green-500"
              icon={<svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
              </svg>}
            />
          </div>

          {/* Summary pills */}
          <div className="flex flex-wrap gap-3">
            <div className="px-4 py-2 rounded-lg bg-green-50 border border-green-200 text-sm">
              <span className="text-green-600 font-semibold">{stats.totalLunas}</span>
              <span className="text-green-700 ml-1">transaksi lunas</span>
            </div>
            <div className="px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-sm">
              <span className="text-red-600 font-semibold">{stats.totalOrders - stats.totalLunas}</span>
              <span className="text-red-700 ml-1">transaksi piutang</span>
            </div>
            {stats.totalOrders > 0 && (
              <div className="px-4 py-2 rounded-lg bg-blue-50 border border-blue-200 text-sm">
                <span className="text-blue-600 font-semibold">
                  {((stats.totalLunas / stats.totalOrders) * 100).toFixed(0)}%
                </span>
                <span className="text-blue-700 ml-1">tingkat pelunasan</span>
              </div>
            )}
          </div>

          {/* Chart */}
          {monthly.length > 0 && <RevenueChart data={monthly} />}

          {/* Table */}
          <ReportTable orders={orders} />
        </>
      )}
    </div>
  );
}
