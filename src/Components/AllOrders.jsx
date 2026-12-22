import { useEffect, useState } from "react";
import { getAdminOrders, updateOrderStatus } from "../Api/Api";
import Navbar from "./Navbar";
import Backcomp from "./Backcomp";

const ORDER_STATUS_OPTIONS = [
  "Pending",
  "Confirmed",
  "Preparing",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];

function AllOrders() {
  const [orders, setOrders] = useState([]);
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    getAdminOrders()
      .then((data) => setOrders(Array.isArray(data) ? data : []))
      .catch((err) => console.error("Error fetching orders:", err));
  }, []);

  const handleStatusChange = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    try {
      const updated = await updateOrderStatus(orderId, newStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: updated.status } : o))
      );
    } catch (err) {
      console.error("Failed to update order status:", err);
      alert("Admin permission required to update order status.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <>
      <div className="w-full">
        <Navbar />
      </div>

      <div className="absolute top-20 left-4 z-40">
        <Backcomp />
      </div>

      <div className="min-h-screen bg-gray-100 p-4 md:p-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-center text-gray-900 mb-8">
            📦 Customer Orders Management
          </h1>

          {orders.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center text-gray-500 shadow-sm">
              No customer orders recorded yet.
            </div>
          ) : (
            <div className="space-y-6">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6"
                >
                  <div className="flex flex-col md:flex-row justify-between gap-4 border-b border-gray-100 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-2xl font-bold text-gray-900">
                          {order.order_number || `Order #${order.id}`}
                        </h2>
                        {order.payment_status && (
                          <span
                            className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                              order.payment_status === "Paid"
                                ? "bg-green-100 text-green-800"
                                : order.payment_status === "Failed"
                                ? "bg-red-100 text-red-800"
                                : "bg-yellow-100 text-yellow-800"
                            }`}
                          >
                            Payment: {order.payment_status}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500">
                        {new Date(order.added_on || order.created_at).toLocaleString()}
                        {order.razorpay_payment_id && (
                          <span className="ml-2 font-mono text-xs text-gray-600">
                            (Txn: {order.razorpay_payment_id})
                          </span>
                        )}
                      </p>
                      <p className="text-sm text-gray-700 mt-1">
                        👤 {order.user?.full_name || "Customer"} ({order.user?.email})
                      </p>
                      {order.address_detail && (
                        <p className="text-xs text-gray-500 mt-1">
                          📍 {order.address_detail.house_no}, {order.address_detail.street},{" "}
                          {order.address_detail.city}, {order.address_detail.state} -{" "}
                          {order.address_detail.pincode}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-semibold text-gray-500 uppercase">
                          Status:
                        </label>
                        <select
                          value={order.status || "Confirmed"}
                          disabled={updatingId === order.id}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          className="border border-gray-300 rounded-xl px-3 py-1.5 text-sm font-semibold bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-400"
                        >
                          {ORDER_STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <span className="bg-red-50 text-red-700 border border-red-200 px-4 py-1.5 rounded-full font-bold text-base">
                        ₹{order.total}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4">
                    <h3 className="text-sm font-semibold text-gray-600 uppercase mb-3">
                      Items Ordered
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                      {order.items?.map((item, index) => (
                        <div
                          key={index}
                          className="bg-gray-50 border border-gray-100 rounded-xl p-3.5 flex justify-between items-center"
                        >
                          <span className="font-semibold text-gray-800">
                            {item.category?.name || "Item"}
                          </span>
                          <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2.5 py-1 rounded-full">
                            × {item.quantity}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default AllOrders;
