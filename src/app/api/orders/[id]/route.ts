import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/get-session";
import { sendWhatsApp, buildPickupMessage } from "@/lib/fonnte";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Ctx) {
  const { error } = await requireSession();
  if (error) return error;

  const { id } = await params;
  const orderId = parseInt(id);
  if (isNaN(orderId)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, voucher: { select: { code: true } } },
  });

  if (!order) return NextResponse.json({ error: "Order tidak ditemukan" }, { status: 404 });

  return NextResponse.json({
    ...order,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    pickupAt: order.pickupAt?.toISOString() ?? null,
  });
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { error } = await requireSession();
  if (error) return error;

  const { id } = await params;
  const orderId = parseInt(id);
  if (isNaN(orderId)) return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });

  try {
    const body = await req.json();
    const { action, payAmount } = body;

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return NextResponse.json({ error: "Order tidak ditemukan" }, { status: 404 });

    // ── Status transitions ─────────────────────────────
    const STATUS_FLOW: Record<string, string> = {
      PENDING: "PROCESSING",
      PROCESSING: "DONE",
    };

    if (action === "advance") {
      const next = STATUS_FLOW[order.orderStatus];
      if (!next) {
        return NextResponse.json({ error: `Status tidak dapat dilanjutkan dari ${order.orderStatus}` }, { status: 400 });
      }
      const updated = await prisma.order.update({
        where: { id: orderId },
        data: { orderStatus: next as any },
      });

      // Auto-kirim notifikasi WA saat order selesai (fire-and-forget)
      if (next === "DONE" && updated.customerPhone) {
        sendWhatsApp(updated.customerPhone, buildPickupMessage(updated)).catch((err) =>
          console.error("[auto-wa-pickup]", err)
        );
      }

      return NextResponse.json({
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        pickupAt: updated.pickupAt?.toISOString() ?? null,
        waSent: next === "DONE" && !!updated.customerPhone,
      });
    }

    if (action === "cancel") {
      if (order.orderStatus === "DONE") {
        return NextResponse.json({ error: "Order yang sudah selesai tidak bisa dibatalkan" }, { status: 400 });
      }
      const updated = await prisma.order.update({
        where: { id: orderId },
        data: { orderStatus: "CANCELLED" },
      });
      return NextResponse.json({ ...updated, createdAt: updated.createdAt.toISOString(), updatedAt: updated.updatedAt.toISOString(), pickupAt: updated.pickupAt?.toISOString() ?? null });
    }

    // ── Payment collection (piutang → lunas/partial) ──
    if (action === "pay") {
      if (order.paymentStatus === "LUNAS") {
        return NextResponse.json({ error: "Order ini sudah lunas" }, { status: 400 });
      }
      const amount = parseFloat(payAmount);
      if (isNaN(amount) || amount <= 0) {
        return NextResponse.json({ error: "Jumlah bayar tidak valid" }, { status: 400 });
      }
      const remaining = order.totalAmount - order.paidAmount;
      if (amount > remaining) {
        return NextResponse.json({ error: `Jumlah melebihi sisa tagihan ${remaining}` }, { status: 400 });
      }

      const newPaid = order.paidAmount + amount;
      const isFullyPaid = newPaid >= order.totalAmount;

      const updated = await prisma.order.update({
        where: { id: orderId },
        data: {
          paidAmount: newPaid,
          paymentStatus: isFullyPaid ? "LUNAS" : "PIUTANG",
        },
      });
      return NextResponse.json({
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        pickupAt: updated.pickupAt?.toISOString() ?? null,
        isFullyPaid,
      });
    }

    return NextResponse.json({ error: "Action tidak dikenali" }, { status: 400 });
  } catch (err) {
    console.error("[PATCH /api/orders/[id]]", err);
    return NextResponse.json({ error: "Gagal mengupdate order" }, { status: 500 });
  }
}
