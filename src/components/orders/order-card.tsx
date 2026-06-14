"use client";

import { useState } from "react";
import { StatusStepper } from "./status-stepper";
import { PaymentModal } from "./payment-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { formatRupiah } from "@/lib/utils";
import { toast } from "@/lib/toast";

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

const STATUS_BORDER: Record<OrderStatus, string> = {
  PENDING:    "border-l-4 border-l-amber-400",
  PROCESSING: "border-l-4 border-l-blue-500",
  DONE:       "border-l-4 border-l-green-500",
  CANCELLED:  "border-l-4 border-l-gray-300",
};

export function OrderCard({ order, onUpdate }: OrderCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [advancing, setAdvancing] = useState(false);
  const [showCancel, setShowCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [sendingWa, setSendingWa] = useState(false);
  const [waSent, setWaSent] = useState(false);

  const canAdvance =
    order.orderStatus === "PENDING" || order.orderStatus === "PROCESSING";
  const canCancel =
    order.orderStatus !== "DONE" && order.orderStatus !== "CANCELLED";
  const canPay =
    order.paymentStatus === "PIUTANG" && order.orderStatus !== "CANCELLED";

  const patch = async (body: object) => {
    const res = await fetch(`/api/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const d = await res.json();
      toast.error(d.error ?? "Gagal mengupdate order");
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
      if (res.ok) {
        setWaSent(true);
        toast.success("Notifikasi WhatsApp terkirim");
      } else {
        const d = await res.json();
        toast.error(d.error ?? "Gagal kirim WA");
      }
    } catch {
      toast.error("Gagal kirim WA");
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

  return (
    <>
      <div
        className={`rounded-xl border border-gray-200 bg-white shadow-sm transition-all overflow-hidden ${
          order.orderStatus === "CANCELLED" ? "opacity-60" : ""
        } ${STATUS_BORDER[order.orderStatus]}`}
      >
        {/* Header */}
        <div className="px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs font-semibold text-blue-600">
                  {order.orderCode}
                </span>
                <Badge
                  variant={order.paymentStatus === "LUNAS" ? "success" : "danger"}
                >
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
              <p className="text-lg font-bold text-gray-900">
                {formatRupiah(order.totalAmount)}
              </p>
              <p className="text-xs text-gray-400">
                {new Date(order.createdAt).toLocaleDateString("id-ID", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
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
            <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-2">
              <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              Est. selesai:{" "}
              {new Date(order.pickupAt).toLocaleDateString("id-ID", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </div>
          )}
          {order.notes && (
            <p className="text-xs text-gray-400 mt-1 italic">
              &ldquo;{order.notes}&rdquo;
            </p>
          )}
        </div>

        {/* Actions */}
        {order.orderStatus !== "CANCELLED" && (
          <div className="px-5 pb-4 flex flex-wrap gap-2">
            {canAdvance && (
              <Button
                size="sm"
                variant="primary"
                onClick={handleAdvance}
                loading={advancing}
              >
                {order.orderStatus === "PENDING" ? (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Mulai Proses
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    Selesaikan
                  </>
                )}
              </Button>
            )}
            {canPay && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowPayment(true)}
                className="border-green-400 text-green-700 hover:bg-green-50"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                Catat Pembayaran
              </Button>
            )}
            {order.orderStatus === "DONE" &&
              (order.customerPhone ? (
                <Button
                  size="sm"
                  variant={waSent ? "success" : "outline"}
                  onClick={handleSendPickupWa}
                  loading={sendingWa}
                  className={!waSent ? "border-green-300 text-green-700 hover:bg-green-50" : ""}
                >
                  {waSent ? (
                    <>
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                      WA Terkirim
                    </>
                  ) : (
                    <>
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      Beritahu Siap Ambil
                    </>
                  )}
                </Button>
              ) : (
                <span className="text-xs text-gray-400 flex items-center gap-1.5 px-2.5 py-1.5 bg-gray-50 rounded-lg border border-gray-200">
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                  </svg>
                  Tidak ada no. HP
                </span>
              ))}

            <button
              onClick={() => setExpanded((p) => !p)}
              className="text-xs text-gray-400 hover:text-gray-600 px-2 py-1.5 rounded-md hover:bg-gray-100 transition-colors ml-auto flex items-center gap-1"
            >
              {expanded ? (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                  </svg>
                  Tutup
                </>
              ) : (
                <>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                  Detail
                </>
              )}
            </button>

            {canCancel && (
              <button
                onClick={() => setShowCancel(true)}
                className="text-xs text-red-400 hover:text-red-600 px-2 py-1.5 rounded-md hover:bg-red-50 transition-colors"
              >
                Batalkan
              </button>
            )}
          </div>
        )}

        {/* Expanded detail */}
        {expanded && (
          <div className="border-t border-gray-100 px-5 py-3 bg-gray-50 space-y-1.5">
            {order.items.map((item, i) => (
              <div key={i} className="flex justify-between text-sm text-gray-700 gap-2">
                <span className="truncate">{item.serviceName}</span>
                <span className="text-gray-500 shrink-0">
                  {item.quantity}{" "}
                  {item.serviceType === "KILOAN" ? "kg" : "pcs"} ×{" "}
                  {formatRupiah(item.snapshotPrice)}
                </span>
                <span className="font-medium shrink-0">
                  {formatRupiah(item.subtotal)}
                </span>
              </div>
            ))}
            {order.paidAmount > 0 && order.paymentStatus === "PIUTANG" && (
              <div className="flex justify-between text-sm pt-1 border-t border-gray-200">
                <span className="text-gray-500">Sudah dibayar</span>
                <span className="text-green-600 font-medium">
                  {formatRupiah(order.paidAmount)}
                </span>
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
