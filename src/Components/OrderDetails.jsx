import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getOrderDetails, resolveMediaUrl } from "../Api/Api";

const STATUS_BADGE = {
  Pending: "bg-yellow-100 text-yellow-800",
  Confirmed: "bg-blue-100 text-blue-800",
  Preparing: "bg-indigo-100 text-indigo-800",
  "Out for Delivery": "bg-purple-100 text-purple-800",
  Delivered: "bg-green-100 text-green-800",
  Cancelled: "bg-red-100 text-red-800",
};

const PAYMENT_BADGE = {
  Paid: "bg-green-100 text-green-800",
  Pending: "bg-yellow-100 text-yellow-800",
  Failed: "bg-red-100 text-red-800",
  Refunded: "bg-gray-100 text-gray-800",
};

function OrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    const fetchOrder = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await getOrderDetails(id);
        setOrder(data);
      } catch (err) {
        setError(
          err?.response?.data?.detail ||
            err?.response?.data?.error ||
            "Unable to load order details."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-600 font-medium">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow p-8 max-w-md w-full text-center">
          <h2 className="text-xl font-bold text-gray-800 mb-2">
            Order Not Found
          </h2>
          <p className="text-gray-500 mb-6">{error}</p>
          <button
            onClick={() => navigate("/orders")}
            className="py-2.5 px-6 bg-orange-600 text-white font-semibold rounded-xl hover:bg-orange-700 transition"
          >
            Back to My Orders
          </button>
        </div>
      </div>
    );
  }

  const addr = order.address_detail;

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <button
          onClick={() => navigate("/orders")}
          className="text-sm font-medium text-orange-600 hover:text-orange-700 mb-4 inline-flex items-center gap-1"
        >
          &larr; Back to My Orders
        </button>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
            <div>
              <h1 className="text-2xl font-extrabold text-gray-900">
                {order.order_number || `Order #${order.id}`}
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Placed on {new Date(order.created_at).toLocaleString()}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  STATUS_BADGE[order.status] || "bg-gray-100 text-gray-800"
                }`}
              >
                Order: {order.status}
              </span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold ${
                  PAYMENT_BADGE[order.payment_status] ||
                  "bg-gray-100 text-gray-800"
                }`}
              >
                Payment: {order.payment_status || "Pending"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 text-sm">
            <div>
              <h3 className="font-bold text-gray-800 mb-2">Delivery Address</h3>
              {addr ? (
                <div className="text-gray-600 space-y-0.5">
                  <p className="font-semibold text-gray-900">
                    {addr.full_name} ({addr.phone_number})
                  </p>
                  <p>
                    {addr.house_no}, {addr.street}
                  </p>
                  <p>
                    {addr.city}, {addr.state} - {addr.pincode}
                  </p>
                </div>
              ) : (
                <p className="text-gray-400">No address attached.</p>
              )}
              {order.order_notes && (
                <div className="mt-3 p-3 bg-orange-50 rounded-xl text-xs text-orange-900">
                  <span className="font-semibold">Notes:</span>{" "}
                  {order.order_notes}
                </div>
              )}
            </div>

            <div>
              <h3 className="font-bold text-gray-800 mb-2">Payment Details</h3>
              <div className="space-y-1.5 text-gray-600">
                <div className="flex justify-between">
                  <span>Payment Status</span>
                  <span className="font-semibold text-gray-900">
                    {order.payment_status || "Pending"}
                  </span>
                </div>
                {order.razorpay_payment_id && (
                  <div className="flex justify-between">
                    <span>Transaction ID</span>
                    <span className="font-mono text-xs text-gray-800">
                      {order.razorpay_payment_id}
                    </span>
                  </div>
                )}
                {order.razorpay_order_id && (
                  <div className="flex justify-between">
                    <span>Razorpay Order</span>
                    <span className="font-mono text-xs text-gray-800">
                      {order.razorpay_order_id}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Items */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">
            Ordered Items
          </h2>
          <div className="divide-y divide-gray-100">
            {(order.items || []).map((item) => {
              const dish = item.category || {};
              const unitPrice = Number(item.unit_price || dish.price || 0);
              return (
                <div
                  key={item.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    <img
                      src={resolveMediaUrl(dish.img)}
                      alt={dish.name}
                      className="w-14 h-14 rounded-xl object-cover border border-gray-100"
                    />
                    <div>
                      <p className="font-semibold text-gray-900">{dish.name}</p>
                      <p className="text-xs text-gray-500">
                        ₹{unitPrice.toFixed(2)} &times; {item.quantity}
                      </p>
                    </div>
                  </div>
                  <p className="font-bold text-gray-900">
                    ₹{Number(item.total_price || unitPrice * item.quantity).toFixed(2)}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="border-t border-gray-200 mt-4 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>₹{Number(order.subtotal || order.total || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Delivery Charge</span>
              <span>₹{Number(order.delivery_charge || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Tax (GST)</span>
              <span>₹{Number(order.tax || 0).toFixed(2)}</span>
            </div>
            {Number(order.discount || 0) > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount</span>
                <span>-₹{Number(order.discount).toFixed(2)}</span>
              </div>
            )}
            <div className="border-t border-gray-200 pt-2 flex justify-between text-base font-extrabold text-gray-900">
              <span>Grand Total</span>
              <span className="text-orange-600">
                ₹{Number(order.total || 0).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OrderDetails;
