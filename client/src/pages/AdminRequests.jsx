
import { useCallback, useEffect, useState } from "react";
import {
  RefreshCw,
  Users,
  User,
  Mail,
  ShieldCheck,
  Search,
  Loader2,
  AlertCircle,
  CheckCircle,
  Save,
} from "lucide-react";

import api from "../Services/api.js";

const getUserRole = (user) => {
  if (user.role === "admin") return "admin";
  if (user.isRider === true) return "rider";
  return "customer";
};

const roleConfig = {
  customer: {
    label: "Customer",
    className: "bg-blue-50 text-blue-700",
  },
  rider: {
    label: "Rider",
    className: "bg-amber-50 text-amber-700",
  },
  admin: {
    label: "Admin",
    className: "bg-purple-50 text-purple-700",
  },
};

const AdminRequests = () => {
  const [users, setUsers] = useState([]);
  const [selectedRoles, setSelectedRoles] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // FETCH REGISTERED USERS
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/users");

      const fetchedUsers = response.data.users || [];

      setUsers(fetchedUsers);

      const roles = {};

      fetchedUsers.forEach((user) => {
        roles[user._id] = getUserRole(user);
      });

      setSelectedRoles(roles);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to fetch registered users."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // UPDATE SELECTED ROLE
  const handleRoleChange = (userId, role) => {
    setSelectedRoles((prev) => ({
      ...prev,
      [userId]: role,
    }));
  };

  // SAVE ROLE
  const handleUpdateRole = async (user) => {
    const newRole = selectedRoles[user._id];
    const currentRole = getUserRole(user);

    if (!newRole || newRole === currentRole) return;

    const confirmed = window.confirm(
      `Change ${user.username}'s role to ${roleConfig[newRole].label}?`
    );

    if (!confirmed) return;

    try {
      setActionId(user._id);
      setError("");
      setMessage("");

      const roleData = {
        role: newRole === "admin" ? "admin" : "user",
        isRider: newRole === "rider",
      };

      const response = await api.patch(
        `/users/${user._id}/role`,
        roleData
      );

      setUsers((prev) =>
        prev.map((item) =>
          item._id === user._id
            ? {
                ...item,
                ...roleData,
              }
            : item
        )
      );

      setMessage(
        response.data.message || "User role updated successfully."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update user role."
      );

      setSelectedRoles((prev) => ({
        ...prev,
        [user._id]: currentRole,
      }));
    } finally {
      setActionId(null);
    }
  };

  const filteredUsers = users.filter((user) => {
    const query = search.toLowerCase();

    return (
      user.username?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query)
    );
  });

  const customerCount = users.filter(
    (user) => getUserRole(user) === "customer"
  ).length;

  const riderCount = users.filter(
    (user) => getUserRole(user) === "rider"
  ).length;

  const adminCount = users.filter(
    (user) => getUserRole(user) === "admin"
  ).length;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-sm text-slate-500">
            Loading registered users...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">

        {/* HEADER */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-blue-600" />
              <span className="text-sm font-semibold text-blue-600">
                ADMINISTRATION
              </span>
            </div>

            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              User Management
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              View registered users and manage their roles.
            </p>
          </div>

          <button
            onClick={fetchUsers}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>

        {/* MESSAGES */}
        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {message && (
          <div className="mb-5 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
            <CheckCircle className="h-5 w-5 shrink-0" />
            <p className="text-sm">{message}</p>
          </div>
        )}

        {/* STATISTICS */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Total Users",
              count: users.length,
              icon: Users,
              color: "text-blue-600",
              bg: "bg-blue-50",
            },
            {
              label: "Customers",
              count: customerCount,
              icon: User,
              color: "text-sky-600",
              bg: "bg-sky-50",
            },
            {
              label: "Riders",
              count: riderCount,
              icon: Users,
              color: "text-amber-600",
              bg: "bg-amber-50",
            },
            {
              label: "Admins",
              count: adminCount,
              icon: ShieldCheck,
              color: "text-purple-600",
              bg: "bg-purple-50",
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">
                      {item.label}
                    </p>
                    <h2 className="mt-1 text-3xl font-bold text-slate-900">
                      {item.count}
                    </h2>
                  </div>

                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.bg}`}
                  >
                    <Icon className={`h-6 w-6 ${item.color}`} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* SEARCH */}
        <div className="mb-5 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
          <Search className="h-5 w-5 text-slate-400" />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users by name or email..."
            className="w-full bg-transparent text-sm text-slate-700 outline-none"
          />
        </div>

        {/* USER LIST */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold text-slate-900">
              Registered Users ({filteredUsers.length})
            </h2>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <Users className="mx-auto mb-3 h-10 w-10 text-slate-300" />

              <h3 className="font-semibold text-slate-800">
                No Users Found
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                No registered users match your search.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredUsers.map((user) => {
                const currentRole = getUserRole(user);
                const selectedRole =
                  selectedRoles[user._id] || currentRole;

                const isUpdating = actionId === user._id;

                return (
                  <div
                    key={user._id}
                    className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between"
                  >
                    {/* USER DETAILS */}
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100">
                        <User className="h-5 w-5 text-blue-600" />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-slate-900">
                          {user.username}
                        </h3>

                        <p className="mt-1 flex items-center gap-2 break-all text-xs text-slate-500">
                          <Mail className="h-3.5 w-3.5 shrink-0" />
                          {user.email}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          ID: {user._id.slice(-8)}
                        </p>
                      </div>
                    </div>

                    {/* ROLE MANAGEMENT */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <span
                        className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${roleConfig[currentRole].className}`}
                      >
                        Current: {roleConfig[currentRole].label}
                      </span>

                      <select
                        value={selectedRole}
                        onChange={(e) =>
                          handleRoleChange(
                            user._id,
                            e.target.value
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500"
                      >
                        <option value="customer">Customer</option>
                        <option value="rider">Rider</option>
                        <option value="admin">Admin</option>
                      </select>

                      <button
                        onClick={() => handleUpdateRole(user)}
                        disabled={
                          isUpdating ||
                          selectedRole === currentRole
                        }
                        className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {isUpdating ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}

                        Update
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminRequests;
