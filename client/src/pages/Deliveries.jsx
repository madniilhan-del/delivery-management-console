
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  Package,
  Truck,
  CheckCircle,
  Clock,
  Search,
  RefreshCw,
  MapPin,
  Eye,
  AlertCircle,
  XCircle,
} from "lucide-react";

import api from "../Services/api.js";

const statusConfig = {
  placed: {
    label: "Pending",
    className: "bg-amber-50 text-amber-700",
  },
  accepted: {
    label: "Accepted",
    className: "bg-purple-50 text-purple-700",
  },
  rider_assigned: {
    label: "Rider Assigned",
    className: "bg-blue-50 text-blue-700",
  },
  picked_up: {
    label: "In Transit",
    className: "bg-indigo-50 text-indigo-700",
  },
  delivered: {
    label: "Delivered",
    className: "bg-emerald-50 text-emerald-700",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-red-50 text-red-700",
  },
};

const formatAmount = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount || 0);

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getStatus = (status) =>
  statusConfig[status] || {
    label: status || "Unknown",
    className: "bg-slate-100 text-slate-600",
  };

const StatCard = ({ title, value, icon: Icon, color }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <h3 className="mt-2 text-2xl font-bold text-slate-900">
          {value}
        </h3>
      </div>

      <div className={`rounded-xl p-3 ${color}`}>
        <Icon size={23} />
      </div>
    </div>
  </div>
);

const Deliveries = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  // ==========================================
  // FETCH ORDERS
  // ==========================================

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/orders");

      setOrders(response.data?.orders || []);
    } catch (err) {
      console.error("Failed to fetch deliveries:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load deliveries. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // ==========================================
  // STATISTICS
  // ==========================================

  const stats = useMemo(() => ({
    total: orders.length,

    pending: orders.filter(
      (order) => order.orderStatus === "placed"
    ).length,

    active: orders.filter((order) =>
      ["accepted", "rider_assigned", "picked_up"].includes(
        order.orderStatus
      )
    ).length,

    delivered: orders.filter(
      (order) => order.orderStatus === "delivered"
    ).length,

    cancelled: orders.filter(
      (order) => order.orderStatus === "cancelled"
    ).length,
  }), [orders]);

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const filteredOrders = useMemo(() => {
    const searchText = search.toLowerCase().trim();

    return orders.filter((order) => {
      const matchesSearch =
        order._id?.toLowerCase().includes(searchText) ||
        order.customerName?.toLowerCase().includes(searchText) ||
        order.deliveryAddress?.toLowerCase().includes(searchText) ||
        order.assignedRider?.username?.toLowerCase().includes(searchText);

      const matchesStatus =
        filterStatus === "all" ||
        order.orderStatus === filterStatus;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, filterStatus]);

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="space-y-7">

      {/* HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Deliveries Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Monitor and manage all customer deliveries.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchOrders}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* STATISTICS */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total Orders"
          value={loading ? "..." : stats.total}
          icon={Package}
          color="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Pending"
          value={loading ? "..." : stats.pending}
          icon={Clock}
          color="bg-amber-50 text-amber-600"
        />

        <StatCard
          title="Active Deliveries"
          value={loading ? "..." : stats.active}
          icon={Truck}
          color="bg-indigo-50 text-indigo-600"
        />

        <StatCard
          title="Delivered"
          value={loading ? "..." : stats.delivered}
          icon={CheckCircle}
          color="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="Cancelled"
          value={loading ? "..." : stats.cancelled}
          icon={XCircle}
          color="bg-red-50 text-red-600"
        />
      </section>

      {/* DELIVERY TABLE */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-200 p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900">
            All Deliveries
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            View delivery status, customers and assigned riders.
          </p>

          <div className="mt-5 flex flex-col gap-3 lg:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order, customer, rider or address..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="all">All Statuses</option>
              <option value="placed">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="rider_assigned">Rider Assigned</option>
              <option value="picked_up">In Transit</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* ERROR */}

        {error && (
          <div className="m-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} className="shrink-0" />
            <div>
              <p>{error}</p>

              <button
                onClick={fetchOrders}
                className="mt-2 font-semibold underline"
              >
                Try again
              </button>
            </div>
          </div>
        )}

        {/* LOADING */}

        {loading && (
          <div className="flex flex-col items-center justify-center py-16">
            <RefreshCw
              size={28}
              className="animate-spin text-blue-600"
            />

            <p className="mt-3 text-sm text-slate-500">
              Loading deliveries...
            </p>
          </div>
        )}

        {/* EMPTY */}

        {!loading && !error && filteredOrders.length === 0 && (
          <div className="px-5 py-16 text-center">
            <Package
              size={38}
              className="mx-auto text-slate-300"
            />

            <h3 className="mt-3 font-semibold text-slate-700">
              No deliveries found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Try changing your search or status filter.
            </p>
          </div>
        )}

        {/* TABLE */}

        {!loading && !error && filteredOrders.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Rider</th>
                  <th className="px-5 py-4">Amount</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => {
                  const status = getStatus(order.orderStatus);

                  return (
                    <tr
                      key={order._id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          #{order._id?.slice(-8).toUpperCase()}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {order.customerName || "N/A"}
                        </p>

                        <p className="mt-1 max-w-[200px] truncate text-xs text-slate-400">
                          {order.deliveryAddress || "No address"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-700">
                          {order.assignedRider?.username || "Not assigned"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                        {formatAmount(order.totalAmount)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {formatDate(order.createdAt)}
                      </td>

                      <td className="px-5 py-4">
                        <Link
                          to={`/orders/${order._id}`}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Eye size={15} />
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && filteredOrders.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
            Showing {filteredOrders.length} of {orders.length} deliveries
          </div>
        )}
      </section>
    </div>
  );
};

export default Deliveries;
