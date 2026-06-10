"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { ServiceSelector } from "@/components/pos/service-selector";
import { Cart } from "@/components/pos/cart";
import { OrderSuccessModal } from "@/components/pos/order-success-modal";
import { QrisModal } from "@/components/pos/qris-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatRupiah } from "@/lib/utils";
import type { CartItem, CompletedOrder, ServiceOption } from "@/components/pos/types";

export default function KasirPage() {
  const { data: session } = useSession();
  const createdById = session?.user?.id ?? 1;

  const [services, setServices] = useState<ServiceOption[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [pickupAt, setPickupAt] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "QRIS" | "PIUTANG">("CASH");
  const [showQrisModal, setShowQrisModal] = useState(false);
  const [qrisLoading, setQrisLoading] = useState(false);
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherInfo, setVoucherInfo] = useState<{ valid: boolean; discountPct?: number; message?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<CompletedOrder | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/services")
      .then((r) => r.json())
      .then(setServices)
      .catch(console.error);
  }, []);

  // Cart operations
  const addToCart = (item: CartItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.serviceId === item.serviceId);
      if (existing) {
        return prev.map((i) =>
          i.serviceId === item.serviceId
            ? { ...i, quantity: +(i.quantity + 1).toFixed(1), subtotal: i.snapshotPrice * +(i.quantity + 1).toFixed(1) }
            : i
        );
      }
      return [...prev, item];
    });
  };

  const updateQty = (serviceId: number, qty: number) => {
    setCart((prev) =>
      prev.map((i) =>
        i.serviceId === serviceId
          ? { ...i, quantity: qty, subtotal: +(i.snapshotPrice * qty).toFixed(0) }
          : i
      )
    );
  };

  const removeItem = (serviceId: number) => {
    setCart((prev) => prev.filter((i) => i.serviceId !== serviceId));
  };

  // Totals
  const subtotal = cart.reduce((s, i) => s + i.subtotal, 0);
  const discount = voucherInfo?.valid && voucherInfo.discountPct
    ? Math.round(subtotal * (voucherInfo.discountPct / 100))
    : 0;
  const total = subtotal - discount;

  // Voucher check
  const checkVoucher = async () => {
    if (!voucherCode.trim()) return;
    const res = await fetch(`/api/vouchers/validate?code=${voucherCode.trim()}`);
    const data = await res.json();
    setVoucherInfo(data);
  };

  const clearVoucher = () => {
    setVoucherCode("");
    setVoucherInfo(null);
  };

  // Validation
  const validate = () => {
    const e: Record<string, string> = {};
    if (!customerName.trim()) e.customerName = "Nama pelanggan wajib diisi";
    if (cart.length === 0) e.cart = "Pilih minimal 1 layanan";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const createOrder = async (paymentStatus: "LUNAS" | "PIUTANG") => {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || undefined,
        notes: notes.trim() || undefined,
        pickupAt: pickupAt || undefined,
        paymentStatus,
        voucherCode: voucherInfo?.valid ? voucherCode.trim() : undefined,
        items: cart.map((i) => ({ serviceId: i.serviceId, quantity: i.quantity })),
        createdById,
      }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error ?? "Gagal membuat order");
    }
    return res.json();
  };

  // Submit order
  const handleSubmit = async () => {
    if (!validate()) return;

    if (paymentMethod === "QRIS") {
      // Show QRIS modal first — order is created after kasir confirms payment
      setShowQrisModal(true);
      return;
    }

    setLoading(true);
    try {
      const paymentStatus = paymentMethod === "PIUTANG" ? "PIUTANG" : "LUNAS";
      const order = await createOrder(paymentStatus);
      setCompletedOrder({ ...order, createdAt: order.createdAt });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handleQrisConfirm = async () => {
    setQrisLoading(true);
    try {
      const order = await createOrder("LUNAS");
      setShowQrisModal(false);
      setCompletedOrder({ ...order, createdAt: order.createdAt });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setQrisLoading(false);
    }
  };

  const resetForm = () => {
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setNotes("");
    setPickupAt("");
    setPaymentMethod("CASH");
    setVoucherCode("");
    setVoucherInfo(null);
    setErrors({});
    setCompletedOrder(null);
    setShowQrisModal(false);
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* LEFT — Service Selector */}
      <div className="w-[55%] border-r border-gray-200 flex flex-col bg-white">
        <div className="px-6 py-4 border-b border-gray-100">
          <h1 className="text-lg font-bold text-gray-900">POS Kasir</h1>
          <p className="text-xs text-gray-400">Pilih layanan untuk ditambahkan ke order</p>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {services.length === 0 ? (
            <p className="text-gray-400 text-sm">Memuat layanan...</p>
          ) : (
            <ServiceSelector services={services} onAdd={addToCart} />
          )}
        </div>
      </div>

      {/* RIGHT — Cart + Checkout */}
      <div className="flex-1 flex flex-col bg-gray-50">
        {/* Customer Info */}
        <div className="px-6 py-4 bg-white border-b border-gray-200 space-y-3">
          <h2 className="text-sm font-semibold text-gray-700">Info Pelanggan</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Input
                placeholder="Nama pelanggan *"
                value={customerName}
                onChange={(e) => { setCustomerName(e.target.value); setErrors((p) => ({ ...p, customerName: "" })); }}
                error={errors.customerName}
              />
            </div>
            <Input
              placeholder="No. HP (opsional)"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              placeholder="Catatan (opsional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Estimasi Selesai</label>
              <input
                type="date"
                value={pickupAt}
                onChange={(e) => setPickupAt(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Cart */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-700">
              Order ({cart.length} item)
            </h2>
            {cart.length > 0 && (
              <button onClick={() => setCart([])} className="text-xs text-red-500 hover:underline">
                Hapus Semua
              </button>
            )}
          </div>
          {errors.cart && <p className="text-xs text-red-500 mb-2">{errors.cart}</p>}
          <Cart items={cart} onUpdateQty={updateQty} onRemove={removeItem} />
        </div>

        {/* Checkout Panel */}
        <div className="bg-white border-t border-gray-200 px-6 py-4 space-y-3">
          {/* Voucher */}
          <div className="flex gap-2">
            <input
              placeholder="Kode voucher (opsional)"
              value={voucherCode}
              onChange={(e) => { setVoucherCode(e.target.value); setVoucherInfo(null); }}
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <Button variant="outline" size="sm" onClick={checkVoucher} disabled={!voucherCode}>
              Cek
            </Button>
            {voucherInfo && (
              <button onClick={clearVoucher} className="text-xs text-gray-400 hover:text-red-500">✕</button>
            )}
          </div>
          {voucherInfo && (
            <p className={`text-xs ${voucherInfo.valid ? "text-green-600" : "text-red-500"}`}>
              {voucherInfo.valid ? `✓ Voucher valid — diskon ${voucherInfo.discountPct}%` : voucherInfo.message}
            </p>
          )}

          {/* Payment type */}
          <div className="flex gap-1.5">
            <button
              onClick={() => setPaymentMethod("CASH")}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium border-2 transition-colors ${
                paymentMethod === "CASH"
                  ? "border-green-500 bg-green-50 text-green-700"
                  : "border-gray-200 text-gray-500 hover:border-gray-300"
              }`}
            >
              ✅ Tunai
            </button>
            <button
              onClick={() => setPaymentMethod("QRIS")}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium border-2 transition-colors ${
                paymentMethod === "QRIS"
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-gray-200 text-gray-500 hover:border-gray-300"
              }`}
            >
              📱 QRIS
            </button>
            <button
              onClick={() => setPaymentMethod("PIUTANG")}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium border-2 transition-colors ${
                paymentMethod === "PIUTANG"
                  ? "border-red-500 bg-red-50 text-red-700"
                  : "border-gray-200 text-gray-500 hover:border-gray-300"
              }`}
            >
              🔴 Piutang
            </button>
          </div>

          {/* Totals */}
          <div className="space-y-1 pt-1">
            <div className="flex justify-between text-sm text-gray-500">
              <span>Subtotal</span>
              <span>{formatRupiah(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sm text-green-600">
                <span>Diskon Voucher</span>
                <span>- {formatRupiah(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-gray-900 pt-1 border-t border-gray-100">
              <span>Total</span>
              <span>{formatRupiah(total)}</span>
            </div>
          </div>

          <Button
            variant="primary"
            size="lg"
            onClick={handleSubmit}
            loading={loading}
            disabled={cart.length === 0}
            className="w-full"
          >
            {paymentMethod === "QRIS" ? "📱 Tampilkan QRIS" : paymentMethod === "PIUTANG" ? "Buat Order (Piutang)" : "Proses Pembayaran"}
          </Button>
        </div>
      </div>

      {/* QRIS Modal */}
      {showQrisModal && (
        <QrisModal
          totalAmount={total}
          onConfirm={handleQrisConfirm}
          onCancel={() => setShowQrisModal(false)}
          loading={qrisLoading}
        />
      )}

      {/* Success Modal */}
      {completedOrder && (
        <OrderSuccessModal order={completedOrder} onClose={resetForm} />
      )}
    </div>
  );
}
