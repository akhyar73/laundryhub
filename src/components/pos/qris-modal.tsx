"use client";

import { useEffect, useState } from "react";
import QRCode from "react-qr-code";
import { Button } from "@/components/ui/button";
import { formatRupiah } from "@/lib/utils";

interface QrisModalProps {
  totalAmount: number;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export function QrisModal({ totalAmount, onConfirm, onCancel, loading }: QrisModalProps) {
  const [qrisString, setQrisString] = useState<string | null>(null);
  const [merchantName, setMerchantName] = useState("LaundryHub");
  const [fetchError, setFetchError] = useState("");

  useEffect(() => {
    fetch("/api/qris")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) { setFetchError(d.error); return; }
        setQrisString(d.qrisString);
        setMerchantName(d.merchantName);
      })
      .catch(() => setFetchError("Gagal memuat QRIS"));
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 text-white text-center">
          <div className="text-xs font-medium opacity-80 mb-1">Scan QRIS untuk Membayar</div>
          <div className="text-2xl font-bold">{formatRupiah(totalAmount)}</div>
          <div className="text-sm opacity-75 mt-0.5">{merchantName}</div>
        </div>

        {/* QR Area */}
        <div className="p-6 flex flex-col items-center gap-4">
          {fetchError ? (
            <div className="text-center text-sm text-red-500 bg-red-50 rounded-xl p-4 w-full">
              <p className="font-medium mb-1">QRIS tidak tersedia</p>
              <p className="text-xs">{fetchError}</p>
            </div>
          ) : !qrisString ? (
            <div className="w-48 h-48 bg-gray-100 rounded-xl flex items-center justify-center">
              <svg className="animate-spin w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
            </div>
          ) : (
            <div className="p-3 border-2 border-gray-100 rounded-xl bg-white">
              <QRCode
                value={qrisString}
                size={180}
                level="M"
              />
            </div>
          )}

          {/* Info */}
          <div className="text-center space-y-1">
            <p className="text-sm font-medium text-gray-700">
              Tunjukkan QR ini ke pelanggan
            </p>
            <p className="text-xs text-gray-400">
              GoPay · Dana · OVO · BRI · BCA · ShopeePay dan semua dompet digital ber-QRIS
            </p>
          </div>

          {/* Logo bank pills */}
          <div className="flex flex-wrap gap-1.5 justify-center">
            {["GoPay", "Dana", "OVO", "ShopeePay", "LinkAja", "QRIS"].map((b) => (
              <span key={b} className="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs rounded-full font-medium">
                {b}
              </span>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="px-6 pb-6 flex gap-3">
          <Button variant="outline" onClick={onCancel} className="flex-1">
            Batal
          </Button>
          <Button
            variant="primary"
            onClick={onConfirm}
            loading={loading}
            className="flex-1 bg-green-600 hover:bg-green-700 focus:ring-green-500"
          >
            ✓ Pembayaran Diterima
          </Button>
        </div>
      </div>
    </div>
  );
}
