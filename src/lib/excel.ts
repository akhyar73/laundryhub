import * as XLSX from "xlsx";
import { formatRupiah } from "./utils";

interface ReportOrder {
  orderCode: string;
  customerName: string;
  customerPhone: string | null;
  orderStatus: string;
  paymentStatus: string;
  totalAmount: number;
  paidAmount: number;
  createdAt: string;
  pickupAt: string | null;
  items: { serviceName: string; serviceType: string; snapshotPrice: number; quantity: number; subtotal: number }[];
}

interface MonthlySummary {
  month: string;
  omset: number;
  piutang: number;
  orders: number;
}

interface ReportStats {
  totalOmset: number;
  totalPiutang: number;
  totalOrders: number;
  totalLunas: number;
  totalKg: number;
  dateFrom: string;
  dateTo: string;
}

export function exportReportToExcel(
  stats: ReportStats,
  orders: ReportOrder[],
  monthly: MonthlySummary[],
  filename = "laporan-laundryhub"
) {
  const wb = XLSX.utils.book_new();

  // ─── Sheet 1: Ringkasan ────────────────────────────────────
  const summaryRows = [
    ["LAPORAN LAUNDRYHUB"],
    [`Periode: ${stats.dateFrom} s/d ${stats.dateTo}`],
    ["Generated:", new Date().toLocaleString("id-ID")],
    [],
    ["RINGKASAN"],
    ["Keterangan", "Nilai"],
    ["Total Omset (Terbayar)", formatRupiah(stats.totalOmset)],
    ["Total Piutang (Belum Dibayar)", formatRupiah(stats.totalPiutang)],
    ["Total Order", stats.totalOrders],
    ["Order Lunas", stats.totalLunas],
    ["Order Piutang", stats.totalOrders - stats.totalLunas],
    ["Total Kg (Kiloan)", `${stats.totalKg.toFixed(1)} kg`],
    [],
    ["REKAP PER BULAN"],
    ["Bulan", "Omset", "Piutang", "Jumlah Order"],
    ...monthly.map((m) => [m.month, formatRupiah(m.omset), formatRupiah(m.piutang), m.orders]),
  ];

  const ws1 = XLSX.utils.aoa_to_sheet(summaryRows);

  // Style: lebar kolom
  ws1["!cols"] = [{ wch: 32 }, { wch: 22 }, { wch: 22 }, { wch: 16 }];

  XLSX.utils.book_append_sheet(wb, ws1, "Ringkasan");

  // ─── Sheet 2: Detail Transaksi ────────────────────────────
  const detailHeader = [
    "Kode Order",
    "Pelanggan",
    "No. HP",
    "Layanan",
    "Qty",
    "Harga Satuan",
    "Subtotal",
    "Total Order",
    "Status Order",
    "Status Bayar",
    "Tanggal",
    "Est. Selesai",
  ];

  const detailRows: (string | number)[][] = [detailHeader];

  for (const order of orders) {
    const dateStr = new Date(order.createdAt).toLocaleDateString("id-ID", {
      day: "2-digit", month: "2-digit", year: "numeric",
    });
    const pickupStr = order.pickupAt
      ? new Date(order.pickupAt).toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" })
      : "-";

    if (order.items.length === 0) {
      detailRows.push([
        order.orderCode, order.customerName, order.customerPhone ?? "-",
        "-", "-", "-", "-",
        order.totalAmount, order.orderStatus, order.paymentStatus,
        dateStr, pickupStr,
      ]);
    } else {
      order.items.forEach((item, idx) => {
        detailRows.push([
          idx === 0 ? order.orderCode : "",
          idx === 0 ? order.customerName : "",
          idx === 0 ? (order.customerPhone ?? "-") : "",
          item.serviceName,
          item.quantity,
          item.snapshotPrice,
          item.subtotal,
          idx === 0 ? order.totalAmount : "",
          idx === 0 ? order.orderStatus : "",
          idx === 0 ? order.paymentStatus : "",
          idx === 0 ? dateStr : "",
          idx === 0 ? pickupStr : "",
        ]);
      });
    }
  }

  const ws2 = XLSX.utils.aoa_to_sheet(detailRows);
  ws2["!cols"] = [
    { wch: 20 }, { wch: 22 }, { wch: 16 }, { wch: 28 },
    { wch: 8 }, { wch: 14 }, { wch: 14 }, { wch: 14 },
    { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 14 },
  ];

  XLSX.utils.book_append_sheet(wb, ws2, "Detail Transaksi");

  // Download
  XLSX.writeFile(wb, `${filename}-${new Date().toISOString().slice(0, 10)}.xlsx`);
}
