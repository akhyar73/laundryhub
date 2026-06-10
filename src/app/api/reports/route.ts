import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const dateFrom = from ? new Date(from) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const dateTo = to ? new Date(to + "T23:59:59.999Z") : new Date();
  dateTo.setHours(23, 59, 59, 999);

  try {
    const orders = await prisma.order.findMany({
      where: {
        orderStatus: { not: "CANCELLED" },
        createdAt: { gte: dateFrom, lte: dateTo },
      },
      include: {
        items: {
          select: {
            serviceName: true,
            serviceType: true,
            snapshotPrice: true,
            quantity: true,
            subtotal: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Ringkasan
    const totalOmset = orders
      .filter((o) => o.paymentStatus === "LUNAS")
      .reduce((s, o) => s + o.totalAmount, 0);

    const totalPiutang = orders
      .filter((o) => o.paymentStatus === "PIUTANG")
      .reduce((s, o) => s + (o.totalAmount - o.paidAmount), 0);

    const totalKg = orders
      .flatMap((o) => o.items)
      .filter((i) => i.serviceType === "KILOAN")
      .reduce((s, i) => s + i.quantity, 0);

    // Rekap per bulan (dalam rentang)
    const monthlyMap: Record<string, { omset: number; piutang: number; orders: number }> = {};
    for (const order of orders) {
      const key = new Date(order.createdAt).toLocaleDateString("id-ID", {
        month: "short", year: "numeric",
      });
      if (!monthlyMap[key]) monthlyMap[key] = { omset: 0, piutang: 0, orders: 0 };
      monthlyMap[key].omset += order.paymentStatus === "LUNAS" ? order.totalAmount : order.paidAmount;
      if (order.paymentStatus === "PIUTANG") {
        monthlyMap[key].piutang += order.totalAmount - order.paidAmount;
      }
      monthlyMap[key].orders += 1;
    }

    const monthly = Object.entries(monthlyMap).map(([month, data]) => ({ month, ...data }));

    return NextResponse.json({
      stats: {
        totalOmset,
        totalPiutang,
        totalOrders: orders.length,
        totalLunas: orders.filter((o) => o.paymentStatus === "LUNAS").length,
        totalKg,
        dateFrom: dateFrom.toLocaleDateString("id-ID"),
        dateTo: dateTo.toLocaleDateString("id-ID"),
      },
      orders: orders.map((o) => ({
        ...o,
        createdAt: o.createdAt.toISOString(),
        updatedAt: o.updatedAt.toISOString(),
        pickupAt: o.pickupAt?.toISOString() ?? null,
      })),
      monthly,
    });
  } catch (err) {
    console.error("[reports]", err);
    return NextResponse.json({ error: "Gagal memuat laporan" }, { status: 500 });
  }
}
