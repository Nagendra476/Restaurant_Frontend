import React, { useEffect, useState } from "react";
import { X, Sparkles, Clock } from "lucide-react";
import { getSimilarDishes, resolveMediaUrl } from "../Api/Api";

const SimilarDishesModal = ({ dish, onClose, onAddToCart }) => {
  const [similarData, setSimilarData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!dish) return;
    setLoading(true);
    setError("");
    getSimilarDishes(dish.id, 4)
      .then((data) => setSimilarData(data))
      .catch((err) => {
        console.error("Failed to fetch similar dishes:", err);
        setError("Could not load similar dishes.");
      })
      .finally(() => setLoading(false));
  }, [dish]);

  if (!dish) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700"
          aria-label="Close dish details"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Selected Dish Info */}
        <div className="flex flex-col sm:flex-row gap-4 pb-5 border-b border-gray-100">
          <img
            src={resolveMediaUrl(dish.img || dish.image)}
            alt={dish.name}
            className="w-full sm:w-36 h-36 object-cover rounded-2xl"
          />
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                  dish.is_veg
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {dish.is_veg ? "Veg" : "Non-Veg"}
              </span>
              {dish.food_category && (
                <span className="text-xs font-medium text-gray-500">
                  {dish.food_category}
                </span>
              )}
            </div>
            <h3 className="text-2xl font-bold text-gray-900">{dish.name}</h3>
            <p className="text-red-600 font-bold text-lg mt-0.5">₹{dish.price}</p>
            {dish.description && (
              <p className="text-sm text-gray-600 mt-1">{dish.description}</p>
            )}
            {dish.ingredients && (
              <p className="text-xs text-gray-500 mt-1.5">
                <span className="font-semibold text-gray-700">Ingredients:</span>{" "}
                {dish.ingredients}
              </p>
            )}
            <div className="mt-2 flex items-center gap-3 text-xs text-gray-500">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {dish.prep_time_mins || 20} mins prep
              </span>
            </div>
          </div>
        </div>

        {/* Similar Dishes */}
        <div className="mt-5">
          <h4 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-orange-500" />
            Similar Dishes You Might Like
          </h4>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="h-28 bg-gray-100 rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <p className="text-sm text-red-600">{error}</p>
          ) : (similarData?.similar_dishes || []).length === 0 ? (
            <p className="text-sm text-gray-500">No similar dishes available.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {similarData.similar_dishes.map(({ dish: simDish, reason }) => (
                <div
                  key={simDish.id}
                  className="flex gap-3 bg-gray-50 border border-gray-100 rounded-2xl p-3 items-center"
                >
                  <img
                    src={resolveMediaUrl(simDish.img || simDish.image)}
                    alt={simDish.name}
                    className="w-20 h-20 object-cover rounded-xl shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h5 className="font-semibold text-gray-900 truncate">
                      {simDish.name}
                    </h5>
                    <p className="text-sm font-bold text-red-600">₹{simDish.price}</p>
                    <p className="text-xs text-gray-500 truncate mt-0.5">{reason}</p>
                    <button
                      onClick={() => onAddToCart(simDish)}
                      className="mt-2 px-3 py-1 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold transition"
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SimilarDishesModal;
