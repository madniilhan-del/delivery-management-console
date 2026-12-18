
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import DashboardLayout from "./layout/DashboardLayout";

import Dashboard from "./pages/Dashboard";
import Orders from "./pages/Orders.jsx";
import AdminRequests from "./pages/AdminRequests.jsx";
import Drivers from "./pages/Drivers.jsx";
import Deliveries from "./pages/Deliveries.jsx";
import LiveTrackingMap from "./pages/LiveTrackingMap.jsx";
import Tracking from "./pages/Tracking.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/SignUp.jsx";
import VerifyEmail from "./pages/VerifyEmail.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";

import PlaceOrder from "./pages/PlaceOrder.jsx";
import CustomerOrders from "./pages/CustomerOreders.jsx";
import OrderDetails from "./pages/OrderDetails.jsx";

// ==========================================
// PLACEHOLDER PAGES
// ==========================================

const Settings = () => (
  <h1 className="text-2xl font-bold">
    Settings Page
  </h1>
);

const AuthPlaceholder = ({ title }) => (
  <div className="flex min-h-screen items-center justify-center bg-slate-50">
    <h1 className="text-2xl font-bold text-slate-800">
      {title}
    </h1>
  </div>
);

// ==========================================
// APP
// ==========================================

const App = () => {
  return (
    <BrowserRouter>
      <Routes>

        {/* AUTHENTICATION */}

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/signup"
          element={<Signup />}
        />

        <Route
          path="/verify-email"
          element={<VerifyEmail />}
        />

        {/* RESET PASSWORD */}

        <Route
          path="/reset-password/:token"
          element={<ResetPassword />}
        />

        {/* TERMS AND PRIVACY */}

        <Route
          path="/terms"
          element={
            <AuthPlaceholder title="Terms and Conditions" />
          }
        />

        <Route
          path="/privacy"
          element={
            <AuthPlaceholder title="Privacy Policy" />
          }
        />

        {/* CUSTOMER PLACE ORDER */}

        <Route
          path="/place-order"
          element={<PlaceOrder />}
        />

        {/* DASHBOARD LAYOUT */}

        <Route element={<DashboardLayout />}>

          <Route
            path="/"
            element={<Navigate to="/dashboard" replace />}
          />

          {/* SHARED DASHBOARD */}

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          {/* ADMIN ORDERS */}

          <Route
            path="/orders"
            element={<Orders />}
          />

          {/* CUSTOMER ORDERS */}

          <Route
            path="/my-orders"
            element={<CustomerOrders />}
          />

          {/* SHARED ORDER DETAILS + CUSTOMER LIVE TRACKING */}

          <Route
            path="/orders/:id"
            element={<OrderDetails />}
          />

          {/* ADMIN / RIDER PAGES */}

          <Route
            path="/drivers"
            element={<Drivers />}
          />

          <Route
            path="/deliveries"
            element={<Deliveries />}
          />

          <Route
            path="/tracking"
            element={<LiveTrackingMap />}
          />
          <Route path="/tracking" element={<Tracking />} />

          {/* SETTINGS */}

          <Route
            path="/settings"
            element={<Settings />}
          />

          {/* ADMIN REQUESTS */}

          <Route
            path="/admin-requests"
            element={<AdminRequests />}
          />

        </Route>

        {/* UNKNOWN ROUTES */}

        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
};

export default App;
