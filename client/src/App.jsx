
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import DashboardLayout from "./layout/DashboardLayout";
import Dashboard from "./pages/Dashboard";

import Login from "./pages/Login.jsx";
import Signup from "./pages/SignUp.jsx";
import VerifyEmail from "./pages/VerifyEmail.jsx";

const Orders = () => <h1 className="text-2xl font-bold">Orders Page</h1>;
const Drivers = () => <h1 className="text-2xl font-bold">Drivers Page</h1>;
const Deliveries = () => <h1 className="text-2xl font-bold">Deliveries Page</h1>;
const Tracking = () => <h1 className="text-2xl font-bold">Live Tracking Page</h1>;
const Settings = () => <h1 className="text-2xl font-bold">Settings Page</h1>;

const AuthPlaceholder = ({ title }) => (
  <div className="flex min-h-screen items-center justify-center bg-slate-50">
    <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
  </div>
);

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Authentication */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        
        <Route
          path="/forgot-password"
          element={<AuthPlaceholder title="Forgot Password" />}
        />
        <Route
          path="/terms"
          element={<AuthPlaceholder title="Terms and Conditions" />}
        />
        <Route
          path="/privacy"
          element={<AuthPlaceholder title="Privacy Policy" />}
        />

        {/* Dashboard */}
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/drivers" element={<Drivers />} />
          <Route path="/deliveries" element={<Deliveries />} />
          <Route path="/tracking" element={<Tracking />} />
          <Route path="/settings" element={<Settings />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
