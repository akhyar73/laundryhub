import { formatRupiah } from "./utils";

export async function sendWhatsApp(target: string, message: string): Promise<{ success: boolean; error?: string; dev?: boolean }> {
  const token = process.env.FONNTE_TOKEN;
  const countryCode = process.env.FONNTE_COUNTRY_CODE ?? "62";

  if (!token || token === "your-fonnte-token-here") {
    console.log("[Fonnte DEV] →", target, "\n", message);
    return { success: true, dev: true };
  }

  const form = new FormData();
  form.append("target", target);
  form.append("message", message);
  form.append("countryCode", countryCode);

  const res = await fetch("https://api.fonnte.com/send", {
    method: "POST",
    headers: { Authorization: token },
    body: form,
  });

  let data: any = {};
  try {
    data = await res.json();
  } catch {
    return { success: false, error: `HTTP ${res.status} — respons tidak valid dari Fonnte` };
  }

  if (!res.ok || data.status === false) {
    const reason = data.reason ?? data.message ?? data.detail ?? "Unknown error";
    console.error("[Fonnte] Gagal:", reason, data);
    return { success: false, error: reason };
  }
  return { success: true };
}

export function buildInvoiceMessage(order: {
  orderCode: string;
  customerName: string;
  createdAt: Date;
  items: { serviceName: string; serviceType: string; snapshotPrice: number; quantity: number; subtotal: number }[];
  totalAmount: number;
  paidAmount: number;
  paymentStatus: string;
}): string {
  const itemLines = order.items
    .map((i) =>
      `  • ${i.serviceName}: ${i.quantity} ${i.serviceType === "KILOAN" ? "kg" : "pcs"} × ${formatRupiah(i.snapshotPrice)} = *${formatRupiah(i.subtotal)}*`
    )
    .join("\n");

  const statusEmoji = order.paymentStatus === "LUNAS" ? "✅" : "🔴";

  return (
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
    `Terima kasih telah menggunakan LaundryHub! 🙏`
  );
}

export function buildPickupMessage(order: {
  orderCode: string;
  customerName: string;
  totalAmount: number;
  paymentStatus: string;
  paidAmount: number;
}): string {
  const sisa = order.totalAmount - order.paidAmount;
  return (
    `🧺 *LAUNDRYHUB*\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Halo *${order.customerName}*! 👋\n\n` +
    `Cucian kamu dengan kode *${order.orderCode}* sudah *SELESAI* ✅\n` +
    `dan siap untuk diambil!\n\n` +
    `💰 Total   : *${formatRupiah(order.totalAmount)}*\n` +
    (order.paymentStatus === "PIUTANG"
      ? `⚠️ Sisa bayar : *${formatRupiah(sisa)}* (mohon dibawa saat pengambilan)\n`
      : `✅ Status  : *Lunas*\n`) +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `Terima kasih telah menggunakan LaundryHub! 🙏`
  );
}
