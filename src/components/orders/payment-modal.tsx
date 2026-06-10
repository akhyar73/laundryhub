"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatRupiah } from "@/lib/utils";

interface PaymentModalProps {
  orderId: number;
  orderCode: string;
  customerName: string;
  totalAmount: number;
  paidAmount: number;
  onClose: () => void;
  onSuccess: (newPaid: number, isFullyPaid: boolean) => void;
}

export function PaymentModal({
  orderId, orderCode, customerName,
  totalAmount, paidAmount, onClose, onSuccess,
}: PaymentModalProps) {
  const remaining = totalAmount - paidAmount;
  const [amount, setAmount] = useState(remaining.toString());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const parsed = parseFloat(amount) || 0;
  const isValid = parsed > 0 && parsed <= remaining;
  const afterPay = paidAmount + parsed;
  const isFullPayment = parsed >= remaining;

  const handlePay = async () => {
    if (!isValid) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "pay", payAmount: parsed }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Gagal mencatat pembayaran"); return; }
      onSuccess(data.paidAmount, data.isFullyPaid);
    } catch {
      setError("Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const quickAmounts = [
    { label: "Lunas", val: remaining },
    ...(remaining > 50000 ? [{ label: "50rb", val: 50000 }] : []),
    ...(remaining > 100000 ? [{ label: "100rb", val: 100000 }] : []),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
        <div className="px-6 py-5 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">Catat Pembayaran</h2>
          <p className="text-sm text-gray-500 mt-0.5">{orderCode} · {customerName}</p>
        </div>

        <div className="p-6 space-y-5">
          {/* Rincian tagihan */}
          <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 space-y-2 text-sm">
            <div className="flex justify-between text-gray-500">
              <span>Total tagihan</span>
              <span className="font-medium text-gray-800">{formatRupiah(totalAmount)}</span>
            </div>
            {paidAmount > 0 && (
              <div className="flex justify-between text-gray-500">
                <span>Sudah dibayar</span>
                <span className="font-medium text-green-700">{formatRupiah(paidAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-red-600 font-semibold border-t border-gray-200 pt-2">
              <span>Sisa tagihan</span>
              <span>{formatRupiah(remaining)}</span>
            </div>
          </div>

          {/* Input bayar */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">Jumlah Dibayar</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 font-medium">Rp</span>
              <input
                type="number"
                min="1"
                max={remaining}
                step="1000"
                value={amount}
                onChange={(e) => { setAmount(e.target.value); setError(""); }}
                className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-right font-semibold"
              />
            </div>

            {/* Quick fill */}
            <div className="flex gap-2">
              {quickAmounts.map((q) => (
                <button
                  key={q.label}
                  onClick={() => setAmount(q.val.toString())}
                  className="flex-1 py-1.5 text-xs font-medium rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors border border-blue-200"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          {/* Preview */}
          {parsed > 0 && (
            <div className={`rounded-lg p-3 text-sm ${isFullPayment ? "bg-green-50 border border-green-200" : "bg-blue-50 border border-blue-200"}`}>
              {isFullPayment ? (
                <p className="text-green-700 font-medium">✅ Pembayaran penuh — status akan berubah ke <strong>LUNAS</strong></p>
              ) : (
                <p className="text-blue-700">
                  Sisa setelah bayar: <strong>{formatRupiah(totalAmount - afterPay)}</strong>
                </p>
              )}
            </div>
          )}

          {error && <p className="text-sm text-red-500">{error}</p>}
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <Button variant="outline" onClick={onClose} className="flex-1">Batal</Button>
          <Button
            variant="primary"
            onClick={handlePay}
            loading={loading}
            disabled={!isValid}
            className="flex-1"
          >
            Catat Pembayaran
          </Button>
        </div>
      </div>
    </div>
  );
}
