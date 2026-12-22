import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ShoppingBag,
  Calendar,
  CheckCircle2,
  Clock,
  Truck,
  ChefHat,
  Star,
  RefreshCw,
} from "lucide-react";
import { resolveMediaUrl, submitReview } from "../Api/Api";
import Navbar from "./Navbar";
import Backcomp from "./Backcomp";

const ORDER_STEPS = ["Confirmed", "Preparing", "Out for Delivery", "Delivered"];

const STATUS_BADGE = {
  Pending: "bg-gray-100 text-gray-700",
  Confirmed: "bg-blue-100 text-blue-700",
  Preparing: "bg-amber-100 text-amber-800",
  "Out for Delivery": "bg-purple-100 text-purple-800",
  Delivered: "bg-green-100 text-green-800",
  Cancelled: "bg-red-100 text-red-700",
};

export default function Orders({ orders = [], loading = false, error = "", onRefresh }) {
  const [activeReviewOrderId, setActiveReviewOrderId] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    category: "",
    rating: 5,
    comment: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [reviewResultByOrder, setReviewResultByOrder] = useState({});

  const openReviewForm = (order) => {
    const firstDishId = order.items?.[0]?.category?.id || "";
    setActiveReviewOrderId(order.id);
    setReviewForm({
      category: firstDishId,
      rating: 5,
      comment: "",
    });
  };

  const handleSubmitReview = async (e, orderId) => {
    e.preventDefault();
    if (!reviewForm.comment.trim()) return;
    setSubmitting(true);
    try {
      const saved = await submitReview({
        order: orderId,
        category: reviewForm.category || null,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment.trim(),
      });
      setReviewResultByOrder((prev) => ({
        ...prev,
        [orderId]: saved,
      }));
      setActiveReviewOrderId(null);
    } catch (err) {
      console.error("Review submit failed:", err);
      alert(err.response?.data?.error || "Failed to submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="w-full">
        <Navbar />
      </div>
      <div className="absolute top-20 left-4 z-40">
        <Backcomp />
      </div>

      <div className="max-w-5xl mx-auto p-6 pt-10">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold flex items-center gap-2 text-gray-900">
            <ShoppingBag className="w-7 h-7 text-red-600" />
            Orders & Live Tracking
          </h1>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100 transition shadow-xs"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-44 bg-white rounded-2xl animate-pulse border border-gray-100" />
            ))}
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl">
            {error}
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-gray-500">
            No orders found yet.
          </div>
        ) : (
          orders.map((order) => {
            const currentStatus = order.status || "Confirmed";
            const currentStepIdx = ORDER_STEPS.indexOf(currentStatus);
            const submittedReview = reviewResultByOrder[order.id];

            return (
              <div
                key={order.id}
                className="mb-6 bg-white shadow-sm border border-gray-200 rounded-2xl overflow-hidden"
              >
                <div className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <p className="font-bold text-lg text-gray-900">
                          {order.order_number || `Order #${order.id}`}
                        </p>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                            STATUS_BADGE[currentStatus] || "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {currentStatus}
                        </span>
                        {order.payment_status && (
                          <span
                            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                              order.payment_status === "Paid"
                                ? "bg-green-100 text-green-700"
                                : order.payment_status === "Failed"
                                ? "bg-red-100 text-red-700"
                                : "bg-yellow-100 text-yellow-700"
                            }`}
                          >
                            Payment: {order.payment_status}
                          </span>
                        )}
                        <Link
                          to={`/orders/${order.id}`}
                          className="text-xs font-semibold text-orange-600 hover:text-orange-700 underline ml-1"
                        >
                          View Details
                        </Link>
                      </div>
                      <div className="flex items-center text-gray-500 text-sm mt-1">
                        <Calendar className="w-4 h-4 mr-1" />
                        {new Date(order.added_on).toLocaleString()}
                        {order.payment_method && (
                          <span className="ml-3 text-xs uppercase bg-gray-100 px-2 py-0.5 rounded">
                            {order.payment_method}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="font-bold text-xl text-red-600">
                        ₹{Number(order.total).toLocaleString()}
                      </p>
                      <p className="text-xs text-gray-400">Total</p>
                    </div>
                  </div>

                  {/* Live Order Tracking Stepper */}
                  {currentStatus !== "Cancelled" && (
                    <div className="my-4 bg-gray-50 rounded-xl p-4 border border-gray-100">
                      <div className="grid grid-cols-4 gap-2">
                        {ORDER_STEPS.map((step, idx) => {
                          const completed = currentStepIdx >= idx || (currentStatus === "Pending" && idx === 0 && false);
                          const Icon =
                            idx === 0
                              ? Clock
                              : idx === 1
                              ? ChefHat
                              : idx === 2
                              ? Truck
                              : CheckCircle2;
                          return (
                            <div key={step} className="flex flex-col items-center text-center">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center mb-1 transition ${
                                  completed
                                    ? "bg-green-600 text-white"
                                    : "bg-gray-200 text-gray-500"
                                }`}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              <span
                                className={`text-[11px] sm:text-xs font-medium ${
                                  completed ? "text-green-700" : "text-gray-400"
                                }`}
                              >
                                {step}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <hr className="my-4" />

                  {order.items && order.items.length > 0 ? (
                    <div className="space-y-3">
                      {order.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between bg-gray-50 p-3 rounded-xl hover:bg-gray-100 transition"
                        >
                          <div className="flex items-center gap-4">
                            <img
                              src={resolveMediaUrl(item.category.img || item.category.image)}
                              alt={item.category.name}
                              className="w-16 h-16 object-cover rounded-xl"
                            />
                            <div>
                              <p className="font-medium text-gray-800">
                                {item.category.name}
                              </p>
                              <p className="text-sm text-gray-500">
                                ₹{item.category.price} × {item.quantity}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-gray-900">
                              ₹{(parseFloat(item.category.price) * item.quantity).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 italic">No items found.</p>
                  )}

                  {/* Customer Review Section */}
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    {submittedReview ? (
                      <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-sm text-green-800 flex items-center justify-between">
                        <span>
                          Thanks for your {submittedReview.rating}★ review! AI detected sentiment:{" "}
                          <strong>{submittedReview.sentiment_label}</strong>
                        </span>
                      </div>
                    ) : activeReviewOrderId === order.id ? (
                      <form
                        onSubmit={(e) => handleSubmitReview(e, order.id)}
                        className="bg-orange-50/60 border border-orange-100 rounded-xl p-4 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row gap-3">
                          <div className="flex-1">
                            <label className="block text-xs font-semibold text-gray-700 mb-1">
                              Dish Reviewed
                            </label>
                            <select
                              value={reviewForm.category}
                              onChange={(e) =>
                                setReviewForm((p) => ({ ...p, category: e.target.value }))
                              }
                              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
                            >
                              {order.items?.map((oi) => (
                                <option key={oi.id} value={oi.category.id}>
                                  {oi.category.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">
                              Rating
                            </label>
                            <div className="flex items-center gap-1 py-1.5">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  type="button"
                                  key={star}
                                  onClick={() =>
                                    setReviewForm((p) => ({ ...p, rating: star }))
                                  }
                                  className="focus:outline-none"
                                >
                                  <Star
                                    className={`w-5 h-5 ${
                                      star <= reviewForm.rating
                                        ? "text-amber-500 fill-amber-400"
                                        : "text-gray-300"
                                    }`}
                                  />
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-gray-700 mb-1">
                            Your Feedback
                          </label>
                          <textarea
                            rows="2"
                            required
                            value={reviewForm.comment}
                            onChange={(e) =>
                              setReviewForm((p) => ({ ...p, comment: e.target.value }))
                            }
                            placeholder="Share feedback on taste, temperature, packaging, or delivery..."
                            className="w-full border border-gray-200 rounded-lg p-2.5 text-sm bg-white"
                          />
                        </div>

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveReviewOrderId(null)}
                            className="px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={submitting}
                            className="px-4 py-1.5 text-xs font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg disabled:opacity-50"
                          >
                            {submitting ? "Submitting..." : "Submit Review"}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        onClick={() => openReviewForm(order)}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-600 hover:text-orange-700"
                      >
                        <Star className="w-4 h-4" />
                        Rate & Review This Order
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
