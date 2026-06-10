import { Badge } from "@/components/ui/badge";
import { formatRupiah } from "@/lib/utils";
import type { OrderStatus, PaymentStatus } from "@/types";

interface RecentOrder {
  id: number;
  orderCode: string;
  customerName: string;
  totalAmount: number;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
}

interface RecentOrdersProps {
  orders: RecentOrder[];
}

const orderStatusMap: Record<OrderStatus, { label: string; variant: "default" | "info" | "success" | "warning" | "danger" }> = {
  PENDING: { label: "Menunggu", variant: "warning" },
  PROCESSING: { label: "Proses", variant: "info" },
  DONE: { label: "Selesai", variant: "success" },
  CANCELLED: { label: "Batal", variant: "danger" },
};

const paymentStatusMap: Record<PaymentStatus, { label: string; variant: "success" | "danger" }> = {
  LUNAS: { label: "Lunas", variant: "success" },
  PIUTANG: { label: "Piutang", variant: "danger" },
};

export function RecentOrders({ orders }: RecentOrdersProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="px-6 py-4 border-b border-gray-100">
        <h3 className="text-base font-semibold text-gray-900">Transaksi Terbaru</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Kode</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Pelanggan</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Total</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Status Order</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Pembayaran</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">Tanggal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-gray-400">
                  Belum ada transaksi
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const statusInfo = orderStatusMap[order.orderStatus];
                const paymentInfo = paymentStatusMap[order.paymentStatus];
                return (
                  <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-3 font-mono text-xs text-blue-600">{order.orderCode}</td>
                    <td className="px-6 py-3 text-gray-900">{order.customerName}</td>
                    <td className="px-6 py-3 font-semibold text-gray-900">{formatRupiah(order.totalAmount)}</td>
                    <td className="px-6 py-3">
                      <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                    </td>
                    <td className="px-6 py-3">
                      <Badge variant={paymentInfo.variant}>{paymentInfo.label}</Badge>
                    </td>
                    <td className="px-6 py-3 text-gray-500">
                      {new Date(order.createdAt).toLocaleDateString("id-ID", {
                        day: "2-digit", month: "short", year: "numeric"
                      })}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
