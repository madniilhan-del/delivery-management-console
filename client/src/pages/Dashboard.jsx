
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import {
  Package,
  Truck,
  Users,
  CheckCircle,
  Plus,
  ArrowUpRight,
  CalendarDays,
  MapPin,
  RefreshCw,
  ShoppingBag,
  XCircle,
  Eye,
  PackagePlus,
} from "lucide-react";

import { useAuth } from "../Context/AuthContext.jsx";
import api from "../Services/api.js";

import StatCard from "../dashboard/StatCard.jsx";
import DeliveryChart from "../dashboard/DelivaryChart.jsx";

const Dashboard = () => {
  const { user, loading } = useAuth();

  // ==========================================
  // ROLE CHECKS
  // ==========================================

  const isAdmin = user?.role === "admin";

  const isRider =
    user?.role === "user" && user?.isRider === true;

  const isCustomer =
    user?.role === "user" && user?.isRider !== true;

  // ==========================================
  // STATE
  // ==========================================

  const [riderOrders, setRiderOrders] = useState([]);
  const [customerOrders, setCustomerOrders] = useState([]);

  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState("");

  const today = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const username = user?.username || user?.name || "there";

  // ==========================================
  // FETCH RIDER ORDERS
  // ==========================================

  const fetchRiderOrders = useCallback(async () => {
    try {
      setOrdersLoading(true);
      setOrdersError("");

      const response = await api.get("/orders/rider/my-orders");

      setRiderOrders(response.data.orders || []);
    } catch (error) {
      console.error("Failed to fetch rider orders:", error);

      setOrdersError(
        error.response?.data?.message ||
          "Unable to load your orders. Please try again."
      );
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  // ==========================================
  // FETCH CUSTOMER ORDERS
  // ==========================================

  const fetchCustomerOrders = useCallback(async () => {
    try {
      setOrdersLoading(true);
      setOrdersError("");

      const response = await api.get("/orders/my-orders");

      setCustomerOrders(response.data.orders || []);
    } catch (error) {
      console.error("Failed to fetch customer orders:", error);

      setOrdersError(
        error.response?.data?.message ||
          "Unable to load your orders. Please try again."
      );
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  // ==========================================
  // FETCH BASED ON ROLE
  // ==========================================

  useEffect(() => {
    if (loading || !user) return;

    if (isRider) {
      fetchRiderOrders();
    }

    if (isCustomer) {
      fetchCustomerOrders();
    }
  }, [
    loading,
    user,
    isRider,
    isCustomer,
    fetchRiderOrders,
    fetchCustomerOrders,
  ]);

  // ==========================================
  // RIDER STATISTICS
  // ==========================================

  const assignedOrdersCount = riderOrders.length;

  const activeOrdersCount = riderOrders.filter((order) =>
    ["rider_assigned", "picked_up"].includes(order.orderStatus)
  ).length;

  const completedOrdersCount = riderOrders.filter(
    (order) => order.orderStatus === "delivered"
  ).length;

  // ==========================================
  // CUSTOMER STATISTICS
  // ==========================================

  const customerStats = useMemo(() => {
    const total = customerOrders.length;

    const active = customerOrders.filter((order) =>
      ["placed", "accepted", "rider_assigned", "picked_up"].includes(
        order.orderStatus
      )
    ).length;

    const delivered = customerOrders.filter(
      (order) => order.orderStatus === "delivered"
    ).length;

    const cancelled = customerOrders.filter(
      (order) => order.orderStatus === "cancelled"
    ).length;

    return {
      total,
      active,
      delivered,
      cancelled,
    };
  }, [customerOrders]);

  const recentCustomerOrders = useMemo(() => {
    return [...customerOrders]
      .sort(
        (a, b) =>
          new Date(b.createdAt || 0) -
          new Date(a.createdAt || 0)
      )
      .slice(0, 5);
  }, [customerOrders]);

  // ==========================================
  // FORMAT HELPERS
  // ==========================================

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatAmount = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount || 0);
  };

  const getStatusStyle = (status) => {
    const styles = {
      rider_assigned: "bg-blue-50 text-blue-700",
      picked_up: "bg-amber-50 text-amber-700",
      delivered: "bg-emerald-50 text-emerald-700",
      cancelled: "bg-red-50 text-red-700",
      placed: "bg-slate-100 text-slate-700",
      accepted: "bg-purple-50 text-purple-700",
    };

    return styles[status] || "bg-slate-100 text-slate-700";
  };

  const getStatusLabel = (status) => {
    const labels = {
      rider_assigned: "Rider Assigned",
      picked_up: "Picked Up",
      delivered: "Delivered",
      cancelled: "Cancelled",
      placed: "Placed",
      accepted: "Accepted",
    };

    return labels[status] || status || "Unknown";
  };

  // ==========================================
  // LOADING STATE
  // ==========================================

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="text-sm font-medium text-slate-500">
          Loading dashboard...
        </p>
      </div>
    );
  }

  // ==========================================
  // AUTHENTICATION CHECK
  // ==========================================

  if (!user) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <h2 className="font-semibold text-red-700">
          Authentication required
        </h2>

        <p className="mt-2 text-sm text-red-600">
          Please login to access the dashboard.
        </p>
      </div>
    );
  }

  // ==========================================
  // CUSTOMER DASHBOARD
  // ==========================================

  if (isCustomer) {
    return (
      <div className="space-y-7">
        {/* Welcome Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Welcome back, {username}! 👋
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Manage your orders and track your deliveries from here.
            </p>

            <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
              <CalendarDays size={16} />
              {today}
            </div>
          </div>

          <Link
            to="/place-order"
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <PackagePlus size={18} />
            Place New Order
          </Link>
        </div>

        {/* Customer Statistics */}
        <section>
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-800">
              My Overview
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Your order activity at a glance.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Orders"
              value={ordersLoading ? "..." : customerStats.total}
              icon={Package}
              iconColor="text-blue-600"
              iconBg="bg-blue-50"
            />

            <StatCard
              title="Active Orders"
              value={ordersLoading ? "..." : customerStats.active}
              icon={Truck}
              iconColor="text-emerald-600"
              iconBg="bg-emerald-50"
            />

            <StatCard
              title="Delivered Orders"
              value={ordersLoading ? "..." : customerStats.delivered}
              icon={CheckCircle}
              iconColor="text-purple-600"
              iconBg="bg-purple-50"
            />

            <StatCard
              title="Cancelled Orders"
              value={ordersLoading ? "..." : customerStats.cancelled}
              icon={XCircle}
              iconColor="text-red-600"
              iconBg="bg-red-50"
            />
          </div>
        </section>

        {/* Recent Orders */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3">
                <ShoppingBag className="text-blue-600" size={22} />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Recent Orders
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Your latest order activity.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={fetchCustomerOrders}
                disabled={ordersLoading}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={ordersLoading ? "animate-spin" : ""}
                />
                Refresh
              </button>

              <Link
                to="/my-orders"
                className="flex items-center justify-center gap-2 rounded-xl border border-blue-200 px-4 py-2.5 text-sm font-semibold text-blue-600 transition hover:bg-blue-50"
              >
                View All
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>

          {/* Error */}
          {ordersError && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm text-red-700">{ordersError}</p>

              <button
                type="button"
                onClick={fetchCustomerOrders}
                className="mt-2 text-sm font-semibold text-red-700 underline"
              >
                Try again
              </button>
            </div>
          )}

          {/* Loading */}
          {ordersLoading && customerOrders.length === 0 && (
            <div className="mt-6 py-10 text-center">
              <RefreshCw
                size={28}
                className="mx-auto animate-spin text-blue-600"
              />

              <p className="mt-3 text-sm text-slate-500">
                Loading your orders...
              </p>
            </div>
          )}

          {/* Empty State */}
          {!ordersLoading &&
            !ordersError &&
            customerOrders.length === 0 && (
              <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-8 text-center">
                <Package
                  size={34}
                  className="mx-auto text-slate-400"
                />

                <h3 className="mt-3 font-semibold text-slate-700">
                  No orders yet
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Your orders will appear here once you place your first order.
                </p>

                <Link
                  to="/place-order"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  <Plus size={17} />
                  Place Your First Order
                </Link>
              </div>
            )}

          {/* Orders List */}
          {!ordersLoading && recentCustomerOrders.length > 0 && (
            <div className="mt-6 space-y-4">
              {recentCustomerOrders.map((order) => (
                <div
                  key={order._id}
                  className="rounded-xl border border-slate-200 p-4 transition hover:border-blue-200 hover:shadow-sm sm:p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                        Order ID
                      </p>

                      <h3 className="mt-1 break-all font-semibold text-slate-900">
                        #{order._id}
                      </h3>
                    </div>

                    <span
                      className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                        order.orderStatus
                      )}`}
                    >
                      {getStatusLabel(order.orderStatus)}
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-slate-400">
                        Order Amount
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-800">
                        {formatAmount(order.totalAmount)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">
                        Order Date
                      </p>

                      <p className="mt-1 text-sm text-slate-700">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>

                    <div className="sm:col-span-2">
                      <p className="text-xs text-slate-400">
                        Delivery Address
                      </p>

                      <div className="mt-1 flex items-start gap-2">
                        <MapPin
                          size={16}
                          className="mt-0.5 shrink-0 text-slate-400"
                        />

                        <p className="text-sm text-slate-700">
                          {order.deliveryAddress || "Address unavailable"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
                    <Link
                      to={`/orders/${order._id}`}
                      className="flex items-center gap-2 rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-600 transition hover:bg-blue-100"
                    >
                      <Eye size={16} />
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick Actions */}
        <section className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Link
            to="/place-order"
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-blue-50 p-3">
                <PackagePlus className="text-blue-600" size={23} />
              </div>

              <ArrowUpRight
                size={20}
                className="text-slate-400 transition group-hover:text-blue-600"
              />
            </div>

            <h3 className="mt-4 font-bold text-slate-900">
              Place New Order
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Create a new delivery request with your delivery details.
            </p>
          </Link>

          <Link
            to="/my-orders"
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
          >
            <div className="flex items-center justify-between">
              <div className="rounded-xl bg-emerald-50 p-3">
                <ShoppingBag className="text-emerald-600" size={23} />
              </div>

              <ArrowUpRight
                size={20}
                className="text-slate-400 transition group-hover:text-blue-600"
              />
            </div>

            <h3 className="mt-4 font-bold text-slate-900">
              View All Orders
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Check your complete order history and delivery status.
            </p>
          </Link>
        </section>
      </div>
    );
  }

  // ==========================================
  // INVALID ROLE CHECK
  // ==========================================

  if (!isAdmin && !isRider) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <h2 className="font-semibold text-red-700">
          Access Denied
        </h2>

        <p className="mt-2 text-sm text-red-600">
          Your account does not have dashboard access.
        </p>
      </div>
    );
  }

  // ==========================================
  // ADMIN DASHBOARD
  // ==========================================

  if (isAdmin) {
    return (
      <div className="space-y-7">
        {/* Welcome Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Welcome back, {username}! 👋
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Here's what's happening with your delivery operations today.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 shadow-sm">
              <CalendarDays size={17} className="text-slate-400" />
              <span>{today}</span>
            </div>

            <Link
              to="/place-order"
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 hover:shadow-md"
            >
              <Plus size={18} />
              Create Order
            </Link>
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

          {/* Delivery Performance */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">
              Delivery Performance
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Current order distribution.
            </p>

            <div className="mt-7 flex flex-col items-center">
              <div
                className="relative flex h-44 w-44 items-center justify-center rounded-full"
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
      </div>
    );
  }

  // ==========================================
  // RIDER DASHBOARD
  // ==========================================

  return (
    <div className="space-y-7">
      {/* Rider Welcome Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Welcome back, {username}! 👋
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Here's your delivery activity for today.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 shadow-sm">
          <CalendarDays size={17} className="text-slate-400" />
          <span>{today}</span>
        </div>
      </div>

      {/* Rider Statistics */}
      <section>
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-800">
            My Overview
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Your delivery performance at a glance.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Assigned Orders"
            value={ordersLoading ? "..." : assignedOrdersCount}
            icon={Package}
            iconColor="text-blue-600"
            iconBg="bg-blue-50"
          />

          <StatCard
            title="Active Deliveries"
            value={ordersLoading ? "..." : activeOrdersCount}
            icon={Truck}
            iconColor="text-emerald-600"
            iconBg="bg-emerald-50"
          />

          <StatCard
            title="Completed Deliveries"
            value={ordersLoading ? "..." : completedOrdersCount}
            icon={CheckCircle}
            iconColor="text-purple-600"
            iconBg="bg-purple-50"
          />

          <StatCard
            title="Availability"
            value={user.isAvailable ? "Available" : "Unavailable"}
            icon={Users}
            iconColor="text-orange-600"
            iconBg="bg-orange-50"
          />
        </div>
      </section>

      {/* Assigned Orders */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3">
              <Truck className="text-blue-600" size={22} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">
                My Assigned Orders
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Orders assigned to you for delivery.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchRiderOrders}
            disabled={ordersLoading}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={ordersLoading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Error */}
        {ordersError && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-sm text-red-700">{ordersError}</p>

            <button
              type="button"
              onClick={fetchRiderOrders}
              className="mt-2 text-sm font-semibold text-red-700 underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Loading */}
        {ordersLoading && riderOrders.length === 0 && (
          <div className="mt-6 py-10 text-center">
            <RefreshCw
              size={28}
              className="mx-auto animate-spin text-blue-600"
            />

            <p className="mt-3 text-sm text-slate-500">
              Loading your assigned orders...
            </p>
          </div>
        )}

        {/* Empty State */}
        {!ordersLoading &&
          !ordersError &&
          riderOrders.length === 0 && (
            <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-8 text-center">
              <Package size={32} className="mx-auto text-slate-400" />

              <h3 className="mt-3 font-semibold text-slate-700">
                No assigned orders yet
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Your delivery orders will appear here once assigned.
              </p>
            </div>
          )}

        {/* Order List */}
        {riderOrders.length > 0 && (
          <div className="mt-6 space-y-4">
            {riderOrders.map((order) => (
              <div
                key={order._id}
                className="rounded-xl border border-slate-200 p-4 transition hover:border-blue-200 hover:shadow-sm sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      Order ID
                    </p>

                    <h3 className="mt-1 break-all font-semibold text-slate-900">
                      #{order._id}
                    </h3>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                      order.orderStatus
                    )}`}
                  >
                    {getStatusLabel(order.orderStatus)}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-slate-400">Customer</p>

                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {order.customerName || "N/A"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Order Amount</p>

                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {formatAmount(order.totalAmount)}
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="text-xs text-slate-400">
                      Delivery Address
                    </p>

                    <div className="mt-1 flex items-start gap-2">
                      <MapPin
                        size={16}
                        className="mt-0.5 shrink-0 text-slate-400"
                      />

                      <p className="text-sm text-slate-700">
                        {order.deliveryAddress || "Address unavailable"}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Order Date</p>

                    <p className="mt-1 text-sm text-slate-700">
                      {formatDate(order.createdAt)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Rider Information */}
      <section>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-3">
              <MapPin className="text-emerald-600" size={22} />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">
                Delivery Information
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Your current rider status.
              </p>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div>
              <p className="text-sm text-slate-500">Rider Name</p>

              <p className="mt-1 text-sm font-semibold text-slate-800">
                {username}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500">Availability</p>

              <span
                className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                  user.isAvailable
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-red-50 text-red-700"
                }`}
              >
                {user.isAvailable ? "Available" : "Unavailable"}
              </span>
            </div>

            <div>
              <p className="text-sm text-slate-500">
                Active Orders Capacity
              </p>

              <p className="mt-1 text-sm font-semibold text-slate-800">
                {user.activeOrdersCount ?? "—"} / 2
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
