
import { useState } from "react";
import {
  Search,
  Eye,
  SlidersHorizontal,
  Package,
  ChevronDown,
} from "lucide-react";

const ordersData = [
  {
    id: "ORD-1024",
    customer: "Rahul Sharma",
    email: "rahul@gmail.com",
    date: "16 Dec 2026",
    amount: "₹1,250",
    status: "In Transit",
  },
  {
    id: "ORD-1025",
    customer: "Aman Khan",
    email: "aman@gmail.com",
    date: "16 Dec 2026",
    amount: "₹850",
    status: "Delivered",
  },
  {
    id: "ORD-1026",
    customer: "Priya Patel",
    email: "priya@gmail.com",
    date: "15 Dec 2026",
    amount: "₹2,400",
    status: "Pending",
  },
  {
    id: "ORD-1027",
    customer: "Arjun Verma",
    email: "arjun@gmail.com",
    date: "15 Dec 2026",
    amount: "₹1,600",
    status: "Cancelled",
  },
  {
    id: "ORD-1028",
    customer: "Sara Khan",
    email: "sara@gmail.com",
    date: "14 Dec 2026",
    amount: "₹3,200",
    status: "Delivered",
  },
];

const statusStyles = {
  Delivered: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  "In Transit": "bg-blue-50 text-blue-700 ring-blue-600/20",
  Pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
  Cancelled: "bg-red-50 text-red-700 ring-red-600/20",
};

const RecentOrders = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");

  const filteredOrders = ordersData.filter((order) => {
    const matchesSearch =
      order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customer.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      selectedStatus === "All" || order.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  const handleViewOrder = (orderId) => {
    alert(`Viewing order: ${orderId}`);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">

        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Recent Orders
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Track and manage your latest orders.
          </p>
        </div>

        <button className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600">
          View All
          <Eye size={16} />
        </button>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">

        <div className="relative w-full sm:max-w-xs">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order or customer..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
          />
        </div>

        <div className="relative w-full sm:w-48">
          <SlidersHorizontal
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-600 outline-none transition focus:border-blue-500"
          >
            <option value="All">All Status</option>
            <option value="Pending">Pending</option>
            <option value="In Transit">In Transit</option>
            <option value="Delivered">Delivered</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <ChevronDown
            size={16}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[750px] text-left">

          <thead className="bg-slate-50">
            <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-6 py-4">Order ID</th>
              <th className="px-6 py-4">Customer</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4">Amount</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {filteredOrders.length > 0 ? (
              filteredOrders.map((order) => (
                <tr
                  key={order.id}
                  className="transition hover:bg-slate-50/80"
                >
                  <td className="px-6 py-4">
                    <span className="font-semibold text-blue-600">
                      {order.id}
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-600">
                        {order.customer.charAt(0)}
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {order.customer}
                        </p>
                        <p className="text-xs text-slate-400">
                          {order.email}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4 text-sm text-slate-500">
                    {order.date}
                  </td>

                  <td className="px-6 py-4 text-sm font-semibold text-slate-800">
                    {order.amount}
                  </td>

                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                        statusStyles[order.status]
                      }`}
                    >
                      <span className="mr-2 h-1.5 w-1.5 rounded-full bg-current" />
                      {order.status}
                    </span>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleViewOrder(order.id)}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                      aria-label={`View ${order.id}`}
                    >
                      <Eye size={18} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="px-6 py-12 text-center">
                  <Package
                    size={32}
                    className="mx-auto mb-3 text-slate-300"
                  />
                  <p className="font-medium text-slate-600">
                    No orders found
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Try changing your search or filter.
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="border-t border-slate-100 px-5 py-4 sm:px-6">
        <p className="text-xs text-slate-500">
          Showing {filteredOrders.length} of {ordersData.length} orders
        </p>
      </div>
    </div>
  );
};

export default RecentOrders;
