"use client";

import { useRef, useState } from "react";
import { useReactToPrint } from "react-to-print";
import { Receipt } from "./receipt";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatRupiah } from "@/lib/utils";
import type { CompletedOrder } from "./types";

interface OrderSuccessModalProps {
  order: CompletedOrder;
  onClose: () => void;
}

export function OrderSuccessModal({ order, onClose }: OrderSuccessModalProps) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [sendingWa, setSendingWa] = useState(false);
  const [waStatus, setWaStatus] = useState<"idle" | "sent" | "error">("idle");

  const handlePrint = useReactToPrint({
    contentRef: receiptRef,
    documentTitle: `Struk-${order.orderCode}`,
  });

  const handleSendWa = async () => {
    setSendingWa(true);
    try {
      const res = await fetch(`/api/orders/${order.id}/send-wa`, { method: "POST" });
      setWaStatus(res.ok ? "sent" : "error");
    } catch {
      setWaStatus("error");
    } finally {
      setSendingWa(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        {/* Header */}
        <div className="p-6 text-center border-b border-gray-100">
          <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <svg className="w-7 h-7 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-900">Order Berhasil!</h2>
          <p className="text-sm text-gray-500 mt-1 font-mono">{order.orderCode}</p>
        </div>

        {/* Loyalty Voucher Banner */}
        {order.loyaltyVoucher && (
          <div className="mx-6 mt-4 bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <div className="text-2xl flex-shrink-0">🎉</div>
              <div>
                <p className="text-sm font-bold text-amber-800">Selamat! Voucher Loyalty Didapat!</p>
                <p className="text-xs text-amber-700 mt-0.5">{order.loyaltyVoucher.description}</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="font-mono text-xs font-bold bg-amber-100 text-amber-900 px-2 py-1 rounded-md tracking-wider">
                    {order.loyaltyVoucher.code}
                  </span>
                  <span className="text-xs text-amber-600">
                    Berlaku s.d. {new Date(order.loyaltyVoucher.expiresAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Summary */}
        <div className="p-6 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Pelanggan</span>
            <span className="font-medium">{order.customerName}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Total</span>
            <span className="font-bold text-gray-900">{formatRupiah(order.totalAmount)}</span>
          </div>
          <div className="flex justify-between text-sm items-center">
            <span className="text-gray-500">Pembayaran</span>
            <Badge variant={order.paymentStatus === "LUNAS" ? "success" : "danger"}>
              {order.paymentStatus}
            </Badge>
          </div>
          {order.paymentStatus === "PIUTANG" && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Sisa tagihan</span>
              <span className="font-semibold text-red-600">{formatRupiah(order.totalAmount - order.paidAmount)}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="px-6 pb-6 space-y-2">
          <Button variant="primary" size="lg" onClick={handlePrint} className="w-full">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Cetak Struk
          </Button>

          {order.customerPhone && (
            <Button
              variant="outline"
              size="lg"
              onClick={handleSendWa}
              loading={sendingWa}
              className="w-full border-green-300 text-green-700 hover:bg-green-50"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              {waStatus === "sent" ? "Invoice Terkirim ✓" : "Kirim Invoice WA"}
            </Button>
          )}

          <Button variant="ghost" size="lg" onClick={onClose} className="w-full text-gray-500">
            Transaksi Baru
          </Button>
        </div>
      </div>

      {/* Hidden receipt for printing */}
      <div className="hidden">
        <Receipt
          ref={receiptRef}
          orderCode={order.orderCode}
          customerName={order.customerName}
          customerPhone={order.customerPhone}
          items={order.items}
          totalAmount={order.totalAmount}
          paidAmount={order.paidAmount}
          paymentStatus={order.paymentStatus}
          notes={order.notes}
          pickupAt={order.pickupAt}
          createdAt={order.createdAt}
          voucherCode={order.voucher?.code}
        />
      </div>
    </div>
  );
}
