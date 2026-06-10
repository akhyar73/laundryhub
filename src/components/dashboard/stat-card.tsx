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
  const displayValue = isCurrency && typeof value === "number"
    ? formatRupiah(value)
    : value;

  return (
    <div className={cn("rounded-xl border border-gray-200 bg-white p-6 shadow-sm", className)}>
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-sm text-gray-500 font-medium">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{displayValue}</p>
          {typeof change !== "undefined" && (
            <p className={cn("text-xs font-medium flex items-center gap-1",
              change >= 0 ? "text-green-600" : "text-red-600"
            )}>
              <span>{change >= 0 ? "▲" : "▼"}</span>
              {Math.abs(change)}% vs bulan lalu
            </p>
          )}
        </div>
        <div className={cn("p-3 rounded-lg", iconBg)}>
          {icon}
        </div>
      </div>
    </div>
  );
}
