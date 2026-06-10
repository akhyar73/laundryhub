import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const code = new URL(req.url).searchParams.get("code");
  if (!code) return NextResponse.json({ error: "Kode diperlukan" }, { status: 400 });

  const voucher = await prisma.voucher.findFirst({
    where: { code, status: "ACTIVE" },
  });

  if (!voucher) {
    return NextResponse.json({ valid: false, message: "Voucher tidak ditemukan atau sudah digunakan" });
  }

  if (voucher.expiresAt && voucher.expiresAt < new Date()) {
    return NextResponse.json({ valid: false, message: "Voucher sudah kadaluarsa" });
  }

  return NextResponse.json({ valid: true, voucher });
}
