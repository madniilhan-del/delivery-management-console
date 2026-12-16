
import {
  Package,
  Truck,
  Users,
  CheckCircle,
  Plus,
  ArrowUpRight,
  CalendarDays,
} from "lucide-react";

import StatCard from "../dashboard/StatCard.jsx";
import DeliveryChart from "../dashboard/DelivaryChart.jsx";
import RecentOrders from "../dashboard/RecentOrders.jsx";

const Dashboard = () => {
  return (
    <div className="space-y-7">

      {/* Welcome Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome back, Admin! 👋
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Here's what's happening with your delivery operations today.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 shadow-sm">
            <CalendarDays size={17} className="text-slate-400" />
            <span>Today</span>
          </div>

          <button
            type="button"
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 hover:shadow-md active:scale-95"
          >
            <Plus size={18} />
            Create Order
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <section>
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-800">
            Overview
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Your business performance at a glance.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

          <StatCard
            title="Total Orders"
            value="1,284"
            change="+12.5%"
            trend="up"
            icon={Package}
            iconColor="text-blue-600"
            iconBg="bg-blue-50"
          />

          <StatCard
            title="Active Deliveries"
            value="86"
            change="+8.2%"
            trend="up"
            icon={Truck}
            iconColor="text-emerald-600"
            iconBg="bg-emerald-50"
          />

          <StatCard
            title="Total Drivers"
            value="42"
            change="+4.5%"
            trend="up"
            icon={Users}
            iconColor="text-purple-600"
            iconBg="bg-purple-50"
          />

          <StatCard
            title="Success Rate"
            value="94.8%"
            change="-1.2%"
            trend="down"
            icon={CheckCircle}
            iconColor="text-orange-600"
            iconBg="bg-orange-50"
          />

        </div>
      </section>

      {/* Analytics Section */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">

        <div className="xl:col-span-2">
          <DeliveryChart />
        </div>

        {/* Delivery Performance Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-lg font-bold text-slate-900">
            Delivery Performance
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Current order distribution.
          </p>

          <div className="mt-7 flex flex-col items-center">
            <div className="relative flex h-44 w-44 items-center justify-center rounded-full"
              style={{
                background:
                  "conic-gradient(#2563eb 0% 65%, #10b981 65% 90%, #f59e0b 90% 100%)",
              }}
            >
              <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-white">
                <span className="text-3xl font-bold text-slate-900">
                  94.8%
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  Success rate
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-4">

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-blue-600" />
                <span className="text-sm text-slate-600">
                  Delivered
                </span>
              </div>
              <span className="text-sm font-semibold text-slate-800">
                65%
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-emerald-500" />
                <span className="text-sm text-slate-600">
                  In Transit
                </span>
              </div>
              <span className="text-sm font-semibold text-slate-800">
                25%
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-amber-500" />
                <span className="text-sm text-slate-600">
                  Pending
                </span>
              </div>
              <span className="text-sm font-semibold text-slate-800">
                10%
              </span>
            </div>

          </div>

          <button
            type="button"
            className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600"
          >
            View Reports
            <ArrowUpRight size={16} />
          </button>
        </div>

      </section>

      {/* Recent Orders */}
      <section>
        <RecentOrders />
      </section>

    </div>
  );
};

export default Dashboard;
