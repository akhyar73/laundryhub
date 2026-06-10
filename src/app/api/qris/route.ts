import { NextResponse } from "next/server";
import { requireSession } from "@/lib/get-session";

export async function GET() {
  const { error } = await requireSession();
  if (error) return error;

  const qrisString = process.env.QRIS_STRING;
  const merchantName = process.env.QRIS_MERCHANT_NAME ?? "LaundryHub";

  if (!qrisString) {
    return NextResponse.json(
      { error: "QRIS belum dikonfigurasi. Isi QRIS_STRING di file .env" },
      { status: 503 }
    );
  }

  return NextResponse.json({ qrisString, merchantName });
}
