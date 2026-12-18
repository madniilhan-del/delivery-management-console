
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Package,
  MapPin,
  User,
  Phone,
  CalendarDays,
  IndianRupee,
  Truck,
  CheckCircle,
  XCircle,
  Loader2,
  AlertCircle,
  Navigation,
  RefreshCw,
} from "lucide-react";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";

import L from "leaflet";

import "leaflet/dist/leaflet.css";

import api from "../Services/api.js";
import socket from "../Services/socket.js";
import { useAuth } from "../Context/AuthContext.jsx";

// ==========================================
// MAP MARKER ICONS
// ==========================================

const riderIcon = new L.Icon({
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const destinationIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

const storeIcon = new L.Icon({
  iconUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

// ==========================================
// STATUS CONFIGURATION
// ==========================================

const statusConfig = {
  placed: {
    label: "Order Placed",
    description: "Your order has been successfully placed.",
  },
  accepted: {
    label: "Order Accepted",
    description: "Admin has accepted your order.",
  },
  rider_assigned: {
    label: "Rider Assigned",
    description: "A delivery rider has been assigned.",
  },
  picked_up: {
    label: "Picked Up",
    description: "Your order is on its way.",
  },
  delivered: {
    label: "Delivered",
    description: "Your order has been delivered.",
  },
  cancelled: {
    label: "Cancelled",
    description: "This order has been cancelled.",
  },
};

const statusSteps = [
  {
    value: "placed",
    label: "Order Placed",
    icon: Package,
  },
  {
    value: "accepted",
    label: "Accepted",
    icon: CheckCircle,
  },
  {
    value: "rider_assigned",
    label: "Rider Assigned",
    icon: Truck,
  },
  {
    value: "picked_up",
    label: "Picked Up",
    icon: Navigation,
  },
  {
    value: "delivered",
    label: "Delivered",
    icon: CheckCircle,
  },
];

const statusOrder = [
  "placed",
  "accepted",
  "rider_assigned",
  "picked_up",
  "delivered",
];

// Customer can join the room before rider assignment.
const activeTrackingStatuses = [
  "placed",
  "accepted",
  "rider_assigned",
  "picked_up",
];

const formatDate = (date) => {
  if (!date) return "Not available";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// ==========================================
// VALIDATE COORDINATES
// ==========================================

const getCoordinates = (location) => {
  if (!location) return null;

  const rawLatitude = location.latitude;
  const rawLongitude = location.longitude;

  if (
    rawLatitude === null ||
    rawLatitude === undefined ||
    rawLongitude === null ||
    rawLongitude === undefined ||
    rawLatitude === "" ||
    rawLongitude === ""
  ) {
    return null;
  }

  const latitude = Number(rawLatitude);
  const longitude = Number(rawLongitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return null;
  }

  return [latitude, longitude];
};

// ==========================================
// MAP CENTER UPDATER
// ==========================================

const MapUpdater = ({ position }) => {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.setView(position, 14);
    }
  }, [position, map]);

  return null;
};

// ==========================================
// ORDER DETAILS COMPONENT
// ==========================================

const OrderDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();

  const [order, setOrder] = useState(null);
  const [riderLocation, setRiderLocation] = useState(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // USER ROLE
  // ==========================================

  const isCustomer =
    user?.role === "user" && user?.isRider !== true;

  const backPath =
    user?.role === "admin"
      ? "/orders"
      : user?.isRider
      ? "/dashboard"
      : "/my-orders";

  const backLabel =
    user?.role === "admin"
      ? "Back to Orders"
      : user?.isRider
      ? "Back to Dashboard"
      : "Back to My Orders";

  // ==========================================
  // FETCH ORDER
  // ==========================================

  const fetchOrder = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        setError("");

        const response = await api.get(`/orders/${id}`);

        const fetchedOrder = response.data?.order;

        if (!fetchedOrder) {
          throw new Error("Order details not found.");
        }

        setOrder(fetchedOrder);

        const initialRiderLocation = getCoordinates(
          fetchedOrder.assignedRider?.currentLocation
        );

        setRiderLocation(initialRiderLocation);
      } catch (err) {
        console.error("Order details error:", err);

        setError(
          err.response?.data?.message ||
            err.message ||
            "Unable to load order details."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  // ==========================================
  // SOCKET LIVE TRACKING
  // ==========================================

  useEffect(() => {
    if (!order?._id || !isCustomer) return;

    const orderId = order._id;

    // Do not join rooms for delivered or cancelled orders.
    const canJoinTrackingRoom = activeTrackingStatuses.includes(
      order.orderStatus
    );

    if (!canJoinTrackingRoom) return;

    // ======================================
    // JOIN TRACKING ROOM
    // ======================================

    const joinTrackingRoom = () => {
      socket.emit(
        "join_order_tracking",
        { orderId },
        (response) => {
          if (response?.success) {
            console.log(
              "Joined order tracking room:",
              response.orderId
            );
          } else {
            console.error(
              "Unable to join tracking room:",
              response?.message
            );
          }
        }
      );
    };

    // ======================================
    // RIDER LOCATION EVENT
    // ======================================

    const handleRiderLocation = (data) => {
      if (!data?.orderId) return;

      if (String(data.orderId) !== String(orderId)) return;

      const coordinates = getCoordinates(data.currentLocation);

      if (coordinates) {
        setRiderLocation(coordinates);
      } else {
        console.warn(
          "Received invalid rider coordinates:",
          data.currentLocation
        );
      }
    };

    // ======================================
    // ORDER STATUS EVENT
    // ======================================

    const handleOrderStatus = (data) => {
      if (!data?.orderId) return;

      if (String(data.orderId) !== String(orderId)) return;

      if (data.orderStatus) {
        setOrder((previous) => {
          if (!previous) return previous;

          return {
            ...previous,
            orderStatus: data.orderStatus,
            assignedRider:
              data.assignedRider || previous.assignedRider,
          };
        });
      } else {
        fetchOrder(true);
      }
    };

    // Register listeners before joining the room.
    socket.on("connect", joinTrackingRoom);

    socket.on(
      "rider_location_updated",
      handleRiderLocation
    );

    socket.on(
      "order_status_updated",
      handleOrderStatus
    );

    // Socket may already be connected.
    if (socket.connected) {
      joinTrackingRoom();
    }

    // ======================================
    // CLEANUP
    // ======================================

    return () => {
      socket.off("connect", joinTrackingRoom);

      socket.off(
        "rider_location_updated",
        handleRiderLocation
      );

      socket.off(
        "order_status_updated",
        handleOrderStatus
      );

      if (socket.connected) {
        socket.emit("leave_order_tracking", {
          orderId,
        });
      }
    };
  }, [
    order?._id,
    order?.orderStatus,
    isCustomer,
    fetchOrder,
  ]);

  // ==========================================
  // MAP DATA
  // ==========================================

  const deliveryCoordinates = useMemo(
    () => getCoordinates(order?.deliveryLocation),
    [order?.deliveryLocation]
  );

  const storeCoordinates = useMemo(
    () => getCoordinates(order?.storeLocation),
    [order?.storeLocation]
  );

  const mapCenter =
    riderLocation ||
    deliveryCoordinates ||
    storeCoordinates;

  const routePositions = useMemo(() => {
    if (riderLocation && deliveryCoordinates) {
      return [riderLocation, deliveryCoordinates];
    }

    return [];
  }, [riderLocation, deliveryCoordinates]);

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto h-9 w-9 animate-spin text-blue-600" />

          <p className="mt-3 text-sm text-gray-500">
            Loading order details...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // ERROR
  // ==========================================

  if (error || !order) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6">
          <AlertCircle className="h-8 w-8 text-red-600" />

          <h2 className="mt-3 text-lg font-semibold text-red-800">
            Unable to load order
          </h2>

          <p className="mt-2 text-sm text-red-700">
            {error || "Order not found."}
          </p>

          <button
            onClick={() => fetchOrder()}
            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // ORDER STATUS
  // ==========================================

  const currentStatusIndex = statusOrder.indexOf(
    order.orderStatus
  );

  const currentStatus =
    statusConfig[order.orderStatus] || statusConfig.placed;

  const isCancelled = order.orderStatus === "cancelled";

  const isDelivered = order.orderStatus === "delivered";

  const isTracking = [
    "rider_assigned",
    "picked_up",
  ].includes(order.orderStatus);

  const rider = order.assignedRider;

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to={backPath}
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600"
          >
            <ArrowLeft size={16} />
            {backLabel}
          </Link>

          <h1 className="text-2xl font-bold text-gray-900">
            Order Details
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Order #{order._id?.slice(-8).toUpperCase()}
          </p>
        </div>

        <button
          onClick={() => fetchOrder(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* CURRENT STATUS */}

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-gray-500">
              Current Order Status
            </p>

            <h2 className="mt-1 text-xl font-bold text-gray-900">
              {currentStatus.label}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {currentStatus.description}
            </p>
          </div>

          <span
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              isCancelled
                ? "bg-red-100 text-red-700"
                : isDelivered
                ? "bg-green-100 text-green-700"
                : "bg-blue-100 text-blue-700"
            }`}
          >
            {currentStatus.label}
          </span>
        </div>
      </div>

      {/* ORDER TIMELINE */}

      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900">
          Order Progress
        </h2>

        {isCancelled ? (
          <div className="mt-5 flex items-center gap-3 rounded-lg bg-red-50 p-4 text-red-700">
            <XCircle size={24} />

            <p className="text-sm font-medium">
              This order has been cancelled.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {statusSteps.map((step, index) => {
              const StepIcon = step.icon;

              const isCompleted =
                currentStatusIndex >= index;

              const isCurrent =
                currentStatusIndex === index;

              return (
                <div
                  key={step.value}
                  className="relative flex gap-4"
                >
                  {index !== statusSteps.length - 1 && (
                    <div
                      className={`absolute left-[15px] top-9 h-8 w-0.5 ${
                        currentStatusIndex > index
                          ? "bg-green-500"
                          : "bg-gray-200"
                      }`}
                    />
                  )}

                  <div
                    className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      isCompleted
                        ? "bg-green-100 text-green-600"
                        : "bg-gray-100 text-gray-400"
                    }`}
                  >
                    <StepIcon size={17} />
                  </div>

                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        isCurrent
                          ? "text-blue-600"
                          : isCompleted
                          ? "text-gray-900"
                          : "text-gray-400"
                      }`}
                    >
                      {step.label}
                    </p>

                    {isCurrent && (
                      <p className="mt-1 text-xs text-gray-500">
                        Current status
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* LIVE TRACKING MAP */}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Live Delivery Tracking
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {isTracking
                ? "Track your rider's current location."
                : isDelivered
                ? "Your order has been delivered."
                : "Live tracking will become available once a rider is assigned."}
            </p>
          </div>

          {isTracking && (
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
              <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
              Live Tracking
            </span>
          )}
        </div>

        {mapCenter ? (
          <div className="h-[350px] w-full sm:h-[420px]">
            <MapContainer
              center={mapCenter}
              zoom={14}
              scrollWheelZoom={true}
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              <MapUpdater position={mapCenter} />

              {riderLocation && (
                <Marker
                  position={riderLocation}
                  icon={riderIcon}
                >
                  <Popup>
                    <strong>Rider Location</strong>
                    <br />
                    Your rider is here.
                  </Popup>
                </Marker>
              )}

              {storeCoordinates && (
                <Marker
                  position={storeCoordinates}
                  icon={storeIcon}
                >
                  <Popup>
                    <strong>Store Location</strong>
                  </Popup>
                </Marker>
              )}

              {deliveryCoordinates && (
                <Marker
                  position={deliveryCoordinates}
                  icon={destinationIcon}
                >
                  <Popup>
                    <strong>Delivery Destination</strong>
                    <br />
                    {order.deliveryAddress}
                  </Popup>
                </Marker>
              )}

              {routePositions.length === 2 && (
                <Polyline
                  positions={routePositions}
                  pathOptions={{
                    color: "#2563eb",
                    weight: 4,
                    dashArray: "8 8",
                  }}
                />
              )}
            </MapContainer>
          </div>
        ) : (
          <div className="flex h-[300px] flex-col items-center justify-center bg-gray-50 px-5 text-center">
            <MapPin className="h-10 w-10 text-gray-300" />

            <p className="mt-3 font-medium text-gray-700">
              Location not available
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Map will appear when valid location coordinates are available.
            </p>
          </div>
        )}

        <div className="flex flex-wrap gap-5 border-t border-gray-100 p-4 text-xs text-gray-600">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-blue-600" />
            Rider
          </div>

          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-green-600" />
            Store
          </div>

          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-red-500" />
            Delivery destination
          </div>
        </div>
      </div>

      {/* RIDER INFORMATION */}

      {rider && (
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">
            Rider Information
          </h2>

          <div className="mt-4 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600">
              <User size={24} />
            </div>

            <div>
              <p className="font-semibold text-gray-900">
                {rider.username || "Assigned Rider"}
              </p>

              <p className="text-sm text-gray-500">
                Delivery Partner
              </p>
            </div>
          </div>

          {rider.phone && (
            <div className="mt-4 flex items-center gap-2 text-sm text-gray-600">
              <Phone size={16} />
              {rider.phone}
            </div>
          )}
        </div>
      )}

      {/* DELIVERY INFORMATION */}

      <div className="grid gap-5 lg:grid-cols-2">
        {/* ADDRESS */}

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <MapPin className="text-blue-600" size={20} />

            <h2 className="font-semibold text-gray-900">
              Delivery Address
            </h2>
          </div>

          <p className="mt-4 text-sm leading-6 text-gray-600">
            {order.deliveryAddress || "Address unavailable"}
          </p>
        </div>

        {/* ORDER INFORMATION */}

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-gray-900">
            Order Information
          </h2>

          <div className="mt-4 space-y-4">
            <InfoRow
              icon={CalendarDays}
              label="Order Date"
              value={formatDate(order.createdAt)}
            />

            <InfoRow
              icon={IndianRupee}
              label="Total Amount"
              value={`₹${Number(
                order.totalAmount || 0
              ).toLocaleString("en-IN")}`}
            />

            <InfoRow
              icon={Package}
              label="Order ID"
              value={order._id}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// INFO ROW
// ==========================================

const InfoRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-3">
    <Icon size={17} className="mt-0.5 text-gray-400" />

    <div className="min-w-0">
      <p className="text-xs text-gray-500">{label}</p>

      <p className="mt-1 break-all text-sm font-medium text-gray-800">
        {value}
      </p>
    </div>
  </div>
);

export default OrderDetails;
