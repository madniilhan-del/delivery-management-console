
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  Package,
  Search,
  RefreshCw,
  MapPin,
  CalendarDays,
  IndianRupee,
  Eye,
  Loader2,
  AlertCircle,
  CheckCircle,
  Clock,
  Truck,
  XCircle,
} from "lucide-react";

import api from "../Services/api.js";

const statusConfig = {
  placed: {
    label: "Order Placed",
    color: "bg-blue-100 text-blue-700",
    icon: Clock,
  },
  accepted: {
    label: "Accepted",
    color: "bg-indigo-100 text-indigo-700",
    icon: CheckCircle,
  },
  rider_assigned: {
    label: "Rider Assigned",
    color: "bg-purple-100 text-purple-700",
    icon: Truck,
  },
  picked_up: {
    label: "Picked Up",
    color: "bg-orange-100 text-orange-700",
    icon: Package,
  },
  delivered: {
    label: "Delivered",
    color: "bg-green-100 text-green-700",
    icon: CheckCircle,
  },
  cancelled: {
    label: "Cancelled",
    color: "bg-red-100 text-red-700",
    icon: XCircle,
  },
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const CustomerOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");

  const fetchOrders = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await api.get("/orders/my-orders");

      const fetchedOrders = response.data?.orders || [];

      setOrders(fetchedOrders);
    } catch (err) {
      console.error("Customer orders error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load your orders. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesFilter =
        activeFilter === "all" || order.orderStatus === activeFilter;

      const searchText = search.toLowerCase();

      const matchesSearch =
        order._id?.toLowerCase().includes(searchText) ||
        order.deliveryAddress?.toLowerCase().includes(searchText) ||
        order.orderStatus?.toLowerCase().includes(searchText);

      return matchesFilter && matchesSearch;
    });
  }, [orders, activeFilter, search]);

  const stats = useMemo(() => {
    return {
      total: orders.length,
      active: orders.filter((order) =>
        ["placed", "accepted", "rider_assigned", "picked_up"].includes(
          order.orderStatus
        )
      ).length,
      delivered: orders.filter(
        (order) => order.orderStatus === "delivered"
      ).length,
      cancelled: orders.filter(
        (order) => order.orderStatus === "cancelled"
      ).length,
    };
  }, [orders]);

  const filters = [
    { label: "All Orders", value: "all" },
    { label: "Placed", value: "placed" },
    { label: "Accepted", value: "accepted" },
    { label: "Rider Assigned", value: "rider_assigned" },
    { label: "Picked Up", value: "picked_up" },
    { label: "Delivered", value: "delivered" },
    { label: "Cancelled", value: "cancelled" },
  ];

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-9 w-9 animate-spin text-blue-600" />
          <p className="text-sm text-gray-500">Loading your orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            My Orders
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Track and manage all your deliveries.
          </p>
        </div>

        <button
          onClick={() => fetchOrders(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          title="Total Orders"
          value={stats.total}
          icon={Package}
          color="blue"
        />

        <StatCard
          title="Active Orders"
          value={stats.active}
          icon={Truck}
          color="purple"
        />

        <StatCard
          title="Delivered"
          value={stats.delivered}
          icon={CheckCircle}
          color="green"
        />

        <StatCard
          title="Cancelled"
          value={stats.cancelled}
          icon={XCircle}
          color="red"
        />
      </div>

      {/* Search and filters */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by order ID, address or status..."
            className="w-full rounded-lg border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {filters.map((filter) => (
            <button
              key={filter.value}
              onClick={() => setActiveFilter(filter.value)}
              className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition ${
                activeFilter === filter.value
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          <AlertCircle size={20} className="mt-0.5 shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Orders */}
      {filteredOrders.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white px-6 py-16 text-center">
          <Package className="mx-auto h-12 w-12 text-gray-300" />

          <h3 className="mt-4 text-lg font-semibold text-gray-800">
            {orders.length === 0
              ? "No orders yet"
              : "No matching orders"}
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            {orders.length === 0
              ? "Your orders will appear here once you place one."
              : "Try changing your search or filter."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const status =
              statusConfig[order.orderStatus] || statusConfig.placed;

            const StatusIcon = status.icon;

            return (
              <div
                key={order._id}
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-semibold text-gray-900">
                        Order #{order._id?.slice(-8).toUpperCase()}
                      </h3>

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${status.color}`}
                      >
                        <StatusIcon size={13} />
                        {status.label}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-col gap-2 text-sm text-gray-500">
                      <p className="flex items-start gap-2">
                        <MapPin
                          size={16}
                          className="mt-0.5 shrink-0"
                        />
                        <span>{order.deliveryAddress}</span>
                      </p>

                      <p className="flex items-center gap-2">
                        <CalendarDays size={16} />
                        {formatDate(order.createdAt)}
                      </p>

                      <p className="flex items-center gap-2">
                        <IndianRupee size={16} />
                        <span className="font-semibold text-gray-800">
                          {Number(order.totalAmount || 0).toLocaleString(
                            "en-IN"
                          )}
                        </span>
                      </p>
                    </div>
                  </div>

                  <Link
                    to={`/orders/${order._id}`}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
                  >
                    <Eye size={16} />
                    View Details
                  </Link>
                </div>

                {order.assignedRider && (
                  <div className="mt-4 border-t border-gray-100 pt-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                      Assigned Rider
                    </p>

                    <p className="mt-1 text-sm font-semibold text-gray-800">
                      {order.assignedRider.username || "Rider assigned"}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const StatCard = ({ title, value, icon: Icon, color }) => {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    purple: "bg-purple-50 text-purple-600",
    green: "bg-green-50 text-green-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-gray-500">{title}</p>

        <div className={`rounded-lg p-2 ${colors[color]}`}>
          <Icon size={18} />
        </div>
      </div>

      <p className="mt-3 text-2xl font-bold text-gray-900">{value}</p>
    </div>
  );
};

export default CustomerOrders;
