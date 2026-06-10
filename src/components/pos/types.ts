export interface ServiceOption {
  id: number;
  name: string;
  type: "KILOAN" | "SATUAN" | "EXPRESS";
  price: number;
  unit: string;
}

export interface CartItem {
  serviceId: number;
  serviceName: string;
  serviceType: "KILOAN" | "SATUAN" | "EXPRESS";
  snapshotPrice: number;
  unit: string;
  quantity: number;
  subtotal: number;
}

export interface CompletedOrder {
  id: number;
  orderCode: string;
  customerName: string;
  customerPhone?: string | null;
  totalAmount: number;
  paidAmount: number;
  paymentStatus: "LUNAS" | "PIUTANG";
  orderStatus: string;
  notes?: string | null;
  pickupAt?: string | null;
  createdAt: string;
  voucherId?: number | null;
  items: {
    serviceName: string;
    serviceType: string;
    snapshotPrice: number;
    quantity: number;
    subtotal: number;
  }[];
  voucher?: { code: string } | null;
  loyaltyVoucher?: {
    code: string;
    description: string;
    expiresAt: string;
  } | null;
}
