import { forwardRef } from "react";
import { formatRupiah } from "@/lib/utils";

interface ReceiptItem {
  serviceName: string;
  serviceType: string;
  snapshotPrice: number;
  quantity: number;
  subtotal: number;
}

interface ReceiptProps {
  orderCode: string;
  customerName: string;
  customerPhone?: string | null;
  items: ReceiptItem[];
  totalAmount: number;
  paidAmount: number;
  paymentStatus: "LUNAS" | "PIUTANG";
  notes?: string | null;
  pickupAt?: string | null;
  createdAt: string;
  voucherCode?: string | null;
}

export const Receipt = forwardRef<HTMLDivElement, ReceiptProps>(
  ({
    orderCode, customerName, customerPhone, items, totalAmount,
    paidAmount, paymentStatus, notes, pickupAt, createdAt, voucherCode,
  }, ref) => {
    const createdDate = new Date(createdAt).toLocaleString("id-ID", {
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    });

    const pickupDate = pickupAt
      ? new Date(pickupAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })
      : "-";

    return (
      <div
        ref={ref}
        style={{ width: "80mm", fontFamily: "monospace", fontSize: "12px", padding: "4mm", color: "#000" }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "8px" }}>
          <div style={{ fontSize: "16px", fontWeight: "bold" }}>🧺 LAUNDRYHUB</div>
          <div style={{ fontSize: "10px" }}>Smart Laundry System</div>
          <div style={{ fontSize: "10px" }}>Telp: 08123456789</div>
        </div>

        <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />

        {/* Order Info */}
        <div style={{ marginBottom: "6px" }}>
          <Row label="Kode" value={orderCode} />
          <Row label="Tanggal" value={createdDate} />
          <Row label="Pelanggan" value={customerName} />
          {customerPhone && <Row label="HP" value={customerPhone} />}
          <Row label="Ambil" value={pickupDate} />
        </div>

        <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />

        {/* Items */}
        <div style={{ marginBottom: "6px" }}>
          {items.map((item, i) => (
            <div key={i} style={{ marginBottom: "4px" }}>
              <div style={{ fontWeight: "bold" }}>{item.serviceName}</div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>
                  {item.quantity} {item.serviceType === "KILOAN" ? "kg" : "pcs"} × {formatRupiah(item.snapshotPrice)}
                </span>
                <span>{formatRupiah(item.subtotal)}</span>
              </div>
            </div>
          ))}
        </div>

        <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />

        {/* Totals */}
        <div style={{ marginBottom: "6px" }}>
          {voucherCode && <Row label="Voucher" value={voucherCode} />}
          <Row label="TOTAL" value={formatRupiah(totalAmount)} bold />
          <Row label="Status" value={paymentStatus === "LUNAS" ? "✅ LUNAS" : "🔴 PIUTANG"} bold />
          {paymentStatus === "PIUTANG" && (
            <Row label="Sisa" value={formatRupiah(totalAmount - paidAmount)} />
          )}
        </div>

        {notes && (
          <>
            <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />
            <div style={{ fontSize: "11px" }}>Catatan: {notes}</div>
          </>
        )}

        <div style={{ borderTop: "1px dashed #000", margin: "6px 0" }} />

        {/* Footer */}
        <div style={{ textAlign: "center", fontSize: "11px" }}>
          <div>Terima kasih atas kepercayaan Anda!</div>
          <div>Simpan struk ini sebagai bukti</div>
        </div>
      </div>
    );
  }
);

Receipt.displayName = "Receipt";

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: bold ? "bold" : "normal" }}>
      <span>{label}</span>
      <span style={{ maxWidth: "55%", textAlign: "right" }}>{value}</span>
    </div>
  );
}
