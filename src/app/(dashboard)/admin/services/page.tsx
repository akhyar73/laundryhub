"use client";

import { useCallback, useEffect, useState } from "react";
import { ServiceFormModal } from "@/components/admin/service-form-modal";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatRupiah } from "@/lib/utils";

type ServiceType = "KILOAN" | "SATUAN" | "EXPRESS";

interface Service {
  id: number;
  name: string;
  type: ServiceType;
  price: number;
  unit: string;
  description: string | null;
  isActive: boolean;
  _count: { orderItems: number };
}

const typeLabel: Record<ServiceType, string> = {
  KILOAN: "Kiloan",
  SATUAN: "Satuan",
  EXPRESS: "Express",
};

const typeBadgeVariant: Record<ServiceType, "info" | "default" | "warning"> = {
  KILOAN: "info",
  SATUAN: "default",
  EXPRESS: "warning",
};

type FilterTab = "all" | "active" | "inactive";

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Service | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<Service | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<Service | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/services?admin=true");
      const data = await res.json();
      setServices(data);
    } catch {
      showToast("Gagal memuat data layanan", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchServices(); }, [fetchServices]);

  const filtered = services.filter((s) => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase());
    const matchTab =
      filterTab === "all" ? true :
      filterTab === "active" ? s.isActive :
      !s.isActive;
    return matchSearch && matchTab;
  });

  const counts = {
    all: services.length,
    active: services.filter((s) => s.isActive).length,
    inactive: services.filter((s) => !s.isActive).length,
  };

  // Save (add or edit)
  const handleSave = async (data: any, id?: number) => {
    const url = id ? `/api/services/${id}` : "/api/services";
    const method = id ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      showToast(err.error ?? "Gagal menyimpan", "error");
      return;
    }
    showToast(id ? "Layanan berhasil diperbarui" : "Layanan berhasil ditambahkan");
    setShowForm(false);
    setEditTarget(null);
    fetchServices();
  };

  // Toggle active
  const handleToggle = async () => {
    if (!confirmToggle) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/services/${confirmToggle.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !confirmToggle.isActive }),
      });
      if (!res.ok) throw new Error();
      showToast(confirmToggle.isActive ? "Layanan dinonaktifkan" : "Layanan diaktifkan kembali");
      fetchServices();
    } catch {
      showToast("Gagal mengubah status", "error");
    } finally {
      setActionLoading(false);
      setConfirmToggle(null);
    }
  };

  // Delete
  const handleDelete = async () => {
    if (!confirmDelete) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/services/${confirmDelete.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showToast(data.deactivated ? data.message : "Layanan berhasil dihapus");
      fetchServices();
    } catch (e: any) {
      showToast(e.message ?? "Gagal menghapus", "error");
    } finally {
      setActionLoading(false);
      setConfirmDelete(null);
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium text-white transition-all ${
          toast.type === "success" ? "bg-green-600" : "bg-red-600"
        }`}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manajemen Layanan</h1>
          <p className="text-sm text-gray-500 mt-1">Kelola daftar harga dan jenis layanan laundry</p>
        </div>
        <Button
          variant="primary"
          onClick={() => { setEditTarget(null); setShowForm(true); }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Tambah Layanan
        </Button>
      </div>

      {/* Filter + Search */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        {/* Tabs */}
        <div className="flex bg-gray-100 rounded-lg p-1 gap-1">
          {(["all", "active", "inactive"] as FilterTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilterTab(tab)}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                filterTab === tab
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {tab === "all" ? "Semua" : tab === "active" ? "Aktif" : "Nonaktif"}
              <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                filterTab === tab ? "bg-blue-100 text-blue-700" : "bg-gray-200 text-gray-500"
              }`}>
                {counts[tab]}
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative flex-1 max-w-xs">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            placeholder="Cari layanan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Layanan</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Tipe</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Harga</th>
              <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Transaksi</th>
              <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
              <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                  <div className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Memuat data...
                  </div>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                  {search ? `Tidak ada layanan dengan kata kunci "${search}"` : "Belum ada layanan"}
                </td>
              </tr>
            ) : (
              filtered.map((svc) => (
                <tr key={svc.id} className={`hover:bg-gray-50 transition-colors ${!svc.isActive ? "opacity-60" : ""}`}>
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-900">{svc.name}</div>
                    {svc.description && (
                      <div className="text-xs text-gray-400 mt-0.5 truncate max-w-xs">{svc.description}</div>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <Badge variant={typeBadgeVariant[svc.type]}>{typeLabel[svc.type]}</Badge>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <span className="font-semibold text-gray-900">{formatRupiah(svc.price)}</span>
                    <span className="text-gray-400 text-xs">/{svc.unit}</span>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <span className="text-gray-600">{svc._count.orderItems}x</span>
                  </td>
                  <td className="px-4 py-4 text-center">
                    <Badge variant={svc.isActive ? "success" : "danger"}>
                      {svc.isActive ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center justify-center gap-2">
                      {/* Edit */}
                      <button
                        onClick={() => { setEditTarget(svc); setShowForm(true); }}
                        title="Edit"
                        className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>

                      {/* Toggle Active */}
                      <button
                        onClick={() => setConfirmToggle(svc)}
                        title={svc.isActive ? "Nonaktifkan" : "Aktifkan"}
                        className={`p-1.5 rounded-md transition-colors ${
                          svc.isActive
                            ? "text-gray-400 hover:text-amber-600 hover:bg-amber-50"
                            : "text-gray-400 hover:text-green-600 hover:bg-green-50"
                        }`}
                      >
                        {svc.isActive ? (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        )}
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => setConfirmDelete(svc)}
                        title="Hapus"
                        className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Table footer */}
        {!loading && filtered.length > 0 && (
          <div className="px-6 py-3 border-t border-gray-100 bg-gray-50 text-xs text-gray-400">
            Menampilkan {filtered.length} dari {services.length} layanan
          </div>
        )}
      </div>

      {/* Modals */}
      {showForm && (
        <ServiceFormModal
          service={editTarget}
          onClose={() => { setShowForm(false); setEditTarget(null); }}
          onSave={handleSave}
        />
      )}

      {confirmToggle && (
        <ConfirmDialog
          title={confirmToggle.isActive ? "Nonaktifkan Layanan?" : "Aktifkan Layanan?"}
          message={
            confirmToggle.isActive
              ? `"${confirmToggle.name}" tidak akan muncul di POS kasir setelah dinonaktifkan.`
              : `"${confirmToggle.name}" akan kembali tersedia di POS kasir.`
          }
          confirmLabel={confirmToggle.isActive ? "Ya, Nonaktifkan" : "Ya, Aktifkan"}
          confirmVariant={confirmToggle.isActive ? "danger" : "primary"}
          onConfirm={handleToggle}
          onCancel={() => setConfirmToggle(null)}
          loading={actionLoading}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="Hapus Layanan?"
          message={
            confirmDelete._count.orderItems > 0
              ? `"${confirmDelete.name}" memiliki ${confirmDelete._count.orderItems} riwayat transaksi. Layanan akan dinonaktifkan, bukan dihapus permanen.`
              : `"${confirmDelete.name}" akan dihapus secara permanen. Tindakan ini tidak bisa dibatalkan.`
          }
          confirmLabel={confirmDelete._count.orderItems > 0 ? "Nonaktifkan" : "Hapus Permanen"}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(null)}
          loading={actionLoading}
        />
      )}
    </div>
  );
}
