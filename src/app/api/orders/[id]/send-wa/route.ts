import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/lib/utils";
import { requireSession } from "@/lib/get-session";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireSession();
  if (error) return error;

  try {
    const { id } = await params;
    const order = await prisma.order.findUnique({
      where: { id: parseInt(id) },
      include: { items: true },
    });

    if (!order) return NextResponse.json({ error: "Order tidak ditemukan" }, { status: 404 });
    if (!order.customerPhone) return NextResponse.json({ error: "Nomor HP pelanggan tidak tersedia" }, { status: 400 });

    const itemLines = order.items
      .map((i) =>
        `  • ${i.serviceName}: ${i.quantity} ${i.serviceType === "KILOAN" ? "kg" : "pcs"} × ${formatRupiah(i.snapshotPrice)} = *${formatRupiah(i.subtotal)}*`
      )
      .join("\n");

    const statusEmoji = order.paymentStatus === "LUNAS" ? "✅" : "🔴";
    const message =
      `🧺 *LAUNDRYHUB - Invoice*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `📋 Kode   : *${order.orderCode}*\n` +
      `👤 Nama   : ${order.customerName}\n` +
      `📅 Tgl    : ${order.createdAt.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })}\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `*Detail Layanan:*\n${itemLines}\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `💰 Total  : *${formatRupiah(order.totalAmount)}*\n` +
      `${statusEmoji} Bayar  : *${order.paymentStatus}*\n` +
      (order.paymentStatus === "PIUTANG"
        ? `⚠️ Sisa   : *${formatRupiah(order.totalAmount - order.paidAmount)}*\n`
        : "") +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `Terima kasih telah menggunakan LaundryHub! 🙏`;

    const fonnteToken = process.env.FONNTE_TOKEN;
    const countryCode = process.env.FONNTE_COUNTRY_CODE ?? "62";

    if (!fonnteToken || fonnteToken === "your-fonnte-token-here") {
      // Dev mode — log ke console, simulasi sukses
      console.log("[Fonnte DEV] Kirim ke:", order.customerPhone);
      console.log(message);
      return NextResponse.json({
        success: true,
        dev: true,
        message: "Invoice WA berhasil dikirim (mode simulasi — isi FONNTE_TOKEN di .env untuk produksi)",
        preview: message,
      });
    }

    // ── Kirim via Fonnte API ───────────────────────────────
    const formData = new FormData();
    formData.append("target", order.customerPhone);
    formData.append("message", message);
    formData.append("countryCode", countryCode);

    const fonnteRes = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: { Authorization: fonnteToken },
      body: formData,
    });

    const fonnteData = await fonnteRes.json();

    if (!fonnteRes.ok || fonnteData.status === false) {
      console.error("[Fonnte] Error:", fonnteData);
      return NextResponse.json(
        { error: `Fonnte gagal: ${fonnteData.reason ?? fonnteData.message ?? "Unknown error"}` },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Invoice berhasil dikirim ke ${order.customerPhone}`,
    });
  } catch (err) {
    console.error("[send-wa]", err);
    return NextResponse.json({ error: "Gagal mengirim WA" }, { status: 500 });
  }
}
