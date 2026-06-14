import { cn, formatRupiah } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: number | string;
  isCurrency?: boolean;
  change?: number;
  icon: React.ReactNode;
  iconBg: string;
  className?: string;
}

export function StatCard({
  title,
  value,
  isCurrency = false,
  change,
  icon,
  iconBg,
  className,
}: StatCardProps) {
  const displayValue =
    isCurrency && typeof value === "number" ? formatRupiah(value) : value;

  return (
    <div
      className={cn(
        "rounded-xl border border-gray-200 bg-white p-5 shadow-sm",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0 flex-1">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide truncate">
            {title}
          </p>
          <p className="text-2xl font-bold text-gray-900 truncate">{displayValue}</p>
          {typeof change !== "undefined" && (
            <p
              className={cn(
                "text-xs font-medium flex items-center gap-1",
                change >= 0 ? "text-green-600" : "text-red-600"
              )}
            >
              {change >= 0 ? (
                <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                </svg>
              ) : (
                <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                </svg>
              )}
              {Math.abs(change)}% vs bulan lalu
            </p>
          )}
        </div>
        <div className={cn("p-3 rounded-xl shrink-0", iconBg)}>{icon}</div>
      </div>
    </div>
  );
}
