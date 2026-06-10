import type { OrderStatus, PaymentStatus, Role, ServiceType, VoucherStatus } from "@prisma/client";

export type { OrderStatus, PaymentStatus, Role, ServiceType, VoucherStatus };

export interface DashboardStats {
  totalRevenue: number;
  totalPiutang: number;
  totalOrders: number;
  activeOrders: number;
  revenueThisMonth: number;
  ordersThisMonth: number;
}

export interface MonthlyChartData {
  month: string;
  omset: number;
  piutang: number;
  orders: number;
}

export interface ServiceWithStats {
  id: number;
  name: string;
  type: ServiceType;
  price: number;
  unit: string;
  description: string | null;
  isActive: boolean;
  _count: { orderItems: number };
}

export interface OrderWithItems {
  id: number;
  orderCode: string;
  customerName: string;
  customerPhone: string | null;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  paidAmount: number;
  notes: string | null;
  createdAt: Date;
  pickupAt: Date | null;
  items: {
    id: number;
    serviceName: string;
    serviceType: ServiceType;
    snapshotPrice: number;
    quantity: number;
    subtotal: number;
  }[];
  voucher: { code: string; description: string } | null;
}
