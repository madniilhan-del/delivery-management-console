
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  Package,
  RefreshCw,
  Search,
  Eye,
  Truck,
  MapPin,
  User,
  CalendarDays,
  IndianRupee,
  AlertCircle,
  Loader2,
} from "lucide-react";

import api from "../Services/api.js";

const statusStyles = {
  placed: "bg-yellow-100 text-yellow-700",
  accepted: "bg-blue-100 text-blue-700",
  rider_assigned: "bg-indigo-100 text-indigo-700",
  picked_up: "bg-orange-100 text-orange-700",
  delivered: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

const formatStatus = (status = "") =>
  status
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const formatDate = (date) => {
  if (!date) return "N/A";

  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const isTrackingAvailable = (status) =>
  ["rider_assigned", "picked_up"].includes(status);

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchOrders = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await api.get("/orders");

      const fetchedOrders =
        response.data.orders || response.data.data || [];

      setOrders(Array.isArray(fetchedOrders) ? fetchedOrders : []);
    } catch (err) {
      console.error("Fetch orders error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load orders. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filteredOrders = orders.filter((order) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      (order.customerName || "").toLowerCase().includes(search) ||
      (order.deliveryAddress || "").toLowerCase().includes(search) ||
      order._id?.toLowerCase().includes(search);

    const matchesStatus =
      statusFilter === "all" ||
      order.orderStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const stats = [
    {
      label: "Total Orders",
      value: orders.length,
      color: "text-slate-800",
    },
    {
      label: "Pending",
      value: orders.filter((o) => o.orderStatus === "placed").length,
      color: "text-yellow-600",
    },
    {
      label: "In Progress",
      value: orders.filter((o) =>
        ["accepted", "rider_assigned", "picked_up"].includes(
          o.orderStatus
        )
      ).length,
      color: "text-blue-600",
    },
    {
      label: "Delivered",
      value: orders.filter((o) => o.orderStatus === "delivered").length,
      color: "text-green-600",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">

      {/* Header */}
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Package className="text-blue-600" size={27} />

            <h1 className="text-2xl font-bold text-slate-800">
              Orders
            </h1>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Manage and monitor all delivery orders.
          </p>
        </div>

        <button
          onClick={() => fetchOrders(true)}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Statistics */}
      <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-medium text-slate-500">
              {stat.label}
            </p>

            <h2 className={`mt-2 text-3xl font-bold ${stat.color}`}>
              {stat.value}
            </h2>
          </div>
        ))}
      </div>

      {/* Orders Container */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* Search and Filter */}
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search customer, address or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="placed">Placed</option>
            <option value="accepted">Accepted</option>
            <option value="rider_assigned">Rider Assigned</option>
            <option value="picked_up">Picked Up</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {/* Error */}
        {error && (
          <div className="m-4 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} />
            <span>{error}</span>
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3">
            <Loader2 className="animate-spin text-blue-600" size={32} />
            <p className="text-sm text-slate-500">
              Loading orders...
            </p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
            <Package size={42} className="text-slate-300" />

            <h3 className="mt-4 font-semibold text-slate-700">
              No orders found
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {orders.length === 0
                ? "Orders will appear here once they are created."
                : "Try changing your search or status filter."}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Order ID</th>
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Delivery Address</th>
                    <th className="px-5 py-4">Amount</th>
                    <th className="px-5 py-4">Rider</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.map((order) => {
                    const tracking = isTrackingAvailable(
                      order.orderStatus
                    );

                    return (
                      <tr
                        key={order._id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4">
                          <span className="font-mono text-xs text-slate-600">
                            #{order._id?.slice(-8).toUpperCase()}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800">
                            {order.customerName}
                          </p>
                        </td>

                        <td className="max-w-52 px-5 py-4">
                          <div className="flex items-start gap-2 text-sm text-slate-600">
                            <MapPin size={15} className="mt-0.5 shrink-0" />
                            <span className="line-clamp-2">
                              {order.deliveryAddress}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-4 font-semibold text-slate-700">
                          ₹{Number(order.totalAmount || 0).toFixed(2)}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {order.assignedRider?.username || "Not assigned"}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${
                              statusStyles[order.orderStatus] ||
                              "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {formatStatus(order.orderStatus)}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                          {formatDate(order.createdAt)}
                        </td>

                        <td className="px-5 py-4">
                          <Link
                            to={`/orders/${order._id}`}
                            title={tracking ? "Track live order" : "View order"}
                            className={`inline-flex items-center gap-2 rounded-lg border p-2 text-xs font-semibold transition ${
                              tracking
                                ? "border-indigo-200 bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                                : "border-slate-200 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                            }`}
                          >
                            {tracking ? (
                              <>
                                <Truck size={17} />
                                Track Live
                              </>
                            ) : (
                              <>
                                <Eye size={17} />
                                View
                              </>
                            )}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="space-y-3 p-4 md:hidden">
              {filteredOrders.map((order) => {
                const tracking = isTrackingAvailable(
                  order.orderStatus
                );

                return (
                  <div
                    key={order._id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-mono text-xs text-slate-500">
                        #{order._id?.slice(-8).toUpperCase()}
                      </p>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          statusStyles[order.orderStatus] ||
                          "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {formatStatus(order.orderStatus)}
                      </span>
                    </div>

                    <h3 className="mt-3 font-semibold text-slate-800">
                      {order.customerName}
                    </h3>

                    <div className="mt-3 space-y-2 text-sm text-slate-500">
                      <p className="flex items-start gap-2">
                        <MapPin size={16} className="mt-0.5 shrink-0" />
                        {order.deliveryAddress}
                      </p>

                      <p className="flex items-center gap-2">
                        <IndianRupee size={16} />
                        {Number(order.totalAmount || 0).toFixed(2)}
                      </p>

                      <p className="flex items-center gap-2">
                        <User size={16} />
                        {order.assignedRider?.username || "Not assigned"}
                      </p>

                      <p className="flex items-center gap-2">
                        <CalendarDays size={16} />
                        {formatDate(order.createdAt)}
                      </p>
                    </div>

                    <Link
                      to={`/orders/${order._id}`}
                      className={`mt-4 flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold ${
                        tracking
                          ? "bg-indigo-50 text-indigo-600"
                          : "bg-blue-50 text-blue-600"
                      }`}
                    >
                      {tracking ? (
                        <>
                          <Truck size={16} />
                          Track Live
                        </>
                      ) : (
                        <>
                          <Eye size={16} />
                          View Details
                        </>
                      )}
                    </Link>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Footer */}
        {!loading && filteredOrders.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
            Showing {filteredOrders.length} of {orders.length} orders
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;
