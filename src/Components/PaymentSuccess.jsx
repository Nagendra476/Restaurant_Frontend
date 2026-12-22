import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

function PaymentSuccess() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const order = state?.order;

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-lg border border-green-100 max-w-lg w-full p-8 text-center">
        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl font-bold">
          &#10003;
        </div>
        <h1 className="text-2xl font-extrabold text-gray-900 mb-2">
          Payment Successful!
        </h1>
        <p className="text-gray-600 mb-6">
          Thank you for your order. Your payment has been verified and your food
          is being prepared.
        </p>

        {order && (
          <div className="bg-gray-50 rounded-xl p-4 text-left text-sm space-y-2 mb-6 border border-gray-100">
            <div className="flex justify-between">
              <span className="text-gray-500">Order Number</span>
              <span className="font-bold text-gray-900">
                {order.order_number || `#${order.id}`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Payment ID</span>
              <span className="font-mono text-xs text-gray-800">
                {order.razorpay_payment_id || "Verified"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Status</span>
              <span className="font-semibold text-green-700">
                {order.status} ({order.payment_status})
              </span>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-2">
              <span className="font-semibold text-gray-700">Amount Paid</span>
              <span className="font-bold text-orange-600">
                ₹{Number(order.total || 0).toFixed(2)}
              </span>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          {order?.id && (
            <button
              onClick={() => navigate(`/orders/${order.id}`)}
              className="flex-1 py-3 px-4 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-xl transition"
            >
              View Order Details
            </button>
          )}
          <button
            onClick={() => navigate("/orders")}
            className="flex-1 py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold rounded-xl transition"
          >
            My Orders
          </button>
        </div>
      </div>
    </div>
  );
}

export default PaymentSuccess;
