import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { DashboardStats, MonthlyChartData } from "@/types";

export async function GET() {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const [
      allOrders,
      activeOrders,
      monthlyOrders,
      yearlyOrders,
    ] = await Promise.all([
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
        select: {
          totalAmount: true,
          paymentStatus: true,
          createdAt: true,
        },
      }),
    ]);

    const totalRevenue = allOrders._sum.paidAmount ?? 0;
    const totalPiutang = (allOrders._sum.totalAmount ?? 0) - totalRevenue;

    // Build monthly chart data for current year
    const monthlyMap: Record<string, { omset: number; piutang: number; orders: number }> = {};
    for (let m = 0; m < 12; m++) {
      const key = new Date(now.getFullYear(), m, 1).toLocaleDateString("id-ID", { month: "short" });
      monthlyMap[key] = { omset: 0, piutang: 0, orders: 0 };
    }

    for (const order of yearlyOrders) {
      const key = new Date(order.createdAt).toLocaleDateString("id-ID", { month: "short" });
      if (monthlyMap[key]) {
        monthlyMap[key].omset += order.totalAmount;
        if (order.paymentStatus === "PIUTANG") {
          monthlyMap[key].piutang += order.totalAmount;
        }
        monthlyMap[key].orders += 1;
      }
    }

    const chartData: MonthlyChartData[] = Object.entries(monthlyMap).map(([month, data]) => ({
      month,
      ...data,
    }));

    const stats: DashboardStats = {
      totalRevenue,
      totalPiutang,
      totalOrders: allOrders._count.id,
      activeOrders,
      revenueThisMonth: monthlyOrders._sum.totalAmount ?? 0,
      ordersThisMonth: monthlyOrders._count.id,
    };

    return NextResponse.json({ stats, chartData });
  } catch (error) {
    console.error("[dashboard/stats]", error);
    return NextResponse.json({ error: "Gagal memuat statistik" }, { status: 500 });
  }
}
