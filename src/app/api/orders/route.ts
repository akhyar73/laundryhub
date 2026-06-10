import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateOrderCode, generateVoucherCode } from "@/lib/utils";
import { requireSession } from "@/lib/get-session";

interface OrderItemInput {
  serviceId: number;
  quantity: number;
}

interface CreateOrderBody {
  customerName: string;
  customerPhone?: string;
  customerId?: number;
  notes?: string;
  pickupAt?: string;
  paymentStatus: "LUNAS" | "PIUTANG";
  voucherCode?: string;
  items: OrderItemInput[];
  createdById: number;
}

export async function GET(req: NextRequest) {
  const { error } = await requireSession();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = 20;

  try {
    const where = status ? { orderStatus: status as any } : {};
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: { items: true, voucher: true },
      }),
      prisma.order.count({ where }),
    ]);
    return NextResponse.json({ orders, total, page });
  } catch {
    return NextResponse.json({ error: "Gagal memuat order" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body: CreateOrderBody = await req.json();
    const { customerName, customerPhone, customerId, notes, pickupAt,
            paymentStatus, voucherCode, items, createdById } = body;

    if (!customerName || !items?.length || !paymentStatus) {
      return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });
    }

    // Ambil semua service sekaligus untuk snapshot harga
    const serviceIds = items.map((i) => i.serviceId);
    const services = await prisma.service.findMany({
      where: { id: { in: serviceIds }, isActive: true },
    });

    if (services.length !== serviceIds.length) {
      return NextResponse.json({ error: "Salah satu layanan tidak tersedia" }, { status: 400 });
    }

    const serviceMap = new Map(services.map((s) => [s.id, s]));

    // Validasi voucher jika ada
    let voucher = null;
    if (voucherCode) {
      voucher = await prisma.voucher.findFirst({
        where: { code: voucherCode, status: "ACTIVE" },
      });
      if (!voucher) {
        return NextResponse.json({ error: "Kode voucher tidak valid atau sudah digunakan" }, { status: 400 });
      }
    }

    // Hitung total & build order items
    let rawTotal = 0;
    const orderItems = items.map((item) => {
      const svc = serviceMap.get(item.serviceId)!;
      const subtotal = svc.price * item.quantity;
      rawTotal += subtotal;
      return {
        serviceId: svc.id,
        serviceName: svc.name,
        serviceType: svc.type,
        snapshotPrice: svc.price, // ← harga dibekukan saat ini
        quantity: item.quantity,
        subtotal,
      };
    });

    // Terapkan diskon voucher
    let totalAmount = rawTotal;
    if (voucher?.discountPct) {
      totalAmount = rawTotal * (1 - voucher.discountPct / 100);
    }

    const orderCode = generateOrderCode();
    const paidAmount = paymentStatus === "LUNAS" ? totalAmount : 0;

    // Transaksi DB: buat order + loyalty check + tandai voucher
    let loyaltyVoucher: { code: string; description: string; expiresAt: string } | null = null;

    const order = await prisma.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          orderCode,
          customerName,
          customerPhone,
          customerId,
          notes,
          pickupAt: pickupAt ? new Date(pickupAt) : null,
          paymentStatus,
          orderStatus: "PENDING",
          totalAmount,
          paidAmount,
          voucherId: voucher?.id,
          createdById,
          items: { create: orderItems },
        },
        include: { items: true, voucher: true },
      });

      // Loyalty: akumulasi kg untuk layanan KILOAN
      if (customerId) {
        const kiloanKg = orderItems
          .filter((i) => i.serviceType === "KILOAN")
          .reduce((sum, i) => sum + i.quantity, 0);

        if (kiloanKg > 0) {
          const user = await tx.user.update({
            where: { id: customerId },
            data: { accumulatedKg: { increment: kiloanKg } },
          });

          // Auto-buat voucher gratis 5kg jika >= 50kg
          if (user.accumulatedKg >= 50) {
            const newVoucherCode = generateVoucherCode(customerId);
            const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
            await tx.voucher.create({
              data: {
                code: newVoucherCode,
                userId: customerId,
                description: "Gratis 5kg (Loyalty Reward)",
                discountKg: 5,
                status: "ACTIVE",
                expiresAt,
              },
            });
            // Simpan info untuk response
            loyaltyVoucher = {
              code: newVoucherCode,
              description: "Gratis cuci 5kg",
              expiresAt: expiresAt.toISOString(),
            };
            // Reset akumulasi setelah reward
            await tx.user.update({
              where: { id: customerId },
              data: { accumulatedKg: { decrement: 50 } },
            });
          }
        }
      }

      // Tandai voucher sudah dipakai
      if (voucher) {
        await tx.voucher.update({
          where: { id: voucher.id },
          data: { status: "USED" },
        });
      }

      return newOrder;
    });

    return NextResponse.json({
      ...order,
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
      pickupAt: order.pickupAt?.toISOString() ?? null,
      loyaltyVoucher,
    }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/orders]", err);
    return NextResponse.json({ error: "Gagal membuat order" }, { status: 500 });
  }
}
