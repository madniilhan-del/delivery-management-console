
import {
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
} from "lucide-react";

const StatCard = ({
  title,
  value,
  change,
  icon: Icon,
  trend = "up",
  description,
  iconColor = "text-blue-600",
  iconBg = "bg-blue-50",
}) => {
  const isPositive = trend === "up";

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg sm:p-6">

      {/* Decorative Background */}
      <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-blue-50/70 transition-transform duration-500 group-hover:scale-150" />

      <div className="relative z-10">

        {/* Card Header */}
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconBg} ${iconColor} transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110`}
          >
            {Icon && <Icon size={22} strokeWidth={2} />}
          </div>
        </div>

        {/* Statistic */}
        <div className="mt-5">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {value}
          </h2>
        </div>

        {/* Growth Indicator */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${
              isPositive
                ? "bg-emerald-50 text-emerald-600"
                : "bg-red-50 text-red-600"
            }`}
          >
            {isPositive ? (
              <TrendingUp size={14} />
            ) : (
              <TrendingDown size={14} />
            )}

            {change}
          </span>

          <span className="text-xs text-slate-400">
            {description || "compared to last month"}
          </span>
        </div>

        {/* Bottom Accent */}
        <div className="mt-5 h-1 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              isPositive ? "bg-blue-500" : "bg-red-400"
            }`}
            style={{ width: isPositive ? "75%" : "45%" }}
          />
        </div>

      </div>
    </div>
  );
};

export default StatCard;
