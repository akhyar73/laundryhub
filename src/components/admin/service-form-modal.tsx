"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type ServiceType = "KILOAN" | "SATUAN" | "EXPRESS";

interface ServiceFormData {
  name: string;
  type: ServiceType;
  price: string;
  unit: string;
  description: string;
}

interface Service {
  id: number;
  name: string;
  type: ServiceType;
  price: number;
  unit: string;
  description: string | null;
  isActive: boolean;
}

interface ServiceFormModalProps {
  service: Service | null;
  onClose: () => void;
  onSave: (data: ServiceFormData, id?: number) => Promise<void>;
}

const typeOptions: { value: ServiceType; label: string; defaultUnit: string }[] = [
  { value: "KILOAN", label: "Kiloan (per kg)", defaultUnit: "kg" },
  { value: "SATUAN", label: "Satuan (per pcs)", defaultUnit: "pcs" },
  { value: "EXPRESS", label: "Express (per kg, cepat)", defaultUnit: "kg" },
];

const typeBadge: Record<ServiceType, string> = {
  KILOAN: "bg-blue-100 text-blue-700",
  SATUAN: "bg-purple-100 text-purple-700",
  EXPRESS: "bg-orange-100 text-orange-700",
};

export function ServiceFormModal({ service, onClose, onSave }: ServiceFormModalProps) {
  const isEdit = !!service;
  const [form, setForm] = useState<ServiceFormData>({
    name: "",
    type: "KILOAN",
    price: "",
    unit: "kg",
    description: "",
  });
  const [errors, setErrors] = useState<Partial<ServiceFormData>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (service) {
      setForm({
        name: service.name,
        type: service.type,
        price: service.price.toString(),
        unit: service.unit,
        description: service.description ?? "",
      });
    }
  }, [service]);

  const set = (key: keyof ServiceFormData, val: string) => {
    setForm((p) => ({ ...p, [key]: val }));
    setErrors((p) => ({ ...p, [key]: undefined }));
  };

  const onTypeChange = (type: ServiceType) => {
    const opt = typeOptions.find((o) => o.value === type)!;
    setForm((p) => ({ ...p, type, unit: p.unit || opt.defaultUnit }));
  };

  const validate = () => {
    const e: Partial<ServiceFormData> = {};
    if (!form.name.trim()) e.name = "Nama layanan wajib diisi";
    if (!form.price || parseFloat(form.price) <= 0) e.price = "Harga harus lebih dari 0";
    if (!form.unit.trim()) e.unit = "Satuan wajib diisi";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await onSave(form, service?.id);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">
            {isEdit ? "Edit Layanan" : "Tambah Layanan Baru"}
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Form */}
        <div className="p-6 space-y-4">
          <Input
            label="Nama Layanan *"
            placeholder="cth: Cuci Kiloan Regular"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            error={errors.name}
          />

          {/* Tipe */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Tipe Layanan *</label>
            <div className="grid grid-cols-3 gap-2">
              {typeOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onTypeChange(opt.value)}
                  className={`py-2 px-3 rounded-lg border-2 text-sm font-medium transition-colors ${
                    form.type === opt.value
                      ? `border-current ${typeBadge[opt.value]}`
                      : "border-gray-200 text-gray-500 hover:border-gray-300"
                  }`}
                >
                  {opt.label.split(" ")[0]}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400">
              {typeOptions.find((o) => o.value === form.type)?.label}
              {form.type === "KILOAN" && " — menambah poin loyalty pelanggan"}
            </p>
          </div>

          {/* Harga + Satuan */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">Harga *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">Rp</span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  placeholder="7000"
                  value={form.price}
                  onChange={(e) => set("price", e.target.value)}
                  className={`w-full pl-10 pr-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.price ? "border-red-400" : "border-gray-300"
                  }`}
                />
              </div>
              {errors.price && <p className="text-xs text-red-500">{errors.price}</p>}
              {form.price && (
                <p className="text-xs text-gray-400">
                  {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(parseFloat(form.price) || 0)}
                </p>
              )}
            </div>

            <Input
              label="Satuan *"
              placeholder="kg / pcs / pasang"
              value={form.unit}
              onChange={(e) => set("unit", e.target.value)}
              error={errors.unit}
            />
          </div>

          {/* Deskripsi */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Deskripsi <span className="text-gray-400 font-normal">(opsional)</span></label>
            <textarea
              placeholder="cth: Cuci + kering, estimasi 2-3 hari"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={2}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Batal
          </Button>
          <Button variant="primary" onClick={handleSubmit} loading={saving} className="flex-1">
            {isEdit ? "Simpan Perubahan" : "Tambah Layanan"}
          </Button>
        </div>
      </div>
    </div>
  );
}
