
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Search,
  Bell,
  Menu,
  X,
  Package,
  LogOut,
  User,
  ChevronDown,
} from "lucide-react";

import { useAuth } from "../Context/AuthContext.jsx";

const Navbar = ({ onMenuClick, isMobileMenuOpen }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const { user, logOutUser, isAuthenticated, loading } = useAuth();

  const navigate = useNavigate();

  // Logout Handler
  const handleLogout = async () => {
    try {
      await logOutUser();
      setShowProfileMenu(false);
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const notifications = [
    {
      id: 1,
      title: "New order received",
      description: "Order #ORD-1024 has been placed.",
      time: "2 min ago",
    },
    {
      id: 2,
      title: "Delivery completed",
      description: "Order #ORD-1021 was delivered.",
      time: "15 min ago",
    },
    {
      id: 3,
      title: "Driver status updated",
      description: "Rahul is now available.",
      time: "1 hour ago",
    },
  ];

  const username = user?.username || user?.name || "User";
  const email = user?.email || "";
  const avatarLetter = username.charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-lg">

      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">

        {/* Left Section */}
        <div className="flex items-center gap-3">

          <button
            onClick={onMenuClick}
            className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          {/* Mobile Logo */}
          <Link to="/dashboard" className="flex items-center gap-2 lg:hidden">

            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Package size={20} />
            </div>

            <span className="text-base font-bold text-slate-900">
              Delivery<span className="text-blue-600">Pro</span>
            </span>

          </Link>

          {/* Desktop Title */}
          <div className="hidden lg:block">
            <h1 className="text-lg font-semibold text-slate-900">
              Delivery Management
            </h1>

            <p className="text-xs text-slate-500">
              Manage your delivery operations
            </p>
          </div>

        </div>

        {/* Desktop Search */}
        <div className="hidden max-w-md flex-1 md:block">
          <div className="relative">

            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search orders, drivers..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
            />

          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-2 sm:gap-3">

          {/* Authentication Section */}
          {!loading && (
            <>
              {isAuthenticated ? (

                /* Logged In User */
                <div className="relative">

                  <button
                    onClick={() =>
                      setShowProfileMenu((prev) => !prev)
                    }
                    className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-slate-100 sm:px-3 sm:py-2"
                  >

                    {/* Avatar */}
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                      {avatarLetter}
                    </div>

                    {/* User Details */}
                    <div className="hidden text-left sm:block">

                      <p className="max-w-32 truncate text-sm font-semibold text-slate-800">
                        {username}
                      </p>

                      <p className="max-w-32 truncate text-xs text-slate-500">
                        {email}
                      </p>

                    </div>

                    <ChevronDown
                      size={16}
                      className={`hidden text-slate-500 transition sm:block ${
                        showProfileMenu ? "rotate-180" : ""
                      }`}
                    />

                  </button>

                  {/* Profile Dropdown */}
                  {showProfileMenu && (
                    <div className="absolute right-0 mt-3 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">

                      <div className="border-b border-slate-100 p-4">

                        <p className="font-semibold text-slate-900">
                          {username}
                        </p>

                        <p className="mt-1 truncate text-xs text-slate-500">
                          {email}
                        </p>

                        <span className="mt-2 inline-block rounded-full bg-blue-50 px-2 py-1 text-xs font-medium capitalize text-blue-600">
                          {user?.role || "User"}
                        </span>

                      </div>

                      <div className="p-2">

                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            navigate("/profile");
                          }}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 transition hover:bg-slate-100"
                        >
                          <User size={17} />
                          My Profile
                        </button>

                        <button
                          onClick={handleLogout}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
                        >
                          <LogOut size={17} />
                          Logout
                        </button>

                      </div>

                    </div>
                  )}

                </div>

              ) : (

                /* Guest User */
                <div className="flex items-center gap-2">

                  <Link
                    to="/login"
                    className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-blue-600"
                  >
                    Login
                  </Link>

                  <Link
                    to="/signup"
                    className="rounded-xl bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 sm:px-4"
                  >
                    Sign Up
                  </Link>

                </div>

              )}
            </>
          )}

          {/* Mobile Search */}
          <button
            onClick={() => setShowMobileSearch((prev) => !prev)}
            className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 md:hidden"
            aria-label="Toggle search"
          >
            <Search size={20} />
          </button>

          {/* Notifications */}
          <div className="relative">

            <button
              onClick={() => setShowNotifications((prev) => !prev)}
              className="relative rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100"
              aria-label="Notifications"
            >
              <Bell size={20} />

              <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-red-500" />
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-3 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">

                <div className="flex items-center justify-between border-b border-slate-100 p-4">

                  <h3 className="font-semibold text-slate-900">
                    Notifications
                  </h3>

                  <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-600">
                    3 New
                  </span>

                </div>

                <div className="max-h-80 overflow-y-auto">

                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className="border-b border-slate-100 p-4 transition hover:bg-slate-50"
                    >

                      <p className="text-sm font-semibold text-slate-800">
                        {notification.title}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {notification.description}
                      </p>

                      <p className="mt-2 text-[11px] text-slate-400">
                        {notification.time}
                      </p>

                    </div>
                  ))}

                </div>

                <button className="w-full p-3 text-sm font-medium text-blue-600 transition hover:bg-blue-50">
                  View all notifications
                </button>

              </div>
            )}

          </div>

        </div>

      </div>

      {/* Mobile Search */}
      {showMobileSearch && (
        <div className="border-t border-slate-100 px-4 py-3 md:hidden">

          <div className="relative">

            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search orders, drivers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
            />

          </div>

        </div>
      )}

    </header>
  );
};

export default Navbar;
