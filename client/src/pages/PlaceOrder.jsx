
import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
  useMapEvents,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

import {
  PackagePlus,
  MapPin,
  Store,
  IndianRupee,
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle,
  Search,
  Navigation,
} from "lucide-react";

import api from "../Services/api.js";

// ==========================================
// DEFAULT MAP LOCATION
// ==========================================

const DEFAULT_POSITION = [20.5937, 78.9629];

// ==========================================
// CUSTOM MAP MARKER
// ==========================================

const customMarker = L.divIcon({
  className: "custom-location-marker",
  html: `
    <div style="
      background: #2563eb;
      width: 32px;
      height: 32px;
      border: 3px solid white;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      box-shadow: 0 2px 8px rgba(0,0,0,0.35);
    "></div>
  `,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
});

// ==========================================
// MAP CENTER CONTROLLER
// ==========================================

const MapController = ({ position }) => {
  const map = useMap();

  if (position) {
    map.setView(position, 16);
  }

  return null;
};

// ==========================================
// MAP CLICK HANDLER
// ==========================================

const MapClickHandler = ({ onSelect }) => {
  useMapEvents({
    click(event) {
      onSelect([
        event.latlng.lat,
        event.latlng.lng,
      ]);
    },
  });

  return null;
};

// ==========================================
// MAP PICKER COMPONENT
// ==========================================

const LocationMap = ({
  position,
  onSelect,
  label,
}) => {
  const mapCenter = position || DEFAULT_POSITION;

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
      <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-sm font-semibold text-slate-700">
          Select {label} on Map
        </p>

        <p className="mt-1 text-xs text-slate-500">
          Search an address or click the map to select a location.
          You can also drag the marker.
        </p>
      </div>

      <MapContainer
        center={mapCenter}
        zoom={position ? 16 : 5}
        scrollWheelZoom
        style={{
          height: "320px",
          width: "100%",
        }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController position={position} />

        <MapClickHandler onSelect={onSelect} />

        {position && (
          <Marker
            position={position}
            icon={customMarker}
            draggable
            eventHandlers={{
              dragend: (event) => {
                const marker = event.target;
                const newPosition = marker.getLatLng();

                onSelect([
                  newPosition.lat,
                  newPosition.lng,
                ]);
              },
            }}
          >
            <Popup>
              {label} Location
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
};

// ==========================================
// INITIAL FORM
// ==========================================

const initialForm = {
  totalAmount: "",
};

const PlaceOrder = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);

  const [pickupAddress, setPickupAddress] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");

  const [storeLocation, setStoreLocation] = useState(null);
  const [deliveryLocation, setDeliveryLocation] = useState(null);

  const [pickupSearchLoading, setPickupSearchLoading] =
    useState(false);

  const [deliverySearchLoading, setDeliverySearchLoading] =
    useState(false);

  const [locationLoading, setLocationLoading] =
    useState("");

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ==========================================
  // FORM CHANGE
  // ==========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  // ==========================================
  // REVERSE GEOCODING
  // COORDINATES TO ADDRESS
  // ==========================================

  const reverseGeocode = useCallback(async (latitude, longitude) => {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
    );

    if (!response.ok) {
      throw new Error("Unable to find address for this location.");
    }

    const data = await response.json();

    return data.display_name || "";
  }, []);

  // ==========================================
  // ADDRESS SEARCH
  // ADDRESS TO COORDINATES
  // ==========================================

  const searchLocation = async (type) => {
    const isPickup = type === "pickup";

    const address = isPickup
      ? pickupAddress.trim()
      : deliveryAddress.trim();

    if (!address) {
      setError(
        `Please enter the ${isPickup ? "pickup" : "delivery"} address first.`
      );
      return;
    }

    setError("");

    if (isPickup) {
      setPickupSearchLoading(true);
    } else {
      setDeliverySearchLoading(true);
    }

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(address)}`
      );

      if (!response.ok) {
        throw new Error("Location search failed.");
      }

      const data = await response.json();

      if (!data.length) {
        throw new Error(
          "Address not found. Please try a more complete address."
        );
      }

      const result = data[0];

      const position = [
        Number(result.lat),
        Number(result.lon),
      ];

      if (isPickup) {
        setStoreLocation(position);
        setPickupAddress(result.display_name);
      } else {
        setDeliveryLocation(position);
        setDeliveryAddress(result.display_name);
      }
    } catch (err) {
      setError(
        err.message || "Unable to search this location."
      );
    } finally {
      setPickupSearchLoading(false);
      setDeliverySearchLoading(false);
    }
  };

  // ==========================================
  // MAP LOCATION SELECT
  // ==========================================

  const handleMapSelect = async (type, position) => {
    const isPickup = type === "pickup";

    if (isPickup) {
      setStoreLocation(position);
    } else {
      setDeliveryLocation(position);
    }

    setLocationLoading(type);
    setError("");

    try {
      const address = await reverseGeocode(
        position[0],
        position[1]
      );

      if (isPickup) {
        setPickupAddress(address);
      } else {
        setDeliveryAddress(address);
      }
    } catch (err) {
      setError(
        err.message || "Unable to identify selected address."
      );
    } finally {
      setLocationLoading("");
    }
  };

  // ==========================================
  // PLACE ORDER
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!pickupAddress.trim() || !storeLocation) {
      setError("Please select a valid pickup location.");
      return;
    }

    if (!deliveryAddress.trim() || !deliveryLocation) {
      setError("Please select a valid delivery location.");
      return;
    }

    const amount = Number(form.totalAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Please enter a valid order amount.");
      return;
    }

    const orderData = {
      deliveryAddress: deliveryAddress.trim(),

      storeLocation: {
        latitude: storeLocation[0],
        longitude: storeLocation[1],
      },

      deliveryLocation: {
        latitude: deliveryLocation[0],
        longitude: deliveryLocation[1],
      },

      totalAmount: amount,
    };

    try {
      setLoading(true);

      const response = await api.post(
        "/orders",
        orderData
      );

      if (response.data?.success === false) {
        throw new Error(
          response.data.message || "Unable to place order."
        );
      }

      setSuccess("Your order has been placed successfully!");

      setForm(initialForm);

      setTimeout(() => {
        navigate("/my-orders");
      }, 1200);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Something went wrong while placing your order."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-4xl">

        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="mb-6 flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-600"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        {/* HEADER */}

        <div className="mb-6">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
            <PackagePlus size={25} />
          </div>

          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Place New Order
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Enter pickup and delivery details to create your order.
          </p>
        </div>

        {/* ERROR */}

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {/* SUCCESS */}

        {success && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle size={19} className="mt-0.5 shrink-0" />
            {success}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
        >

          {/* PICKUP LOCATION */}

          <section>
            <h2 className="mb-2 flex items-center gap-2 font-semibold text-slate-800">
              <Store size={19} className="text-blue-600" />
              Pickup Location
            </h2>

            <p className="mb-4 text-xs text-slate-500">
              Enter the store address from where the rider will collect your parcel.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={pickupAddress}
                onChange={(e) => {
                  setPickupAddress(e.target.value);
                  setStoreLocation(null);
                  setError("");
                }}
                placeholder="Search store or pickup address"
                className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <button
                type="button"
                onClick={() => searchLocation("pickup")}
                disabled={pickupSearchLoading}
                className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {pickupSearchLoading ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Search size={17} />
                )}
                Search
              </button>
            </div>

            <LocationMap
              label="Pickup"
              position={storeLocation}
              onSelect={(position) =>
                handleMapSelect("pickup", position)
              }
            />

            {storeLocation && (
              <p className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-700">
                <CheckCircle size={15} />
                Pickup location selected
              </p>
            )}

            {locationLoading === "pickup" && (
              <p className="mt-2 text-xs text-blue-600">
                Finding pickup address...
              </p>
            )}
          </section>

          <div className="border-t border-slate-100" />

          {/* DELIVERY LOCATION */}

          <section>
            <h2 className="mb-2 flex items-center gap-2 font-semibold text-slate-800">
              <MapPin size={19} className="text-green-600" />
              Delivery Location
            </h2>

            <p className="mb-4 text-xs text-slate-500">
              Enter your delivery address and confirm your location on the map.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={deliveryAddress}
                onChange={(e) => {
                  setDeliveryAddress(e.target.value);
                  setDeliveryLocation(null);
                  setError("");
                }}
                placeholder="Search your delivery address"
                className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <button
                type="button"
                onClick={() => searchLocation("delivery")}
                disabled={deliverySearchLoading}
                className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {deliverySearchLoading ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Search size={17} />
                )}
                Search
              </button>
            </div>

            <LocationMap
              label="Delivery"
              position={deliveryLocation}
              onSelect={(position) =>
                handleMapSelect("delivery", position)
              }
            />

            {deliveryLocation && (
              <p className="mt-3 flex items-center gap-2 text-xs font-medium text-emerald-700">
                <CheckCircle size={15} />
                Delivery location selected
              </p>
            )}

            {locationLoading === "delivery" && (
              <p className="mt-2 text-xs text-blue-600">
                Finding delivery address...
              </p>
            )}
          </section>

          <div className="border-t border-slate-100" />

          {/* ORDER AMOUNT */}

          <section>
            <h2 className="mb-4 flex items-center gap-2 font-semibold text-slate-800">
              <IndianRupee size={19} className="text-blue-600" />
              Order Amount
            </h2>

            <label className="mb-2 block text-sm font-medium text-slate-700">
              Total Amount (₹)
            </label>

            <input
              type="number"
              min="1"
              step="0.01"
              name="totalAmount"
              value={form.totalAmount}
              onChange={handleChange}
              placeholder="Enter order amount"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              required
            />
          </section>

          {/* SUBMIT */}

          <button
            type="submit"
            disabled={
              loading ||
              !storeLocation ||
              !deliveryLocation ||
              locationLoading !== ""
            }
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 size={19} className="animate-spin" />
                Placing Order...
              </>
            ) : (
              <>
                <PackagePlus size={19} />
                Place Order
              </>
            )}
          </button>

        </form>

        <div className="mt-4 flex items-start gap-2 text-xs text-slate-500">
          <Navigation size={15} className="mt-0.5 shrink-0" />
          <p>
            Please verify both locations carefully. The rider will use these
            coordinates to collect and deliver your parcel.
          </p>
        </div>

      </div>
    </div>
  );
};

export default PlaceOrder;
