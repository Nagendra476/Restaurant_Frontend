import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

function PaymentFailure() {
  const { state } = useLocation();
  const navigate = useNavigate();

  const orderNumber = state?.orderNumber;
  const reason =
    state?.reason || "The payment could not be completed or was cancelled.";

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-lg border border-red-100 max-w-lg w-full p-8 text-center">
        <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl font-bold">
          !
        </div>
        <h1 className="text-2xl font-extrabold text-gray-900 mb-2">
          Payment Failed
        </h1>
        <p className="text-gray-600 mb-4">{reason}</p>

        {orderNumber && (
          <p className="text-xs text-gray-500 mb-6">
            Reference Order: <span className="font-semibold">{orderNumber}</span>
          </p>
        )}

        <p className="text-sm text-gray-500 mb-6">
          Your cart items are still saved so you can retry payment anytime.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => navigate("/checkout")}
            className="flex-1 py-3 px-4 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-xl transition"
          >
            Retry Payment
          </button>
          <button
            onClick={() => navigate("/cart")}
            className="flex-1 py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold rounded-xl transition"
          >
            Return to Cart
          </button>
        </div>
      </div>
    </div>
  );
}

export default PaymentFailure;
