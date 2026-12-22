import React, { useEffect, useState } from "react";
import { Sparkles, SlidersHorizontal, Flame, Clock, X, ShoppingBag } from "lucide-react";
import {
  getRecommendations,
  getUserPreferences,
  updateUserPreferences,
  resolveMediaUrl,
} from "../Api/Api";

const RecommendedSection = ({
  availableCategories = [],
  onAddToCart,
  onSelectSimilar,
  user,
}) => {
  const [recData, setRecData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showPrefModal, setShowPrefModal] = useState(false);
  const [savingPref, setSavingPref] = useState(false);

  const [prefForm, setPrefForm] = useState({
    dietary_preference: "all",
    favorite_categories: [],
    spice_level: "medium",
    max_budget: "",
  });

  const token = localStorage.getItem("token");

  const fetchRecommendations = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getRecommendations({ limit: 6 });
      setRecData(data);
    } catch (err) {
      console.error("Failed to fetch AI recommendations:", err);
      setError("Could not load personalized recommendations right now.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
    if (token) {
      getUserPreferences()
        .then((pref) => {
          setPrefForm({
            dietary_preference: pref.dietary_preference || "all",
            favorite_categories: Array.isArray(pref.favorite_categories)
              ? pref.favorite_categories
              : [],
            spice_level: pref.spice_level || "medium",
            max_budget: pref.max_budget ?? "",
          });
        })
        .catch(() => {});
    }
  }, [token]);

  const toggleFavCategory = (catName) => {
    setPrefForm((prev) => {
      const exists = prev.favorite_categories.includes(catName);
      return {
        ...prev,
        favorite_categories: exists
          ? prev.favorite_categories.filter((c) => c !== catName)
          : [...prev.favorite_categories, catName],
      };
    });
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setSavingPref(true);
    try {
      await updateUserPreferences({
        dietary_preference: prefForm.dietary_preference,
        favorite_categories: prefForm.favorite_categories,
        spice_level: prefForm.spice_level,
        max_budget: prefForm.max_budget === "" ? null : prefForm.max_budget,
      });
      setShowPrefModal(false);
      await fetchRecommendations();
    } catch (err) {
      console.error("Error saving preferences:", err);
      alert("Could not save preferences. Please try again.");
    } finally {
      setSavingPref(false);
    }
  };

  const recs = recData?.recommendations || [];
  const popular = recData?.popular_dishes || [];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 mb-10 space-y-10">
      {/* Personalized Greeting & Recommended For You */}
      <div className="bg-gradient-to-br from-orange-50 via-white to-red-50 border border-orange-100 rounded-3xl p-5 sm:p-7 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-semibold uppercase tracking-wide mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              AI Food Recommendations
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              {user?.full_name
                ? `Recommended For You, ${user.full_name.split(" ")[0]}`
                : "Recommended For You"}
            </h2>
            {recData?.ai_summary && (
              <p className="text-sm text-gray-600 mt-1">{recData.ai_summary}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {recData?.based_on_orders_count > 0 && (
              <span className="text-xs font-medium bg-white border border-orange-200 text-gray-700 px-3 py-1.5 rounded-full shadow-xs">
                Based on {recData.based_on_orders_count} past order
                {recData.based_on_orders_count !== 1 ? "s" : ""}
              </span>
            )}
            {token && (
              <button
                onClick={() => setShowPrefModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-gray-200 text-gray-800 text-sm font-semibold hover:border-red-400 hover:text-red-600 transition shadow-sm"
              >
                <SlidersHorizontal className="w-4 h-4" />
                Taste Preferences
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-64 bg-white rounded-2xl border border-gray-100 animate-pulse p-4"
              />
            ))}
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 flex items-center justify-between">
            <span>{error}</span>
            <button
              onClick={fetchRecommendations}
              className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        ) : recs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-orange-200 p-8 text-center text-gray-600">
            No dishes match your active preferences.{" "}
            {token && (
              <button
                onClick={() => setShowPrefModal(true)}
                className="text-red-600 font-semibold underline ml-1"
              >
                Update preferences
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {recs.map(({ dish, reason, order_count }) => (
              <div
                key={dish.id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col"
              >
                <div className="relative h-40 overflow-hidden bg-gray-100">
                  <img
                    src={resolveMediaUrl(dish.img || dish.image)}
                    alt={dish.name}
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-xs font-semibold shadow-sm ${
                      dish.is_veg
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {dish.is_veg ? "Veg" : "Non-Veg"}
                  </span>
                  {dish.food_category && (
                    <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-xs font-medium bg-black/65 text-white">
                      {dish.food_category}
                    </span>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-gray-900 text-lg leading-snug">
                        {dish.name}
                      </h3>
                      <span className="font-bold text-red-600 text-lg shrink-0">
                        ₹{dish.price}
                      </span>
                    </div>

                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-orange-700 bg-orange-50 px-2.5 py-1 rounded-lg">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      {reason}
                    </p>

                    <div className="mt-2 flex items-center gap-3 text-xs text-gray-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {dish.prep_time_mins || 20} mins
                      </span>
                      {order_count > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <ShoppingBag className="w-3.5 h-3.5" />
                          {order_count} ordered
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                    <button
                      onClick={() => onAddToCart(dish)}
                      className="flex-1 bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold py-2 px-3 rounded-xl transition"
                    >
                      Add to Cart
                    </button>
                    <button
                      onClick={() => onSelectSimilar(dish)}
                      className="px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition"
                    >
                      Similar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Popular Dishes (strictly driven by real OrderItem totals) */}
      {popular.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Flame className="w-6 h-6 text-red-600" />
            <h2 className="text-2xl font-bold text-gray-900">Popular Dishes</h2>
            <span className="text-xs text-gray-500 ml-1">
              Based on verified customer orders
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {popular.map(({ dish, order_count }) => (
              <div
                key={dish.id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col"
              >
                <img
                  src={resolveMediaUrl(dish.img || dish.image)}
                  alt={dish.name}
                  className="w-full h-36 object-cover"
                />
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold text-gray-900">{dish.name}</h3>
                      <span className="font-bold text-red-600">₹{dish.price}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Ordered {order_count} time{order_count !== 1 ? "s" : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => onAddToCart(dish)}
                    className="mt-3 w-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold py-2 rounded-xl transition"
                  >
                    Quick Add
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Taste Preferences Modal */}
      {showPrefModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 relative">
            <button
              onClick={() => setShowPrefModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-700"
              aria-label="Close preferences"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-bold text-gray-900 mb-1">
              Your Taste Preferences
            </h3>
            <p className="text-sm text-gray-500 mb-5">
              Personalize your AI food recommendations.
            </p>

            <form onSubmit={handleSavePreferences} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Dietary Preference
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: "all", label: "All" },
                    { value: "veg", label: "Veg Only" },
                    { value: "non_veg", label: "Non-Veg" },
                  ].map((opt) => (
                    <button
                      type="button"
                      key={opt.value}
                      onClick={() =>
                        setPrefForm((prev) => ({
                          ...prev,
                          dietary_preference: opt.value,
                        }))
                      }
                      className={`py-2 px-3 rounded-xl text-sm font-medium border transition ${
                        prefForm.dietary_preference === opt.value
                          ? "bg-red-600 text-white border-red-600"
                          : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {availableCategories.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Favorite Categories
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {availableCategories.map((catName) => {
                      const active = prefForm.favorite_categories.includes(catName);
                      return (
                        <button
                          type="button"
                          key={catName}
                          onClick={() => toggleFavCategory(catName)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                            active
                              ? "bg-orange-500 text-white border-orange-500"
                              : "bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100"
                          }`}
                        >
                          {catName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Spice Level
                  </label>
                  <select
                    value={prefForm.spice_level}
                    onChange={(e) =>
                      setPrefForm((prev) => ({ ...prev, spice_level: e.target.value }))
                    }
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                  >
                    <option value="mild">Mild</option>
                    <option value="medium">Medium</option>
                    <option value="spicy">Spicy</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Max Budget (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="No limit"
                    value={prefForm.max_budget}
                    onChange={(e) =>
                      setPrefForm((prev) => ({ ...prev, max_budget: e.target.value }))
                    }
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowPrefModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPref}
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {savingPref ? "Saving..." : "Save & Refresh"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};

export default RecommendedSection;
