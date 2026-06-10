import { StatCard } from "@/components/dashboard/stat-card";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { RecentOrders } from "@/components/dashboard/recent-orders";
import { prisma } from "@/lib/prisma";
import type { MonthlyChartData } from "@/types";

async function getDashboardData() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfYear = new Date(now.getFullYear(), 0, 1);

  const [allOrders, activeOrders, monthlyOrders, yearlyOrders, recentOrders] =
    await Promise.all([
      prisma.order.aggregate({
        where: { orderStatus: { not: "CANCELLED" } },
        _sum: { totalAmount: true, paidAmount: true },
        _count: { id: true },
      }),
      prisma.order.count({
        where: { orderStatus: { in: ["PENDING", "PROCESSING"] } },
      }),
      prisma.order.aggregate({
        where: {
          orderStatus: { not: "CANCELLED" },
          createdAt: { gte: startOfMonth },
        },
        _sum: { totalAmount: true },
        _count: { id: true },
      }),
      prisma.order.findMany({
        where: {
          orderStatus: { not: "CANCELLED" },
          createdAt: { gte: startOfYear },
        },
        select: { totalAmount: true, paymentStatus: true, createdAt: true },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        select: {
          id: true,
          orderCode: true,
          customerName: true,
          totalAmount: true,
          orderStatus: true,
          paymentStatus: true,
          createdAt: true,
        },
      }),
    ]);

  const totalPaid = allOrders._sum.paidAmount ?? 0;
  const totalBilled = allOrders._sum.totalAmount ?? 0;
  const totalPiutang = totalBilled - totalPaid;

  // Build 12-month chart
  const monthlyMap: Record<string, { omset: number; piutang: number; orders: number }> = {};
  const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  months.forEach((m) => { monthlyMap[m] = { omset: 0, piutang: 0, orders: 0 }; });

  for (const order of yearlyOrders) {
    const monthIdx = new Date(order.createdAt).getMonth();
    const key = months[monthIdx];
    monthlyMap[key].omset += order.totalAmount;
    if (order.paymentStatus === "PIUTANG") monthlyMap[key].piutang += order.totalAmount;
    monthlyMap[key].orders += 1;
  }

  const chartData: MonthlyChartData[] = months.map((m) => ({ month: m, ...monthlyMap[m] }));

  return {
    stats: {
      totalRevenue: totalPaid,
      totalPiutang,
      totalOrders: allOrders._count.id,
      activeOrders,
      revenueThisMonth: monthlyOrders._sum.totalAmount ?? 0,
      ordersThisMonth: monthlyOrders._count.id,
    },
    chartData,
    recentOrders: recentOrders.map((o) => ({
      ...o,
      createdAt: o.createdAt.toISOString(),
    })),
  };
}

export default async function AdminDashboardPage() {
  const { stats, chartData, recentOrders } = await getDashboardData();

  const iconClass = "w-6 h-6 text-white";

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">
          Ringkasan performa LaundryHub hari ini
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Omset (Terbayar)"
          value={stats.totalRevenue}
          isCurrency
          icon={
            <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          iconBg="bg-blue-500"
        />
        <StatCard
          title="Total Piutang"
          value={stats.totalPiutang}
          isCurrency
          icon={
            <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          }
          iconBg="bg-amber-500"
        />
        <StatCard
          title="Order Aktif"
          value={stats.activeOrders}
          icon={
            <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          }
          iconBg="bg-purple-500"
        />
        <StatCard
          title="Order Bulan Ini"
          value={stats.ordersThisMonth}
          icon={
            <svg className={iconClass} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          }
          iconBg="bg-green-500"
        />
      </div>

      {/* Chart */}
      <RevenueChart data={chartData} />

      {/* Recent Orders */}
      <RecentOrders orders={recentOrders} />
    </div>
  );
}
