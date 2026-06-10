import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/get-session";
import { sendWhatsApp, buildInvoiceMessage, buildPickupMessage } from "@/lib/fonnte";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireSession();
  if (error) return error;

  try {
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const type: "invoice" | "pickup" = body.type === "pickup" ? "pickup" : "invoice";

    const order = await prisma.order.findUnique({
      where: { id: parseInt(id) },
      include: { items: true },
    });

    if (!order) return NextResponse.json({ error: "Order tidak ditemukan" }, { status: 404 });
    if (!order.customerPhone) return NextResponse.json({ error: "Nomor HP pelanggan tidak tersedia" }, { status: 400 });

    const message =
      type === "pickup"
        ? buildPickupMessage(order)
        : buildInvoiceMessage(order);

    const result = await sendWhatsApp(order.customerPhone, message);

    if (!result.success) {
      return NextResponse.json({ error: `Gagal kirim WA: ${result.error}` }, { status: 502 });
    }

    const label = type === "pickup" ? "Notifikasi pickup" : "Invoice";
    return NextResponse.json({
      success: true,
      dev: result.dev ?? false,
      message: result.dev
        ? `${label} WA berhasil dikirim (mode simulasi — isi FONNTE_TOKEN di .env untuk produksi)`
        : `${label} berhasil dikirim ke ${order.customerPhone}`,
    });
  } catch (err) {
    console.error("[send-wa]", err);
    return NextResponse.json({ error: "Gagal mengirim WA" }, { status: 500 });
  }
}
