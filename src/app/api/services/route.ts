import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/get-session";

export async function GET(req: NextRequest) {
  const admin = new URL(req.url).searchParams.get("admin") === "true";
  try {
    const services = await prisma.service.findMany({
      where: admin ? undefined : { isActive: true },
      orderBy: [{ type: "asc" }, { name: "asc" }],
      include: { _count: { select: { orderItems: true } } },
    });
    return NextResponse.json(services);
  } catch {
    return NextResponse.json({ error: "Gagal memuat layanan" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    const body = await req.json();
    const { name, type, price, unit, description } = body;

    if (!name?.trim() || !type || !price || !unit?.trim()) {
      return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });
    }

    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      return NextResponse.json({ error: "Harga tidak valid" }, { status: 400 });
    }

    const validTypes = ["KILOAN", "SATUAN", "EXPRESS"];
    if (!validTypes.includes(type)) {
      return NextResponse.json({ error: "Tipe layanan tidak valid" }, { status: 400 });
    }

    const service = await prisma.service.create({
      data: {
        name: name.trim(),
        type,
        price: priceNum,
        unit: unit.trim(),
        description: description?.trim() || null,
        isActive: true,
      },
    });

    return NextResponse.json(service, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Gagal membuat layanan" }, { status: 500 });
  }
}
