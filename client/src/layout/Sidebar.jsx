
import { useState } from "react";
import { NavLink } from "react-router-dom";

import { useAuth } from "../Context/AuthContext.jsx";

import {
  LayoutDashboard,
  ClipboardList,
  Users,
  Truck,
  MapPinned,
  Settings,
  Menu,
  X,
  Package,
  ChevronRight,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";

// ==========================================
// ADMIN NAVIGATION
// ==========================================

const adminNavigation = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Orders", path: "/orders", icon: ClipboardList },
  { name: "Drivers", path: "/drivers", icon: Users },
  { name: "Deliveries", path: "/deliveries", icon: Truck },
  { name: "Live Tracking", path: "/tracking", icon: MapPinned },
  { name: "Admin Requests", path: "/admin-requests", icon: ShieldCheck },
  { name: "Settings", path: "/settings", icon: Settings },
];

// ==========================================
// RIDER NAVIGATION
// ==========================================

const riderNavigation = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "Orders", path: "/orders", icon: ClipboardList },
  { name: "Settings", path: "/settings", icon: Settings },
];

// ==========================================
// CUSTOMER NAVIGATION
// ==========================================

const customerNavigation = [
  { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { name: "My Orders", path: "/my-orders", icon: ShoppingBag },
  { name: "Settings", path: "/settings", icon: Settings },
];

// ==========================================
// SIDEBAR
// ==========================================

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);

  const { user } = useAuth();

  const closeSidebar = () => setIsOpen(false);

  const isAdmin = user?.role === "admin";

  const isRider =
    user?.role === "user" && user?.isRider === true;

  const isCustomer =
    user?.role === "user" && user?.isRider !== true;

  const navigation = isAdmin
    ? adminNavigation
    : isRider
      ? riderNavigation
      : isCustomer
        ? customerNavigation
        : [];

  const roleLabel = isAdmin
    ? "ADMIN PANEL"
    : isRider
      ? "RIDER PANEL"
      : "CUSTOMER PANEL";

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed left-4 top-4 z-40 rounded-lg bg-gray-900 p-2.5 text-white shadow-lg transition hover:bg-blue-600 lg:hidden"
        aria-label="Open navigation menu"
      >
        <Menu size={22} />
      </button>

      {/* Mobile Overlay */}
      {isOpen && (
        <div
          onClick={closeSidebar}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-[260px] flex-col border-r border-gray-800 bg-[#111827] text-white transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="flex h-[76px] items-center justify-between border-b border-gray-800 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-lg shadow-blue-600/20">
              <Package size={23} />
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-wide">
                Delivery<span className="text-blue-400">Pro</span>
              </h1>

              <p className="text-[11px] tracking-wider text-gray-400">
                MANAGEMENT CONSOLE
              </p>
            </div>
          </div>

          {/* Mobile Close Button */}
          <button
            onClick={closeSidebar}
            className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-800 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X size={21} />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-[2px] text-gray-500">
            Main Menu
          </p>

          <p className="mb-4 px-3 text-[10px] font-semibold tracking-wider text-blue-400">
            {roleLabel}
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={closeSidebar}
                  className={({ isActive }) =>
                    `group flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                        : "text-gray-400 hover:bg-gray-800 hover:text-white"
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-3">
                        <Icon
                          size={19}
                          className={
                            isActive
                              ? "text-white"
                              : "text-gray-400 group-hover:text-white"
                          }
                        />

                        <span>{item.name}</span>
                      </div>

                      {isActive && <ChevronRight size={17} />}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-gray-800 p-4">
          <div className="flex items-center justify-center gap-2 py-2 text-xs text-gray-500">
            <Package size={14} />
            DeliveryPro v1.0.0
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
