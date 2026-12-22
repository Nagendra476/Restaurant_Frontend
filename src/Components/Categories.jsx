import React, { useState, useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Search, SlidersHorizontal } from "lucide-react";
import api, { resolveMediaUrl } from "../Api/Api";
import Hero from "./Hero";
import Footer from "./Footer";
import Navbar from "./Navbar";
import RecommendedSection from "./RecommendedSection";
import SimilarDishesModal from "./SimilarDishesModal";

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toastMsg, setToastMsg] = useState("");

  // Menu Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFoodCategory, setSelectedFoodCategory] = useState("All");
  const [dietFilter, setDietFilter] = useState("all");
  const [maxBudget, setMaxBudget] = useState("");
  const [priceSort, setPriceSort] = useState("default");
  const [selectedDishForSimilar, setSelectedDishForSimilar] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();

  const currentUser = useMemo(() => {
    try {
      const raw = localStorage.getItem("user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const q = params.get("search");
    if (q !== null) {
      setSearchTerm(q);
    }
  }, [location.search]);

  useEffect(() => {
    setLoading(true);
    api
      .get("/categories/", { params: { available_only: "true" } })
      .then((res) => {
        setCategories(res.data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching categories:", err);
        setError("Failed to load restaurant menu. Please try again.");
        setLoading(false);
      });
  }, []);

  const foodCategoryOptions = useMemo(() => {
    const unique = new Set(
      categories.map((c) => (c.food_category || "Main Course").trim()).filter(Boolean)
    );
    return ["All", ...Array.from(unique)];
  }, [categories]);

  const filteredCategories = useMemo(() => {
    const list = categories.filter((cat) => {
      const matchesSearch =
        !searchTerm.trim() ||
        cat.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (cat.ingredients || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (cat.food_category || "").toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory =
        selectedFoodCategory === "All" ||
        (cat.food_category || "Main Course").toLowerCase() ===
          selectedFoodCategory.toLowerCase();

      const matchesDiet =
        dietFilter === "all" ||
        (dietFilter === "veg" && cat.is_veg) ||
        (dietFilter === "non_veg" && !cat.is_veg);

      const matchesBudget =
        !maxBudget || parseFloat(cat.price) <= parseFloat(maxBudget);

      return matchesSearch && matchesCategory && matchesDiet && matchesBudget;
    });

    if (priceSort === "price_asc") {
      return [...list].sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
    }
    if (priceSort === "price_desc") {
      return [...list].sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
    }
    return list;
  }, [categories, searchTerm, selectedFoodCategory, dietFilter, maxBudget, priceSort]);

  const handleQuantityChange = (name, delta) => {
    setQuantities((prev) => ({
      ...prev,
      [name]: Math.max((prev[name] || 0) + delta, 0),
    }));
  };

  const handleAddToCart = (item) => {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Please login first to add items to your cart.");
      navigate("/login");
      return;
    }
    const qty = quantities[item.name] || 1;

    setCart((prev) => [...prev, { ...item, qty }]);

    api
      .post("/viewcart/", {
        category: item.id,
        quantity: qty,
      })
      .then(() => {
        setToastMsg(`${item.name} added to cart (${qty}x)`);
        setTimeout(() => setToastMsg(""), 2500);
      })
      .catch((err) => {
        console.error("Add to cart error:", err);
        setToastMsg("Could not sync item to cart.");
        setTimeout(() => setToastMsg(""), 2500);
      });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex justify-center items-center h-[70vh] text-xl font-semibold text-gray-600">
          Loading menu...
        </div>
      </div>
    );
  }

  return (
    <div className="mt-0 relative min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <div className="bg-red-50 border-b border-red-100 py-1.5 text-sm text-red-700 font-medium">
        <marquee behavior="scroll" direction="left">
          🍽️ Welcome to BookMyOrder — Fresh Taste • Personalized AI Recommendations • Fast Delivery • Order Now! 🍕🍔🌮
        </marquee>
      </div>

      <Hero />

      {/* AI Personalized Recommendations & Popular Dishes */}
      <RecommendedSection
        availableCategories={foodCategoryOptions.filter((c) => c !== "All")}
        onAddToCart={handleAddToCart}
        onSelectSimilar={(dish) => setSelectedDishForSimilar(dish)}
        user={currentUser}
      />

      {/* MENU / CATEGORIES SECTION */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pb-16">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              🍽 Explore Our Menu
            </h2>
            <p className="text-sm text-gray-500">
              Filter by category, dietary preference, or budget
            </p>
          </div>

          {/* Search & Budget Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search dishes or ingredients..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 w-56"
              />
            </div>

            <select
              value={dietFilter}
              onChange={(e) => setDietFilter(e.target.value)}
              className="py-2 px-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            >
              <option value="all">All Diets</option>
              <option value="veg">Veg Only</option>
              <option value="non_veg">Non-Veg</option>
            </select>

            <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-xl px-3 py-2">
              <SlidersHorizontal className="w-4 h-4 text-gray-400" />
              <input
                type="number"
                min="0"
                placeholder="Max ₹"
                value={maxBudget}
                onChange={(e) => setMaxBudget(e.target.value)}
                className="w-20 text-sm focus:outline-none"
              />
            </div>

            <select
              value={priceSort}
              onChange={(e) => setPriceSort(e.target.value)}
              className="py-2 px-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
            >
              <option value="default">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Category Filter Pills */}
        {foodCategoryOptions.length > 1 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {foodCategoryOptions.map((catName) => (
              <button
                key={catName}
                onClick={() => setSelectedFoodCategory(catName)}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold transition ${
                  selectedFoodCategory === catName
                    ? "bg-red-600 text-white shadow-sm"
                    : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
                }`}
              >
                {catName}
              </button>
            ))}
          </div>
        )}

        {error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-center">
            {error}
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-gray-500">
            No dishes found matching your filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredCategories.map((cat) => (
              <div
                key={cat.id}
                className="bg-white shadow-sm border border-gray-100 rounded-2xl overflow-hidden hover:shadow-md transition flex flex-col"
              >
                <div className="relative">
                  <img
                    src={resolveMediaUrl(cat.img || cat.image)}
                    alt={cat.name}
                    onClick={() => navigate(`/food/${cat.id}`)}
                    className="w-full h-44 object-cover cursor-pointer"
                  />
                  <span
                    className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-xs font-semibold shadow-xs ${
                      cat.is_veg
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {cat.is_veg ? "Veg" : "Non-Veg"}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3
                        onClick={() => navigate(`/food/${cat.id}`)}
                        className="font-bold text-lg text-gray-900 cursor-pointer hover:text-red-600"
                      >
                        {cat.name}
                      </h3>
                      <p className="font-bold text-red-600">₹{cat.price}</p>
                    </div>
                    {cat.food_category && (
                      <p className="text-xs text-gray-400 mt-0.5">{cat.food_category}</p>
                    )}
                    {cat.description && (
                      <p className="text-xs text-gray-600 mt-1.5 line-clamp-2">
                        {cat.description}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-2 bg-gray-100 rounded-lg px-2 py-1">
                        <button
                          onClick={() => handleQuantityChange(cat.name, -1)}
                          className="px-2 font-bold text-gray-700 hover:text-black"
                        >
                          -
                        </button>
                        <span className="w-5 text-center text-sm font-medium">
                          {quantities[cat.name] || 1}
                        </span>
                        <button
                          onClick={() => handleQuantityChange(cat.name, 1)}
                          className="px-2 font-bold text-gray-700 hover:text-black"
                        >
                          +
                        </button>
                      </div>

                      <button
                        onClick={() => handleAddToCart(cat)}
                        className="bg-orange-500 text-white px-3.5 py-1.5 rounded-xl text-sm font-semibold hover:bg-orange-600 transition"
                      >
                        Add to cart
                      </button>
                    </div>

                    <button
                      onClick={() => setSelectedDishForSimilar(cat)}
                      className="mt-2.5 w-full text-xs font-semibold text-gray-600 hover:text-red-600 py-1 border border-gray-200 rounded-lg hover:border-red-200 transition"
                    >
                      View Details & Similar Dishes
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-20 right-6 z-50 bg-gray-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-sm font-medium">
          {toastMsg}
        </div>
      )}

      {/* CART POPUP */}
      <div
        className={`
        fixed bottom-6 right-6 z-40 p-4 rounded-2xl shadow-2xl text-white 
        bg-orange-600 transition-all duration-500 
        ${cart.length > 0 ? "translate-x-0 opacity-100" : "translate-x-40 opacity-0 pointer-events-none"}
      `}
      >
        <div className="font-semibold text-lg">
          🛒 {cart.length} item(s) in cart
        </div>

        <button
          className="mt-2 bg-white text-orange-600 font-bold px-4 py-1 rounded-lg hover:bg-gray-200 transition"
          onClick={() => navigate("/cart")}
        >
          View Cart →
        </button>
      </div>

      {/* Similar Dishes Modal */}
      <SimilarDishesModal
        dish={selectedDishForSimilar}
        onClose={() => setSelectedDishForSimilar(null)}
        onAddToCart={handleAddToCart}
      />

      <Footer />
    </div>
  );
};

export default Categories;
