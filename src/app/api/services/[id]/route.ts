import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/get-session";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { id } = await params;
  const serviceId = parseInt(id);
  if (isNaN(serviceId)) {
    return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
  }

  try {
    const body = await req.json();

    // Toggle isActive (soft delete)
    if ("isActive" in body && Object.keys(body).length === 1) {
      const service = await prisma.service.update({
        where: { id: serviceId },
        data: { isActive: body.isActive },
      });
      return NextResponse.json(service);
    }

    // Full update (hanya ADMIN boleh ubah harga)
    const { name, type, price, unit, description } = body;

    if (!name?.trim() || !type || price === undefined || !unit?.trim()) {
      return NextResponse.json({ error: "Data tidak lengkap" }, { status: 400 });
    }

    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      return NextResponse.json({ error: "Harga tidak valid" }, { status: 400 });
    }

    const validTypes = ["KILOAN", "SATUAN", "EXPRESS"];
    if (!validTypes.includes(type)) {
      return NextResponse.json({ error: "Tipe tidak valid" }, { status: 400 });
    }

    const service = await prisma.service.update({
      where: { id: serviceId },
      data: {
        name: name.trim(),
        type,
        price: priceNum,
        unit: unit.trim(),
        description: description?.trim() || null,
      },
    });

    return NextResponse.json(service);
  } catch (err: any) {
    if (err.code === "P2025") {
      return NextResponse.json({ error: "Layanan tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ error: "Gagal mengupdate layanan" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const { error: authError } = await requireAdmin();
  if (authError) return authError;

  const { id } = await params;
  const serviceId = parseInt(id);
  if (isNaN(serviceId)) {
    return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
  }

  try {
    // Cek apakah layanan pernah dipakai di order
    const usageCount = await prisma.orderItem.count({
      where: { serviceId },
    });

    if (usageCount > 0) {
      // Ada riwayat — soft delete saja
      await prisma.service.update({
        where: { id: serviceId },
        data: { isActive: false },
      });
      return NextResponse.json({ deleted: false, deactivated: true, message: "Layanan dinonaktifkan karena memiliki riwayat transaksi" });
    }

    // Belum pernah dipakai — boleh hard delete
    await prisma.service.delete({ where: { id: serviceId } });
    return NextResponse.json({ deleted: true });
  } catch (err: any) {
    if (err.code === "P2025") {
      return NextResponse.json({ error: "Layanan tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ error: "Gagal menghapus layanan" }, { status: 500 });
  }
}
