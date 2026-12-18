
import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";

import L from "leaflet";
import {
  MapPin,
  Navigation,
  PackageCheck,
  Truck,
  AlertCircle,
} from "lucide-react";

import socket from "../Services/socket.js";

// ==========================================
// 1. LOCATION VALIDATION
// ==========================================

const isValidLocation = (location) => {
  return (
    location &&
    typeof location.latitude === "number" &&
    typeof location.longitude === "number" &&
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude) &&
    location.latitude >= -90 &&
    location.latitude <= 90 &&
    location.longitude >= -180 &&
    location.longitude <= 180
  );
};

// ==========================================
// 2. CUSTOM MAP MARKERS
// ==========================================

const createMarkerIcon = (color, symbol) => {
  return L.divIcon({
    className: "custom-map-marker",
    html: `
      <div style="
        width: 38px;
        height: 38px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: ${color};
        border: 3px solid white;
        border-radius: 50%;
        box-shadow: 0 3px 10px rgba(0,0,0,0.25);
        color: white;
        font-size: 17px;
        font-weight: bold;
      ">
        ${symbol}
      </div>
    `,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });
};

const riderIcon = createMarkerIcon("#2563eb", "R");
const storeIcon = createMarkerIcon("#16a34a", "S");
const deliveryIcon = createMarkerIcon("#dc2626", "D");

// ==========================================
// 3. MAP CENTER CONTROLLER
// ==========================================

const MapController = ({ location }) => {
  const map = useMap();

  useEffect(() => {
    if (isValidLocation(location)) {
      map.setView(
        [location.latitude, location.longitude],
        map.getZoom(),
        { animate: true }
      );
    }
  }, [location?.latitude, location?.longitude, map]);

  return null;
};

// ==========================================
// 4. STATUS LABEL
// ==========================================

const getStatusLabel = (status) => {
  const labels = {
    rider_assigned: "Rider Assigned",
    picked_up: "Order Picked Up",
    delivered: "Delivered",
  };

  return labels[status] || "Waiting for Rider";
};

// ==========================================
// 5. MAIN LIVE TRACKING COMPONENT
// ==========================================

const LiveTrackingMap = ({
  orderId,
  storeLocation,
  deliveryLocation,
  initialRiderLocation = null,
}) => {
  const [riderLocation, setRiderLocation] = useState(
    isValidLocation(initialRiderLocation)
      ? initialRiderLocation
      : null
  );

  const [orderStatus, setOrderStatus] = useState(
    "rider_assigned"
  );

  const [connectionError, setConnectionError] = useState("");
  const [trackingJoined, setTrackingJoined] = useState(false);

  // ========================================
  // INITIAL RIDER LOCATION
  // ========================================

  useEffect(() => {
    if (isValidLocation(initialRiderLocation)) {
      setRiderLocation(initialRiderLocation);
    }
  }, [
    initialRiderLocation?.latitude,
    initialRiderLocation?.longitude,
  ]);

  // ========================================
  // SOCKET.IO LIVE TRACKING
  // ========================================

  useEffect(() => {
    if (!orderId) {
      setConnectionError("Order ID is missing.");
      return;
    }

    let isMounted = true;

    const joinTrackingRoom = () => {
      socket.emit(
        "join_order_tracking",
        String(orderId),
        (response) => {
          if (!isMounted) return;

          if (response?.success) {
            setTrackingJoined(true);
            setConnectionError("");

            if (response.orderStatus) {
              setOrderStatus(response.orderStatus);
            }
          } else {
            setTrackingJoined(false);
            setConnectionError(
              response?.message || "Unable to start tracking."
            );
          }
        }
      );
    };

    // Listen for rider location updates.
    const handleRiderLocation = (data) => {
      if (
        String(data?.orderId) !== String(orderId) ||
        !isValidLocation(data?.currentLocation)
      ) {
        return;
      }

      setRiderLocation(data.currentLocation);
    };

    // Listen for order status updates.
    const handleOrderStatus = (order) => {
      if (String(order?._id) !== String(orderId)) {
        return;
      }

      if (order.orderStatus) {
        setOrderStatus(order.orderStatus);
      }
    };

    socket.on(
      "rider_location_updated",
      handleRiderLocation
    );

    socket.on(
      "order_status_updated",
      handleOrderStatus
    );

    // Rejoin after socket reconnection.
    socket.on("connect", joinTrackingRoom);

    // Join immediately if already connected.
    if (socket.connected) {
      joinTrackingRoom();
    } else {
      setConnectionError("Connecting to live tracking...");
    }

    return () => {
      isMounted = false;

      socket.off(
        "rider_location_updated",
        handleRiderLocation
      );

      socket.off(
        "order_status_updated",
        handleOrderStatus
      );

      socket.off("connect", joinTrackingRoom);

      if (socket.connected) {
        socket.emit(
          "leave_order_tracking",
          String(orderId)
        );
      }
    };
  }, [orderId]);

  // ========================================
  // MAP CENTER
  // ========================================

  const mapCenter = useMemo(() => {
    if (isValidLocation(riderLocation)) {
      return [
        riderLocation.latitude,
        riderLocation.longitude,
      ];
    }

    if (isValidLocation(storeLocation)) {
      return [
        storeLocation.latitude,
        storeLocation.longitude,
      ];
    }

    if (isValidLocation(deliveryLocation)) {
      return [
        deliveryLocation.latitude,
        deliveryLocation.longitude,
      ];
    }

    return [21.1458, 79.0882];
  }, [
    riderLocation?.latitude,
    riderLocation?.longitude,
    storeLocation?.latitude,
    storeLocation?.longitude,
    deliveryLocation?.latitude,
    deliveryLocation?.longitude,
  ]);

  // ========================================
  // CURRENT DESTINATION
  // ========================================

  const destination =
    orderStatus === "picked_up"
      ? deliveryLocation
      : storeLocation;

  const routePositions =
    isValidLocation(riderLocation) &&
    isValidLocation(destination)
      ? [
          [
            riderLocation.latitude,
            riderLocation.longitude,
          ],
          [
            destination.latitude,
            destination.longitude,
          ],
        ]
      : [];

  // ========================================
  // UI
  // ========================================

  return (
    <div className="w-full space-y-4">

      {/* TRACKING HEADER */}

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Live Order Tracking
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Order #{String(orderId).slice(-8)}
          </p>
        </div>

        <div className="flex items-center gap-2">

          <span
            className={`h-2.5 w-2.5 rounded-full ${
              trackingJoined
                ? "bg-green-500"
                : "bg-amber-500"
            }`}
          />

          <span className="text-sm font-medium text-slate-600">
            {trackingJoined
              ? "Live Connected"
              : "Connecting..."}
          </span>

        </div>
      </div>

      {/* ORDER STATUS */}

      <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">

        <div className="rounded-lg bg-blue-100 p-2 text-blue-600">
          {orderStatus === "delivered" ? (
            <PackageCheck size={22} />
          ) : (
            <Truck size={22} />
          )}
        </div>

        <div>
          <p className="text-xs font-medium text-blue-600">
            CURRENT ORDER STATUS
          </p>

          <p className="font-semibold text-slate-800">
            {getStatusLabel(orderStatus)}
          </p>
        </div>

      </div>

      {/* CONNECTION ERROR */}

      {connectionError && (
        <div className="flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
          <AlertCircle size={18} />
          {connectionError}
        </div>
      )}

      {/* MAP */}

      <div className="relative z-0 h-[420px] w-full overflow-hidden rounded-xl border border-slate-200 shadow-sm">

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

          <MapController location={riderLocation} />

          {/* STORE MARKER */}

          {isValidLocation(storeLocation) && (
            <Marker
              position={[
                storeLocation.latitude,
                storeLocation.longitude,
              ]}
              icon={storeIcon}
            >
              <Popup>
                <strong>Store / Pickup Location</strong>
              </Popup>
            </Marker>
          )}

          {/* CUSTOMER DELIVERY MARKER */}

          {isValidLocation(deliveryLocation) && (
            <Marker
              position={[
                deliveryLocation.latitude,
                deliveryLocation.longitude,
              ]}
              icon={deliveryIcon}
            >
              <Popup>
                <strong>Your Delivery Location</strong>
              </Popup>
            </Marker>
          )}

          {/* RIDER MARKER */}

          {isValidLocation(riderLocation) && (
            <Marker
              position={[
                riderLocation.latitude,
                riderLocation.longitude,
              ]}
              icon={riderIcon}
            >
              <Popup>
                <div>
                  <strong>Delivery Rider</strong>
                  <p className="text-sm">
                    Current live location
                  </p>
                </div>
              </Popup>
            </Marker>
          )}

          {/* STRAIGHT-LINE INDICATOR */}

          {routePositions.length === 2 && (
            <Polyline
              positions={routePositions}
              pathOptions={{
                color: "#2563eb",
                weight: 4,
                opacity: 0.7,
                dashArray: "8 8",
              }}
            />
          )}

        </MapContainer>

      </div>

      {/* MAP LEGEND */}

      <div className="flex flex-wrap gap-x-5 gap-y-3 rounded-xl border border-slate-200 bg-white p-4">

        <div className="flex items-center gap-2 text-sm text-slate-600">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
            R
          </span>
          Rider
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-600">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-green-600 text-xs font-bold text-white">
            S
          </span>
          Store
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-600">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white">
            D
          </span>
          Delivery
        </div>

      </div>

      {/* RIDER LOCATION DETAILS */}

      {isValidLocation(riderLocation) && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">

          <div className="mb-2 flex items-center gap-2">
            <Navigation size={18} className="text-blue-600" />

            <h3 className="font-semibold text-slate-800">
              Rider Current Coordinates
            </h3>
          </div>

          <p className="text-sm text-slate-500">
            Latitude: {riderLocation.latitude.toFixed(6)}
          </p>

          <p className="text-sm text-slate-500">
            Longitude: {riderLocation.longitude.toFixed(6)}
          </p>

        </div>
      )}

    </div>
  );
};

export default LiveTrackingMap;
