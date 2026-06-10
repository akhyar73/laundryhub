"use client";

import { Button } from "@/components/ui/button";

interface DateRange { from: string; to: string }

interface DateRangeFilterProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  onApply: () => void;
  loading?: boolean;
}

const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

const presets = [
  { label: "Hari Ini", from: () => today(), to: () => today() },
  { label: "7 Hari", from: () => daysAgo(6), to: () => today() },
  { label: "30 Hari", from: () => daysAgo(29), to: () => today() },
  {
    label: "Bulan Ini",
    from: () => new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
    to: () => today(),
  },
  {
    label: "Tahun Ini",
    from: () => new Date(new Date().getFullYear(), 0, 1).toISOString().slice(0, 10),
    to: () => today(),
  },
];

export function DateRangeFilter({ value, onChange, onApply, loading }: DateRangeFilterProps) {
  const isPresetActive = (p: typeof presets[0]) => value.from === p.from() && value.to === p.to();

  const applyPreset = (p: typeof presets[0]) => {
    onChange({ from: p.from(), to: p.to() });
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap gap-3 items-end">
        {/* Preset buttons */}
        <div className="flex flex-wrap gap-1.5">
          {presets.map((p) => (
            <button
              key={p.label}
              onClick={() => applyPreset(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                isPresetActive(p)
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="w-px h-8 bg-gray-200 hidden sm:block" />

        {/* Custom range */}
        <div className="flex items-center gap-2">
          <div className="flex flex-col gap-0.5">
            <label className="text-xs text-gray-400">Dari</label>
            <input
              type="date"
              value={value.from}
              max={value.to}
              onChange={(e) => onChange({ ...value, from: e.target.value })}
              className="text-sm border border-gray-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <span className="text-gray-400 text-sm mt-4">—</span>
          <div className="flex flex-col gap-0.5">
            <label className="text-xs text-gray-400">Sampai</label>
            <input
              type="date"
              value={value.to}
              min={value.from}
              max={today()}
              onChange={(e) => onChange({ ...value, to: e.target.value })}
              className="text-sm border border-gray-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <Button variant="primary" onClick={onApply} loading={loading} size="md">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          Tampilkan
        </Button>
      </div>
    </div>
  );
}
