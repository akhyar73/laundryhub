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
import { toast } from "@/lib/toast";
import type { CartItem, CompletedOrder, ServiceOption } from "@/components/pos/types";

type PaymentMethod = "CASH" | "QRIS" | "PIUTANG";
type ActiveTab = "services" | "cart";

export default function KasirPage() {
  const { data: session } = useSession();
  const createdById = session?.user?.id ?? 1;

  const [services, setServices] = useState<ServiceOption[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [pickupAt, setPickupAt] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");
  const [showQrisModal, setShowQrisModal] = useState(false);
  const [qrisLoading, setQrisLoading] = useState(false);
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherInfo, setVoucherInfo] = useState<{
    valid: boolean;
    discountPct?: number;
    message?: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<CompletedOrder | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<ActiveTab>("services");

  useEffect(() => {
    setServicesLoading(true);
    fetch("/api/services")
      .then((r) => r.json())
      .then(setServices)
      .catch(console.error)
      .finally(() => setServicesLoading(false));
  }, []);

  const addToCart = (item: CartItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.serviceId === item.serviceId);
      if (existing) {
        return prev.map((i) =>
          i.serviceId === item.serviceId
            ? {
                ...i,
                quantity: +(i.quantity + 1).toFixed(1),
                subtotal: i.snapshotPrice * +(i.quantity + 1).toFixed(1),
              }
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

  const subtotal = cart.reduce((s, i) => s + i.subtotal, 0);
  const discount =
    voucherInfo?.valid && voucherInfo.discountPct
      ? Math.round(subtotal * (voucherInfo.discountPct / 100))
      : 0;
  const total = subtotal - discount;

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

  const handleSubmit = async () => {
    if (!validate()) return;

    if (paymentMethod === "QRIS") {
      setShowQrisModal(true);
      return;
    }

    setLoading(true);
    try {
      const paymentStatus = paymentMethod === "PIUTANG" ? "PIUTANG" : "LUNAS";
      const order = await createOrder(paymentStatus);
      setCompletedOrder({ ...order, createdAt: order.createdAt });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan. Coba lagi.");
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
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan. Coba lagi.");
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

  const paymentOptions: {
    key: PaymentMethod;
    label: string;
    icon: React.ReactNode;
    activeClass: string;
  }[] = [
    {
      key: "CASH",
      label: "Tunai",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      activeClass: "border-green-500 bg-green-50 text-green-700",
    },
    {
      key: "QRIS",
      label: "QRIS",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
        </svg>
      ),
      activeClass: "border-blue-500 bg-blue-50 text-blue-700",
    },
    {
      key: "PIUTANG",
      label: "Piutang",
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      activeClass: "border-red-500 bg-red-50 text-red-700",
    },
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Mobile tab switcher */}
      <div className="lg:hidden flex border-b border-gray-200 bg-white shrink-0">
        <button
          onClick={() => setActiveTab("services")}
          className={`flex-1 py-3 text-sm font-medium transition-colors border-b-2 ${
            activeTab === "services"
              ? "border-blue-600 text-blue-700"
              : "border-transparent text-gray-500"
          }`}
        >
          Layanan
        </button>
        <button
          onClick={() => setActiveTab("cart")}
          className={`flex-1 py-3 text-sm font-medium transition-colors border-b-2 relative ${
            activeTab === "cart"
              ? "border-blue-600 text-blue-700"
              : "border-transparent text-gray-500"
          }`}
        >
          Keranjang
          {cart.length > 0 && (
            <span className="ml-1.5 inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-600 text-white text-xs font-bold">
              {cart.length}
            </span>
          )}
        </button>
      </div>

      {/* Main panels */}
      <div className="flex flex-1 overflow-hidden">
        {/* LEFT — Service Selector */}
        <div
          className={`
            w-full lg:w-[55%] border-r border-gray-200 flex flex-col bg-white
            ${activeTab === "services" ? "flex" : "hidden lg:flex"}
          `}
        >
          <div className="px-6 py-4 border-b border-gray-100 shrink-0">
            <h1 className="text-lg font-bold text-gray-900">POS Kasir</h1>
            <p className="text-xs text-gray-400">Pilih layanan untuk ditambahkan ke order</p>
          </div>
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {servicesLoading ? (
              <div className="flex items-center justify-center py-16 text-gray-400 gap-2">
                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                <span className="text-sm">Memuat layanan...</span>
              </div>
            ) : services.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                <svg className="w-10 h-10 mb-2 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                    d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                </svg>
                <p className="text-sm font-medium text-gray-500">Belum ada layanan aktif</p>
              </div>
            ) : (
              <ServiceSelector services={services} onAdd={addToCart} />
            )}
          </div>
        </div>

        {/* RIGHT — Cart + Checkout */}
        <div
          className={`
            w-full lg:flex-1 flex flex-col bg-gray-50
            ${activeTab === "cart" ? "flex" : "hidden lg:flex"}
          `}
        >
          {/* Customer Info */}
          <div className="px-5 py-4 bg-white border-b border-gray-200 space-y-3 shrink-0">
            <h2 className="text-sm font-semibold text-gray-700">Info Pelanggan</h2>
            <div className="grid grid-cols-2 gap-3">
              <Input
                placeholder="Nama pelanggan *"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  setErrors((p) => ({ ...p, customerName: "" }));
                }}
                error={errors.customerName}
              />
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
          <div className="flex-1 overflow-y-auto px-5 py-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-gray-700">
                Order ({cart.length} item)
              </h2>
              {cart.length > 0 && (
                <button
                  onClick={() => setCart([])}
                  className="text-xs text-red-500 hover:text-red-700 hover:underline transition-colors"
                >
                  Hapus Semua
                </button>
              )}
            </div>
            {errors.cart && (
              <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-3">
                <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {errors.cart}
              </div>
            )}
            <Cart items={cart} onUpdateQty={updateQty} onRemove={removeItem} />
          </div>

          {/* Checkout Panel */}
          <div className="bg-white border-t border-gray-200 px-5 py-4 space-y-3 shrink-0">
            {/* Voucher */}
            <div className="flex gap-2">
              <input
                placeholder="Kode voucher (opsional)"
                value={voucherCode}
                onChange={(e) => {
                  setVoucherCode(e.target.value);
                  setVoucherInfo(null);
                }}
                className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={checkVoucher}
                disabled={!voucherCode}
              >
                Cek
              </Button>
              {voucherInfo && (
                <button
                  onClick={clearVoucher}
                  className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                  title="Hapus voucher"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
            {voucherInfo && (
              <div className={`flex items-center gap-1.5 text-xs font-medium ${voucherInfo.valid ? "text-green-600" : "text-red-500"}`}>
                {voucherInfo.valid ? (
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                )}
                {voucherInfo.valid
                  ? `Voucher valid — diskon ${voucherInfo.discountPct}%`
                  : voucherInfo.message}
              </div>
            )}

            {/* Payment method */}
            <div className="flex gap-1.5">
              {paymentOptions.map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => setPaymentMethod(opt.key)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium border-2 transition-colors ${
                    paymentMethod === opt.key
                      ? opt.activeClass
                      : "border-gray-200 text-gray-500 hover:border-gray-300"
                  }`}
                >
                  {opt.icon}
                  {opt.label}
                </button>
              ))}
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
              <div className="flex justify-between text-base font-bold text-gray-900 pt-1.5 border-t border-gray-100">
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
              {paymentMethod === "QRIS"
                ? "Tampilkan QRIS"
                : paymentMethod === "PIUTANG"
                ? "Buat Order (Piutang)"
                : "Proses Pembayaran"}
            </Button>
          </div>
        </div>
      </div>

      {showQrisModal && (
        <QrisModal
          totalAmount={total}
          onConfirm={handleQrisConfirm}
          onCancel={() => setShowQrisModal(false)}
          loading={qrisLoading}
        />
      )}

      {completedOrder && (
        <OrderSuccessModal order={completedOrder} onClose={resetForm} />
      )}
    </div>
  );
}
