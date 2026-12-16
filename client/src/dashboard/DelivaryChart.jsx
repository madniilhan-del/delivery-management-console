
import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { TrendingUp, CalendarDays, ChevronDown } from "lucide-react";

const weeklyData = [
  { name: "Mon", delivered: 45, pending: 12 },
  { name: "Tue", delivered: 62, pending: 18 },
  { name: "Wed", delivered: 55, pending: 10 },
  { name: "Thu", delivered: 78, pending: 15 },
  { name: "Fri", delivered: 68, pending: 20 },
  { name: "Sat", delivered: 90, pending: 14 },
  { name: "Sun", delivered: 72, pending: 9 },
];

const monthlyData = [
  { name: "Week 1", delivered: 320, pending: 65 },
  { name: "Week 2", delivered: 410, pending: 82 },
  { name: "Week 3", delivered: 380, pending: 70 },
  { name: "Week 4", delivered: 490, pending: 95 },
];

const DeliveryChart = () => {
  const [timeRange, setTimeRange] = useState("weekly");

  const chartData =
    timeRange === "weekly" ? weeklyData : monthlyData;

  const totalDelivered = chartData.reduce(
    (total, item) => total + item.delivered,
    0
  );

  const totalPending = chartData.reduce(
    (total, item) => total + item.pending,
    0
  );

  const totalOrders = totalDelivered + totalPending;

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
          <p className="mb-2 text-sm font-semibold text-slate-800">
            {label}
          </p>

          {payload.map((item) => (
            <div
              key={item.dataKey}
              className="mb-1 flex items-center gap-2 text-xs"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-slate-500">
                {item.name}:
              </span>
              <span className="font-semibold text-slate-800">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      );
    }

    return null;
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow duration-300 hover:shadow-md sm:p-6">

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Delivery Analytics
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Overview of your delivery performance
          </p>
        </div>

        {/* Time Filter */}
        <div className="relative">
          <CalendarDays
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-9 text-sm font-medium text-slate-600 outline-none transition hover:border-blue-300 focus:border-blue-500 sm:w-40"
          >
            <option value="weekly">This Week</option>
            <option value="monthly">This Month</option>
          </select>

          <ChevronDown
            size={15}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
        </div>
      </div>

      {/* Summary */}
      <div className="mt-6 grid grid-cols-2 gap-4">

        <div className="rounded-xl bg-blue-50/70 p-4">
          <p className="text-xs font-medium text-slate-500">
            Total Orders
          </p>

          <h3 className="mt-2 text-2xl font-bold text-slate-900">
            {totalOrders.toLocaleString("en-IN")}
          </h3>

          <div className="mt-2 flex items-center gap-1 text-xs font-medium text-emerald-600">
            <TrendingUp size={14} />
            Delivery overview
          </div>
        </div>

        <div className="rounded-xl bg-emerald-50/70 p-4">
          <p className="text-xs font-medium text-slate-500">
            Delivered Orders
          </p>

          <h3 className="mt-2 text-2xl font-bold text-slate-900">
            {totalDelivered.toLocaleString("en-IN")}
          </h3>

          <p className="mt-2 text-xs font-medium text-emerald-600">
            {totalOrders
              ? `${((totalDelivered / totalOrders) * 100).toFixed(1)}% of total orders`
              : "0% of total orders"}
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="mt-8 h-[280px] w-full sm:h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{
              top: 10,
              right: 5,
              left: -20,
              bottom: 5,
            }}
            barGap={8}
          >
            <CartesianGrid
              strokeDasharray="4 4"
              vertical={false}
              stroke="#E2E8F0"
            />

            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#94A3B8", fontSize: 12 }}
              dy={10}
            />

            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#94A3B8", fontSize: 12 }}
            />

            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: "#F1F5F9" }}
            />

            <Legend
              verticalAlign="top"
              align="right"
              iconType="circle"
              iconSize={9}
              wrapperStyle={{
                fontSize: "12px",
                paddingBottom: "20px",
              }}
            />

            <Bar
              dataKey="delivered"
              name="Delivered"
              fill="#2563EB"
              radius={[5, 5, 0, 0]}
              maxBarSize={35}
              animationDuration={800}
            />

            <Bar
              dataKey="pending"
              name="Pending"
              fill="#F59E0B"
              radius={[5, 5, 0, 0]}
              maxBarSize={35}
              animationDuration={800}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Footer */}
      <div className="mt-4 border-t border-slate-100 pt-4">
        <p className="text-xs text-slate-400">
          Showing {timeRange} delivery statistics.
        </p>
      </div>
    </div>
  );
};

export default DeliveryChart;
