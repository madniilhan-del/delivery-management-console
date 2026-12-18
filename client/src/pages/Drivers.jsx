
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Users,
  UserRound,
  Truck,
  CheckCircle,
  XCircle,
  Search,
  RefreshCw,
  MapPin,
  Clock,
  AlertCircle,
  Package,
} from "lucide-react";

import api from "../Services/api.js";

const Drivers = () => {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  // ==========================================
  // FETCH RIDERS
  // ==========================================

  const fetchDrivers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/users");

      const users = response.data?.users || [];

      const riders = users.filter(
        (user) => user.role === "user" && user.isRider === true
      );

      setDrivers(riders);
    } catch (err) {
      console.error("Failed to fetch riders:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load drivers. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  // ==========================================
  // STATISTICS
  // ==========================================

  const stats = useMemo(() => ({
    total: drivers.length,

    available: drivers.filter(
      (driver) => driver.isAvailable
    ).length,

    unavailable: drivers.filter(
      (driver) => !driver.isAvailable
    ).length,

    activeOrders: drivers.reduce(
      (total, driver) =>
        total + (driver.activeOrdersCount || 0),
      0
    ),
  }), [drivers]);

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const filteredDrivers = useMemo(() => {
    const searchText = search.toLowerCase().trim();

    return drivers.filter((driver) => {
      const matchesSearch =
        driver.username?.toLowerCase().includes(searchText) ||
        driver.email?.toLowerCase().includes(searchText);

      const matchesFilter =
        filter === "all" ||
        (filter === "available" && driver.isAvailable) ||
        (filter === "unavailable" && !driver.isAvailable);

      return matchesSearch && matchesFilter;
    });
  }, [drivers, search, filter]);

  // ==========================================
  // FORMAT HELPERS
  // ==========================================

  const formatDate = (date) => {
    if (!date) return "Not updated";

    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const hasLocation = (location) =>
    Number.isFinite(location?.latitude) &&
    Number.isFinite(location?.longitude);

  // ==========================================
  // STAT CARD
  // ==========================================

  const StatCard = ({ title, value, icon: Icon, color }) => (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>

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

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="space-y-7">

      {/* HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Drivers Management
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage your delivery riders and monitor their availability.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchDrivers}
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

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Drivers"
          value={loading ? "..." : stats.total}
          icon={Users}
          color="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Available"
          value={loading ? "..." : stats.available}
          icon={CheckCircle}
          color="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="Unavailable"
          value={loading ? "..." : stats.unavailable}
          icon={XCircle}
          color="bg-red-50 text-red-600"
        />

        <StatCard
          title="Active Orders"
          value={loading ? "..." : stats.activeOrders}
          icon={Package}
          color="bg-purple-50 text-purple-600"
        />
      </section>

      {/* DRIVER LIST */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-200 p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900">
            Registered Riders
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Rider accounts and their current delivery status.
          </p>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search rider name or email..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="all">All Riders</option>
              <option value="available">Available</option>
              <option value="unavailable">Unavailable</option>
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
                type="button"
                onClick={fetchDrivers}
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
              Loading riders...
            </p>
          </div>
        )}

        {/* EMPTY STATE */}

        {!loading && !error && filteredDrivers.length === 0 && (
          <div className="px-5 py-16 text-center">
            <UserRound
              size={38}
              className="mx-auto text-slate-300"
            />

            <h3 className="mt-3 font-semibold text-slate-700">
              No riders found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              No riders match your search or selected filter.
            </p>
          </div>
        )}

        {/* RIDER CARDS */}

        {!loading && !error && filteredDrivers.length > 0 && (
          <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2">

            {filteredDrivers.map((driver) => (
              <div
                key={driver._id}
                className="rounded-xl border border-slate-200 p-5 transition hover:border-blue-200 hover:shadow-sm"
              >
                {/* RIDER HEADER */}

                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <UserRound size={24} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="truncate font-bold text-slate-900">
                        {driver.username}
                      </h3>

                      <p className="truncate text-xs text-slate-500">
                        {driver.email}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                      driver.isAvailable
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {driver.isAvailable ? "Available" : "Unavailable"}
                  </span>
                </div>

                {/* RIDER DETAILS */}

                <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">

                  <div>
                    <p className="text-xs text-slate-400">
                      Active Orders
                    </p>

                    <div className="mt-1 flex items-center gap-2">
                      <Truck size={16} className="text-blue-500" />

                      <p className="text-sm font-bold text-slate-800">
                        {driver.activeOrdersCount ?? 0} / 2
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">
                      Account Status
                    </p>

                    <p className={`mt-1 text-sm font-semibold ${
                      driver.isVerified
                        ? "text-emerald-600"
                        : "text-amber-600"
                    }`}>
                      {driver.isVerified ? "Verified" : "Unverified"}
                    </p>
                  </div>
                </div>

                {/* LOCATION */}

                <div className="mt-4 rounded-xl bg-slate-50 p-3">
                  <div className="flex items-center gap-2">
                    <MapPin size={16} className="text-blue-600" />

                    <p className="text-xs font-semibold text-slate-700">
                      Current Location
                    </p>
                  </div>

                  {hasLocation(driver.currentLocation) ? (
                    <p className="mt-2 break-all text-xs text-slate-600">
                      Lat: {driver.currentLocation.latitude.toFixed(5)}
                      {" · "}
                      Long: {driver.currentLocation.longitude.toFixed(5)}
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">
                      Location not available yet.
                    </p>
                  )}

                  <div className="mt-2 flex items-center gap-2">
                    <Clock size={13} className="text-slate-400" />

                    <p className="text-xs text-slate-500">
                      Updated: {formatDate(driver.lastLocationUpdatedAt)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && !error && filteredDrivers.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
            Showing {filteredDrivers.length} of {drivers.length} riders
          </div>
        )}
      </section>
    </div>
  );
};

export default Drivers;
