
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";

import L from "leaflet";

import {
  Truck,
  MapPin,
  RefreshCw,
  AlertCircle,
  PackageCheck,
  Radio,
} from "lucide-react";

import api from "../Services/api.js";
import socket from "../Services/socket.js";

// ==========================================
// 1. CONSTANTS
// ==========================================

const ACTIVE_STATUSES = ["rider_assigned", "picked_up"];

const DEFAULT_CENTER = [21.1458, 79.0882];

// ==========================================
// 2. LOCATION VALIDATION
// ==========================================

const isValidLocation = (location) => {
  return (
    location &&
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude) &&
    location.latitude >= -90 &&
    location.latitude <= 90 &&
    location.longitude >= -180 &&
    location.longitude <= 180
  );
};

// ==========================================
// 3. RIDER MARKER
// ==========================================

const riderIcon = L.divIcon({
  className: "active-rider-marker",
  html: `
    <div style="
      width: 42px;
      height: 42px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #2563eb;
      border: 3px solid white;
      border-radius: 50%;
      box-shadow: 0 3px 12px rgba(0,0,0,0.3);
      color: white;
      font-size: 19px;
      font-weight: bold;
    ">
      R
    </div>
  `,
  iconSize: [42, 42],
  iconAnchor: [21, 21],
});

// ==========================================
// 4. MAP CONTROLLER
// ==========================================

const MapController = ({ riders }) => {
  const map = useMap();
  const hasFitted = useRef(false);

  useEffect(() => {
    if (!riders.length || hasFitted.current) return;

    const positions = riders
      .filter((rider) => isValidLocation(rider.currentLocation))
      .map((rider) => [
        rider.currentLocation.latitude,
        rider.currentLocation.longitude,
      ]);

    if (!positions.length) return;

    if (positions.length === 1) {
      map.setView(positions[0], 14);
    } else {
      map.fitBounds(positions, {
        padding: [40, 40],
        maxZoom: 14,
      });
    }

    hasFitted.current = true;
  }, [riders, map]);

  return null;
};

// ==========================================
// 5. STATUS LABEL
// ==========================================

const getStatusLabel = (status) => {
  if (status === "picked_up") return "Picked Up";
  if (status === "rider_assigned") return "Rider Assigned";

  return status || "Unknown";
};

// ==========================================
// 6. MAIN TRACKING PAGE
// ==========================================

const Tracking = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [socketConnected, setSocketConnected] = useState(
    socket.connected
  );

  // ========================================
  // FETCH ACTIVE ORDERS
  // ========================================

  const fetchActiveOrders = useCallback(async (showLoader = false) => {
    try {
      if (showLoader) {
        setRefreshing(true);
      }

      const response = await api.get("/orders");

      const fetchedOrders = response.data?.orders || [];

      setOrders(
        fetchedOrders.filter((order) =>
          ACTIVE_STATUSES.includes(order.orderStatus)
        )
      );

      setError("");
    } catch (err) {
      console.error("FETCH ACTIVE ORDERS ERROR:", err);

      setError(
        err.response?.data?.message ||
        "Unable to fetch active riders."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchActiveOrders();
  }, [fetchActiveOrders]);

  // ========================================
  // SOCKET.IO LIVE UPDATES
  // ========================================

  useEffect(() => {
    const handleConnect = () => {
      setSocketConnected(true);
      fetchActiveOrders();
    };

    const handleDisconnect = () => {
      setSocketConnected(false);
    };

    const handleConnectError = (err) => {
      console.error("TRACKING SOCKET ERROR:", err.message);
      setSocketConnected(false);
    };

    // Location update for a particular order.
    const handleRiderLocation = (data) => {
      if (
        !data?.orderId ||
        !isValidLocation(data?.currentLocation)
      ) {
        return;
      }

      setOrders((previousOrders) =>
        previousOrders.map((order) => {
          if (String(order._id) !== String(data.orderId)) {
            return order;
          }

          return {
            ...order,
            assignedRider: {
              ...order.assignedRider,
              currentLocation: data.currentLocation,
            },
          };
        })
      );
    };

    // Refresh list when rider gets assigned or order status changes.
    const handleOrderChange = () => {
      fetchActiveOrders();
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);

    socket.on("rider_location_updated", handleRiderLocation);

    socket.on("order_assigned", handleOrderChange);
    socket.on("order_status_updated", handleOrderChange);
    socket.on("order_cancelled", handleOrderChange);
    socket.on("order_updated", handleOrderChange);

    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);

      socket.off("rider_location_updated", handleRiderLocation);

      socket.off("order_assigned", handleOrderChange);
      socket.off("order_status_updated", handleOrderChange);
      socket.off("order_cancelled", handleOrderChange);
      socket.off("order_updated", handleOrderChange);
    };
  }, [fetchActiveOrders]);

  // ========================================
  // GROUP ORDERS BY RIDER
  // One marker per rider, even with 2 orders.
  // ========================================

  const activeRiders = useMemo(() => {
    const riderMap = new Map();

    orders.forEach((order) => {
      const rider = order.assignedRider;

      if (!rider || typeof rider !== "object" || !rider._id) {
        return;
      }

      const riderId = String(rider._id);

      if (!riderMap.has(riderId)) {
        riderMap.set(riderId, {
          id: riderId,
          username: rider.username || "Unknown Rider",
          email: rider.email || "",
          currentLocation: rider.currentLocation,
          orders: [],
        });
      }

      riderMap.get(riderId).orders.push(order);
    });

    return Array.from(riderMap.values());
  }, [orders]);

  // ========================================
  // RIDERS WITH VALID GPS COORDINATES
  // ========================================

  const ridersWithLocation = useMemo(() => {
    return activeRiders.filter((rider) =>
      isValidLocation(rider.currentLocation)
    );
  }, [activeRiders]);

  // ========================================
  // MANUAL REFRESH
  // ========================================

  const handleRefresh = () => {
    fetchActiveOrders(true);
  };

  // ========================================
  // UI
  // ========================================

  return (
    <div className="w-full space-y-5">

      {/* HEADER */}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Live Rider Tracking
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Monitor all currently active delivery riders.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
        >
          <RefreshCw
            size={17}
            className={refreshing ? "animate-spin" : ""}
          />

          Refresh
        </button>

      </div>

      {/* STAT CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Active Riders
            </p>

            <Truck className="text-blue-600" size={22} />
          </div>

          <h2 className="mt-2 text-2xl font-bold text-slate-800">
            {activeRiders.length}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Live Locations
            </p>

            <MapPin className="text-green-600" size={22} />
          </div>

          <h2 className="mt-2 text-2xl font-bold text-slate-800">
            {ridersWithLocation.length}
          </h2>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Active Orders
            </p>

            <PackageCheck className="text-orange-600" size={22} />
          </div>

          <h2 className="mt-2 text-2xl font-bold text-slate-800">
            {orders.length}
          </h2>
        </div>

      </div>

      {/* SOCKET STATUS */}

      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-3">

        <Radio
          size={18}
          className={
            socketConnected
              ? "text-green-600"
              : "text-amber-500"
          }
        />

        <span className="text-sm font-medium text-slate-600">
          Socket Status:
        </span>

        <span
          className={`text-sm font-semibold ${
            socketConnected
              ? "text-green-600"
              : "text-amber-600"
          }`}
        >
          {socketConnected ? "Connected" : "Disconnected"}
        </span>

      </div>

      {/* ERROR */}

      {error && (
        <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* MAP */}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-200 p-4">
          <h2 className="font-semibold text-slate-800">
            Active Riders Map
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Only riders with active assigned orders are displayed.
          </p>
        </div>

        <div className="relative z-0 h-[480px] w-full">

          {loading ? (
            <div className="flex h-full items-center justify-center">
              <p className="text-sm text-slate-500">
                Loading active riders...
              </p>
            </div>
          ) : (
            <MapContainer
              center={DEFAULT_CENTER}
              zoom={12}
              scrollWheelZoom={true}
              className="h-full w-full"
            >

              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              <MapController riders={ridersWithLocation} />

              {ridersWithLocation.map((rider) => (
                <Marker
                  key={rider.id}
                  position={[
                    rider.currentLocation.latitude,
                    rider.currentLocation.longitude,
                  ]}
                  icon={riderIcon}
                >
                  <Popup>
                    <div className="min-w-[190px] space-y-2">

                      <h3 className="font-bold text-slate-800">
                        {rider.username}
                      </h3>

                      <p className="text-xs text-slate-500">
                        {rider.email}
                      </p>

                      <div className="border-t pt-2">
                        <p className="mb-1 text-xs font-semibold text-slate-700">
                          Active Orders
                        </p>

                        {rider.orders.map((order) => (
                          <div
                            key={order._id}
                            className="mb-2 text-xs"
                          >
                            <p>
                              Order #{String(order._id).slice(-8)}
                            </p>

                            <p className="font-semibold text-blue-600">
                              {getStatusLabel(order.orderStatus)}
                            </p>
                          </div>
                        ))}
                      </div>

                      <p className="text-xs text-slate-500">
                        Lat: {rider.currentLocation.latitude.toFixed(5)}
                      </p>

                      <p className="text-xs text-slate-500">
                        Lng: {rider.currentLocation.longitude.toFixed(5)}
                      </p>

                    </div>
                  </Popup>
                </Marker>
              ))}

            </MapContainer>
          )}

          {!loading && ridersWithLocation.length === 0 && (
            <div className="pointer-events-none absolute inset-0 z-[500] flex items-center justify-center">
              <div className="rounded-xl bg-white/95 p-5 text-center shadow-lg">
                <MapPin
                  size={28}
                  className="mx-auto mb-2 text-slate-400"
                />

                <p className="font-semibold text-slate-700">
                  No live rider locations
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Active riders will appear here when their coordinates are available.
                </p>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* ACTIVE RIDER LIST */}

      <div className="rounded-xl border border-slate-200 bg-white">

        <div className="border-b border-slate-200 p-4">
          <h2 className="font-semibold text-slate-800">
            Active Rider Details
          </h2>
        </div>

        {loading ? (
          <p className="p-5 text-sm text-slate-500">
            Loading riders...
          </p>
        ) : activeRiders.length === 0 ? (
          <div className="p-8 text-center">
            <Truck
              size={30}
              className="mx-auto mb-2 text-slate-400"
            />

            <p className="font-semibold text-slate-700">
              No active riders currently
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Riders will appear when an order is assigned to them.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">

            {activeRiders.map((rider) => (
              <div
                key={rider.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >

                <div className="flex items-center gap-3">

                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                    <Truck size={20} />
                  </div>

                  <div>
                    <p className="font-semibold text-slate-800">
                      {rider.username}
                    </p>

                    <p className="text-xs text-slate-500">
                      {rider.email || "No email available"}
                    </p>
                  </div>

                </div>

                <div className="space-y-1">

                  <p className="text-sm font-medium text-slate-700">
                    {rider.orders.length} Active Order(s)
                  </p>

                  {rider.orders.map((order) => (
                    <p
                      key={order._id}
                      className="text-xs text-slate-500"
                    >
                      #{String(order._id).slice(-8)} —{" "}
                      {getStatusLabel(order.orderStatus)}
                    </p>
                  ))}

                </div>

                <div>
                  {isValidLocation(rider.currentLocation) ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                      <MapPin size={13} />
                      Location Available
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                      Location Not Available
                    </span>
                  )}
                </div>

              </div>
            ))}

          </div>
        )}

      </div>

    </div>
  );
};

export default Tracking;
