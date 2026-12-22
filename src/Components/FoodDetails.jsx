import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Clock, ShoppingCart, Sparkles, Star } from "lucide-react";
import api, {
  addToCartItem,
  getReviews,
  getSimilarDishes,
  resolveMediaUrl,
} from "../Api/Api";
import Navbar from "./Navbar";

const FoodDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [dish, setDish] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    Promise.all([
      api.get(`/categories/${id}/`),
      getSimilarDishes(id, 4).catch(() => ({ similar_dishes: [] })),
      getReviews({ category: id }).catch(() => []),
    ])
      .then(([dishRes, simRes, revRes]) => {
        setDish(dishRes.data);
        setSimilar(simRes?.similar_dishes || []);
        setReviews(Array.isArray(revRes) ? revRes : []);
      })
      .catch((err) => {
        console.error("Failed to load dish details:", err);
        setError("Could not find this dish.");
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleAddToCart = async (targetDish, qty = 1) => {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Please login first to add items to your cart.");
      navigate("/login");
      return;
    }
    try {
      await addToCartItem(targetDish.id, qty);
      setToast(`${targetDish.name} added to cart (${qty}x)`);
      setTimeout(() => setToast(""), 2500);
    } catch (err) {
      alert(err.response?.data?.category || err.response?.data?.[0] || "Could not add item to cart.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-5xl mx-auto p-8 text-center text-gray-500">
          Loading dish details...
        </div>
      </div>
    );
  }

  if (error || !dish) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-3xl mx-auto p-8 text-center">
          <p className="text-red-600 font-semibold mb-4">{error || "Dish not found."}</p>
          <button
            onClick={() => navigate("/view")}
            className="px-4 py-2 bg-red-600 text-white rounded-xl font-semibold"
          >
            Back to Menu
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      <Navbar />

      {toast && (
        <div className="fixed top-20 right-6 z-50 bg-gray-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-semibold">
          {toast}
        </div>
      )}

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-10">
        <button
          onClick={() => navigate("/view")}
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-red-600"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Menu
        </button>

        {/* Dish Hero Card */}
        <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-2">
          <div className="bg-gray-100 h-72 md:h-auto">
            <img
              src={resolveMediaUrl(dish.img)}
              alt={dish.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    dish.is_veg
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  {dish.is_veg ? "Pure Veg" : "Non-Veg"}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800">
                  {dish.food_category}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                  <Clock className="w-3.5 h-3.5" />
                  {dish.prep_time_mins || 15} mins
                </span>
              </div>

              <h1 className="text-3xl font-extrabold text-gray-900">{dish.name}</h1>
              <p className="text-2xl font-extrabold text-red-600 mt-2">₹{dish.price}</p>

              {dish.description && (
                <p className="text-gray-600 text-sm mt-4 leading-relaxed">
                  {dish.description}
                </p>
              )}

              {dish.ingredients && (
                <div className="mt-4 bg-gray-50 border border-gray-100 rounded-xl p-3.5">
                  <p className="text-xs font-bold uppercase text-gray-500 mb-1">
                    Key Ingredients
                  </p>
                  <p className="text-sm text-gray-700">{dish.ingredients}</p>
                </div>
              )}
            </div>

            {dish.is_available === false ? (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-semibold text-center">
                Currently Unavailable
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-gray-100">
                <div className="flex items-center gap-3 bg-gray-100 px-3 py-2 rounded-xl">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-2 font-bold text-lg text-gray-700"
                  >
                    -
                  </button>
                  <span className="w-6 text-center font-bold">{quantity}</span>
                  <button
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    className="px-2 font-bold text-lg text-gray-700"
                  >
                    +
                  </button>
                </div>

                <button
                  onClick={() => handleAddToCart(dish, quantity)}
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 px-6 rounded-xl transition shadow-sm"
                >
                  <ShoppingCart className="w-5 h-5" />
                  Add to Cart • ₹{(parseFloat(dish.price) * quantity).toFixed(2)}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Similar Dishes */}
        {similar.length > 0 && (
          <div>
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-orange-500" />
              Similar Dishes You Might Like
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {similar.map(({ dish: sim, reason }) => (
                <div
                  key={sim.id}
                  className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-2xs flex flex-col"
                >
                  <img
                    src={resolveMediaUrl(sim.img)}
                    alt={sim.name}
                    onClick={() => navigate(`/food/${sim.id}`)}
                    className="w-full h-36 object-cover cursor-pointer"
                  />
                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex justify-between gap-2">
                        <h3
                          onClick={() => navigate(`/food/${sim.id}`)}
                          className="font-bold text-gray-900 cursor-pointer hover:text-red-600"
                        >
                          {sim.name}
                        </h3>
                        <span className="font-bold text-red-600">₹{sim.price}</span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{reason}</p>
                    </div>
                    <button
                      onClick={() => handleAddToCart(sim, 1)}
                      className="w-full py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-lg"
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reviews */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2 mb-4">
            <Star className="w-5 h-5 text-amber-500" />
            Customer Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-gray-500">No reviews for this dish yet.</p>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-gray-50 rounded-xl p-3.5 border border-gray-100">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-gray-900">
                      {rev.user_name || "Customer"} • {rev.rating}★
                    </span>
                    <span className="text-xs text-gray-400">
                      {new Date(rev.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mt-1">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FoodDetails;
