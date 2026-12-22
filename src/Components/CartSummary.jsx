import { useEffect, useState } from "react";
import { Trash2, Plus, Minus, ShoppingBag } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  clearCartItems,
  getCartSummary,
  removeCartItem,
  resolveMediaUrl,
  updateCartItemQty,
} from "../Api/Api";
import Navbar from "./Navbar";
import Backcomp from "./Backcomp";

function CartSummary() {
  const token = localStorage.getItem("token");
  const [summary, setSummary] = useState({
    items: [],
    item_count: 0,
    subtotal: 0,
    delivery_charge: 0,
    tax: 0,
    discount: 0,
    grand_total: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const navigate = useNavigate();

  const fetchCart = async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    setError("");
    try {
      const data = await getCartSummary();
      setSummary(data);
    } catch (err) {
      console.error("Failed to load cart:", err);
      setError("Could not load your cart. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, [token]);

  const updateQuantity = async (item, newQty) => {
    if (newQty < 1 || newQty > 50) return;
    setBusyId(item.id);
    try {
      await updateCartItemQty(item.id, newQty);
      await fetchCart();
    } catch (err) {
      alert(err.response?.data?.error || "Could not update quantity.");
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = async (item) => {
    setBusyId(item.id);
    try {
      await removeCartItem(item.id);
      await fetchCart();
    } catch (err) {
      console.error(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleClearCart = async () => {
    if (!window.confirm("Remove all items from your cart?")) return;
    try {
      await clearCartItems();
      await fetchCart();
    } catch (err) {
      console.error("Failed to clear cart:", err);
    }
  };

  const cart = summary.items || [];

  if (!token) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-md mx-auto mt-20 bg-white rounded-2xl border border-gray-200 p-8 text-center shadow-sm">
          <ShoppingBag className="w-10 h-10 text-red-600 mx-auto mb-3" />
          <p className="text-gray-800 font-semibold mb-4">
            Please log in to view your saved cart.
          </p>
          <button
            onClick={() => navigate("/login")}
            className="px-6 py-2.5 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700"
          >
            Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="absolute top-20 left-4 z-40">
        <Backcomp />
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pt-12">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900">
              🛍 Your Shopping Cart
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              {summary.item_count} item{summary.item_count !== 1 ? "s" : ""} in cart
            </p>
          </div>
          {cart.length > 0 && (
            <button
              onClick={handleClearCart}
              className="px-4 py-2 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl hover:bg-red-100 transition"
            >
              Clear Cart
            </button>
          )}
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-gray-500">
            Loading your cart...
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl">
            {error}
          </div>
        ) : cart.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center shadow-xs">
            <ShoppingBag className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-700 text-lg font-semibold">Your cart is empty</p>
            <button
              onClick={() => navigate("/view")}
              className="mt-4 px-6 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl transition"
            >
              Browse Menu
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-gray-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-2xs"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={resolveMediaUrl(item.category.img || item.category.image)}
                      alt={item.category.name}
                      onClick={() => navigate(`/food/${item.category.id}`)}
                      className="w-20 h-20 object-cover rounded-xl border border-gray-200 cursor-pointer shrink-0"
                    />
                    <div>
                      <p className="font-bold text-gray-900 text-lg">
                        {item.category.name}
                      </p>
                      <p className="text-sm text-gray-500">
                        Unit price: ₹{Number(item.category.price).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-xl border border-gray-200">
                      <button
                        onClick={() => updateQuantity(item, item.quantity - 1)}
                        disabled={item.quantity <= 1 || busyId === item.id}
                        className="p-1 bg-white border border-gray-200 hover:bg-gray-100 rounded-lg disabled:opacity-40"
                      >
                        <Minus className="w-4 h-4 text-gray-700" />
                      </button>

                      <span className="w-7 text-center font-bold text-gray-900">
                        {item.quantity}
                      </span>

                      <button
                        onClick={() => updateQuantity(item, item.quantity + 1)}
                        disabled={busyId === item.id}
                        className="p-1 bg-white border border-gray-200 hover:bg-gray-100 rounded-lg disabled:opacity-40"
                      >
                        <Plus className="w-4 h-4 text-gray-700" />
                      </button>
                    </div>

                    <p className="font-bold text-gray-900 text-lg min-w-[72px] text-right">
                      ₹{(item.quantity * Number(item.category.price)).toLocaleString()}
                    </p>

                    <button
                      onClick={() => removeItem(item)}
                      disabled={busyId === item.id}
                      title="Remove item"
                      className="p-2 hover:bg-red-50 rounded-xl transition"
                    >
                      <Trash2 className="w-5 h-5 text-red-500" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Server-Calculated Order Summary */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6 h-fit shadow-xs space-y-4">
              <h2 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">
                Bill Summary
              </h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal ({summary.item_count} items)</span>
                  <span className="font-semibold text-gray-900">
                    ₹{summary.subtotal.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>Delivery Charge</span>
                  <span className="font-semibold text-gray-900">
                    {summary.delivery_charge === 0 ? (
                      <span className="text-green-600">FREE</span>
                    ) : (
                      `₹${summary.delivery_charge.toFixed(2)}`
                    )}
                  </span>
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>Taxes (5% GST)</span>
                  <span className="font-semibold text-gray-900">
                    ₹{summary.tax.toFixed(2)}
                  </span>
                </div>

                {summary.discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span>-₹{summary.discount.toFixed(2)}</span>
                  </div>
                )}

                <div className="border-t border-gray-200 pt-3 flex justify-between items-center text-base font-extrabold text-gray-900">
                  <span>Grand Total</span>
                  <span className="text-xl text-red-600">
                    ₹{summary.grand_total.toFixed(2)}
                  </span>
                </div>
              </div>

              {summary.subtotal > 0 && summary.subtotal < 500 && (
                <p className="text-xs text-orange-700 bg-orange-50 border border-orange-100 rounded-xl p-2.5">
                  Add ₹{(500 - summary.subtotal).toFixed(0)} more for FREE delivery!
                </p>
              )}

              <button
                onClick={() => navigate("/checkout")}
                className="w-full py-3 bg-gradient-to-r from-red-600 to-orange-500 text-white font-bold rounded-xl shadow-md hover:opacity-95 transition"
              >
                Proceed to Checkout →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default CartSummary;
