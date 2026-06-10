"use client";

import { useState } from "react";
import { StatusStepper } from "./status-stepper";
import { PaymentModal } from "./payment-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { formatRupiah } from "@/lib/utils";

type OrderStatus = "PENDING" | "PROCESSING" | "DONE" | "CANCELLED";
type PaymentStatus = "LUNAS" | "PIUTANG";

interface OrderItem {
  id: number;
  serviceName: string;
  serviceType: string;
  snapshotPrice: number;
  quantity: number;
  subtotal: number;
}

export interface OrderData {
  id: number;
  orderCode: string;
  customerName: string;
  customerPhone: string | null;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  paidAmount: number;
  notes: string | null;
  createdAt: string;
  pickupAt: string | null;
  items: OrderItem[];
}

interface OrderCardProps {
  order: OrderData;
  onUpdate: (updated: Partial<OrderData>) => void;
}

const NEXT_ACTION: Partial<Record<OrderStatus, { label: string; variant: "primary" | "secondary" }>> = {
  PENDING:    { label: "▶ Mulai Proses", variant: "primary" },
  PROCESSING: { label: "✓ Selesai",      variant: "primary" },
};

export function OrderCard({ order, onUpdate }: OrderCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [showCancel, setShowCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [sendingWa, setSendingWa] = useState(false);
  const [waSent, setWaSent] = useState(false);

  const canAdvance = order.orderStatus === "PENDING" || order.orderStatus === "PROCESSING";
  const canCancel  = order.orderStatus !== "DONE" && order.orderStatus !== "CANCELLED";
  const canPay     = order.paymentStatus === "PIUTANG" && order.orderStatus !== "CANCELLED";

  const patch = async (body: object) => {
    const res = await fetch(`/api/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error ?? "Gagal mengupdate");
      return null;
    }
    return res.json();
  };

  const handleAdvance = async () => {
    setAdvancing(true);
    const data = await patch({ action: "advance" });
    if (data) onUpdate({ orderStatus: data.orderStatus });
    setAdvancing(false);
  };

  const handleCancel = async () => {
    setCancelling(true);
    const data = await patch({ action: "cancel" });
    if (data) onUpdate({ orderStatus: "CANCELLED" });
    setCancelling(false);
    setShowCancel(false);
  };

  const handleSendPickupWa = async () => {
    setSendingWa(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/send-wa`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "pickup" }),
      });
      if (res.ok) setWaSent(true);
      else {
        const d = await res.json();
        alert(d.error ?? "Gagal kirim WA");
      }
    } catch {
      alert("Gagal kirim WA");
    } finally {
      setSendingWa(false);
    }
  };

  const handlePaySuccess = (newPaid: number, isFullyPaid: boolean) => {
    onUpdate({
      paidAmount: newPaid,
      paymentStatus: isFullyPaid ? "LUNAS" : "PIUTANG",
    });
    setShowPayment(false);
  };

  const remaining = order.totalAmount - order.paidAmount;
  const nextAction = NEXT_ACTION[order.orderStatus];

  return (
    <>
      <div className={`rounded-xl border bg-white shadow-sm transition-all ${
        order.orderStatus === "CANCELLED" ? "opacity-60 border-gray-200" :
        order.orderStatus === "DONE"      ? "border-green-200" :
        order.orderStatus === "PROCESSING"? "border-blue-200" :
                                            "border-gray-200"
      }`}>
        {/* Header */}
        <div className="px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-semibold text-blue-600">{order.orderCode}</span>
                <Badge variant={order.paymentStatus === "LUNAS" ? "success" : "danger"}>
                  {order.paymentStatus}
                </Badge>
                {order.paymentStatus === "PIUTANG" && (
                  <span className="text-xs text-red-500 font-medium">
                    Sisa {formatRupiah(remaining)}
                  </span>
                )}
              </div>
              <p className="font-semibold text-gray-900 mt-1">{order.customerName}</p>
              {order.customerPhone && (
                <p className="text-xs text-gray-400">{order.customerPhone}</p>
              )}
            </div>

            <div className="text-right shrink-0">
              <p className="text-lg font-bold text-gray-900">{formatRupiah(order.totalAmount)}</p>
              <p className="text-xs text-gray-400">
                {new Date(order.createdAt).toLocaleDateString("id-ID", {
                  day: "2-digit", month: "short", year: "numeric",
                })}
              </p>
            </div>
          </div>

          {/* Status stepper */}
          <div className="mt-3">
            <StatusStepper status={order.orderStatus} />
          </div>

          {/* Pickup info */}
          {order.pickupAt && (
            <p className="text-xs text-gray-500 mt-2">
              📅 Est. selesai: {new Date(order.pickupAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}
            </p>
          )}
          {order.notes && (
            <p className="text-xs text-gray-400 mt-1 italic">"{order.notes}"</p>
          )}
        </div>

        {/* Actions */}
        {order.orderStatus !== "CANCELLED" && (
          <div className="px-5 pb-4 flex flex-wrap gap-2">
            {nextAction && (
              <Button
                size="sm"
                variant="primary"
                onClick={handleAdvance}
                loading={advancing}
              >
                {nextAction.label}
              </Button>
            )}
            {canPay && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowPayment(true)}
                className="border-green-400 text-green-700 hover:bg-green-50"
              >
                💰 Catat Pembayaran
              </Button>
            )}
            {order.orderStatus === "DONE" && (
              order.customerPhone ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSendPickupWa}
                  loading={sendingWa}
                  className="border-green-300 text-green-700 hover:bg-green-50"
                >
                  {waSent ? "✅ WA Terkirim" : "📲 Beritahu Siap Ambil"}
                </Button>
              ) : (
                <span className="text-xs text-gray-400 flex items-center gap-1 px-2 py-1 bg-gray-50 rounded-lg border border-gray-200">
                  📵 Tidak ada no. HP
                </span>
              )
            )}
            <button
              onClick={() => setExpanded((p) => !p)}
              className="text-xs text-gray-400 hover:text-gray-600 px-2 py-1 rounded-md hover:bg-gray-100 transition-colors ml-auto"
            >
              {expanded ? "▲ Tutup" : "▼ Detail"}
            </button>
            {canCancel && (
              <button
                onClick={() => setShowCancel(true)}
                className="text-xs text-red-400 hover:text-red-600 px-2 py-1 rounded-md hover:bg-red-50 transition-colors"
              >
                Batalkan
              </button>
            )}
          </div>
        )}

        {/* Expanded detail */}
        {expanded && (
          <div className="border-t border-gray-100 px-5 py-3 bg-gray-50 rounded-b-xl space-y-1.5">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm text-gray-700">
                <span>{item.serviceName}</span>
                <span className="text-gray-500">
                  {item.quantity} {item.serviceType === "KILOAN" ? "kg" : "pcs"} × {formatRupiah(item.snapshotPrice)}
                </span>
                <span className="font-medium">{formatRupiah(item.subtotal)}</span>
              </div>
            ))}
            {order.paidAmount > 0 && order.paymentStatus === "PIUTANG" && (
              <div className="flex justify-between text-sm pt-1 border-t border-gray-200">
                <span className="text-gray-500">Sudah dibayar</span>
                <span className="text-green-600 font-medium">{formatRupiah(order.paidAmount)}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {showPayment && (
        <PaymentModal
          orderId={order.id}
          orderCode={order.orderCode}
          customerName={order.customerName}
          totalAmount={order.totalAmount}
          paidAmount={order.paidAmount}
          onClose={() => setShowPayment(false)}
          onSuccess={handlePaySuccess}
        />
      )}

      {showCancel && (
        <ConfirmDialog
          title="Batalkan Order?"
          message={`Order ${order.orderCode} untuk ${order.customerName} akan dibatalkan. Tindakan ini tidak bisa diurungkan.`}
          confirmLabel="Ya, Batalkan"
          onConfirm={handleCancel}
          onCancel={() => setShowCancel(false)}
          loading={cancelling}
        />
      )}
    </>
  );
}
