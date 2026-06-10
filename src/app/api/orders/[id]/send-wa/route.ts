import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/lib/utils";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const order = await prisma.order.findUnique({
      where: { id: parseInt(id) },
      include: { items: true },
    });

    if (!order) return NextResponse.json({ error: "Order tidak ditemukan" }, { status: 404 });
    if (!order.customerPhone) return NextResponse.json({ error: "Nomor HP pelanggan tidak tersedia" }, { status: 400 });

    const itemLines = order.items
      .map((i) => `  - ${i.serviceName}: ${i.quantity} ${i.serviceType === "KILOAN" ? "kg" : "pcs"} × ${formatRupiah(i.snapshotPrice)} = ${formatRupiah(i.subtotal)}`)
      .join("\n");

    const message = `*🧺 LaundryHub - Invoice*\n\n` +
      `Kode Order : *${order.orderCode}*\n` +
      `Pelanggan  : ${order.customerName}\n` +
      `Tanggal    : ${order.createdAt.toLocaleDateString("id-ID")}\n\n` +
      `*Detail Layanan:*\n${itemLines}\n\n` +
      `*Total     : ${formatRupiah(order.totalAmount)}*\n` +
      `Status     : ${order.paymentStatus === "LUNAS" ? "✅ Lunas" : "🔴 Piutang"}\n\n` +
      `Terima kasih telah menggunakan LaundryHub! 🙏`;

    // === PLACEHOLDER: kirim via WhatsApp Gateway ===
    // Uncomment dan sesuaikan ketika API key tersedia:
    //
    // await fetch(`${process.env.WA_GATEWAY_URL}/send`, {
    //   method: "POST",
    //   headers: {
    //     "Content-Type": "application/json",
    //     "Authorization": `Bearer ${process.env.WA_GATEWAY_TOKEN}`,
    //   },
    //   body: JSON.stringify({
    //     phone: order.customerPhone,
    //     message,
    //     sender: process.env.WA_SENDER_NUMBER,
    //   }),
    // });

    // Simulasi sukses untuk development
    console.log("[WA Gateway] Pesan yang akan dikirim ke", order.customerPhone);
    console.log(message);

    return NextResponse.json({
      success: true,
      message: "Invoice WA berhasil dikirim (simulasi)",
      preview: message,
    });
  } catch (err) {
    console.error("[send-wa]", err);
    return NextResponse.json({ error: "Gagal mengirim WA" }, { status: 500 });
  }
}
