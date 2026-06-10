const STEPS = [
  { key: "PENDING",    label: "Menunggu",  short: "Antri" },
  { key: "PROCESSING", label: "Diproses",  short: "Proses" },
  { key: "DONE",       label: "Selesai",   short: "Selesai" },
] as const;

type OrderStatus = "PENDING" | "PROCESSING" | "DONE" | "CANCELLED";

interface StatusStepperProps {
  status: OrderStatus;
}

export function StatusStepper({ status }: StatusStepperProps) {
  if (status === "CANCELLED") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-600 text-xs font-medium">
        <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
        Dibatalkan
      </span>
    );
  }

  const currentIdx = STEPS.findIndex((s) => s.key === status);

  return (
    <div className="flex items-center gap-1">
      {STEPS.map((step, idx) => {
        const done = idx < currentIdx;
        const active = idx === currentIdx;
        return (
          <div key={step.key} className="flex items-center gap-1">
            <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium transition-colors ${
              active  ? "bg-blue-100 text-blue-700 ring-1 ring-blue-400" :
              done    ? "bg-green-100 text-green-700" :
                        "bg-gray-100 text-gray-400"
            }`}>
              {done && (
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              )}
              {active && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />}
              {step.short}
            </div>
            {idx < STEPS.length - 1 && (
              <svg className={`w-3 h-3 ${done ? "text-green-400" : "text-gray-200"}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
}
