import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getCartSummary,
  getSavedAddresses,
  createRazorpayOrder,
  verifyRazorpayPayment,
  resolveMediaUrl,
} from "../Api/Api";

function Paymentpage() {
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [useNewAddress, setUseNewAddress] = useState(false);

  const [newAddress, setNewAddress] = useState({
    full_name: "",
    phone_number: "",
    house_no: "",
    street: "",
    city: "",
    state: "",
    pincode: "",
  });
  const [orderNotes, setOrderNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    const loadCheckoutData = async () => {
      setLoading(true);
      setError("");
      try {
        const [cartData, addressData] = await Promise.all([
          getCartSummary(),
          getSavedAddresses(),
        ]);
        setCart(cartData);

        const addrList = Array.isArray(addressData) ? addressData : [];
        setAddresses(addrList);
        if (addrList.length > 0) {
          setSelectedAddressId(String(addrList[0].id));
          setUseNewAddress(false);
        } else {
          setUseNewAddress(true);
        }
      } catch (err) {
        console.error("Failed to load checkout data:", err);
        setError(
          err?.response?.data?.error ||
            err?.response?.data?.detail ||
            "Failed to load checkout details. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    loadCheckoutData();
  }, [navigate]);

  const validateForm = () => {
    const errs = {};
    if (!useNewAddress) {
      if (!selectedAddressId) {
        errs.address = "Please select a delivery address or add a new one.";
      }
    } else {
      if (!newAddress.full_name.trim()) errs.full_name = "Customer name is required.";
      if (!/^\d{10}$/.test(newAddress.phone_number.trim())) {
        errs.phone_number = "Enter a valid 10-digit mobile number.";
      }
      if (!newAddress.house_no.trim()) errs.house_no = "House / Flat No. is required.";
      if (!newAddress.street.trim()) errs.street = "Delivery street / area is required.";
      if (!newAddress.city.trim()) errs.city = "City is required.";
      if (!newAddress.state.trim()) errs.state = "State is required.";
      if (!/^\d{6}$/.test(newAddress.pincode.trim())) {
        errs.pincode = "Enter a valid 6-digit PIN code.";
      }
    }
    setValidationErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handlePayNow = async (e) => {
    e.preventDefault();
    setError("");

    if (!cart || !cart.items || cart.items.length === 0) {
      setError("Your cart is empty. Add items before checking out.");
      return;
    }

    if (!validateForm()) {
      return;
    }

    if (typeof window.Razorpay === "undefined") {
      setError(
        "Razorpay checkout script failed to load. Please refresh the page and check your connection."
      );
      return;
    }

    setPaying(true);
    try {
      const payload = useNewAddress
        ? {
            ...newAddress,
            order_notes: orderNotes.trim(),
          }
        : {
            address_id: Number(selectedAddressId),
            order_notes: orderNotes.trim(),
          };

      const orderRes = await createRazorpayOrder(payload);

      const options = {
        key: orderRes.razorpay_key_id,
        amount: orderRes.amount,
        currency: orderRes.currency || "INR",
        name: "BookMyOrder",
        description: `Order ${orderRes.order_number}`,
        order_id: orderRes.razorpay_order_id,
        prefill: {
          name: orderRes.customer?.name || "",
          email: orderRes.customer?.email || "",
          contact: orderRes.customer?.contact || "",
        },
        theme: {
          color: "#ea580c",
        },
        handler: async (response) => {
          try {
            const verifyRes = await verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            navigate("/payment/success", {
              state: { order: verifyRes.order },
            });
          } catch (verifyErr) {
            const msg =
              verifyErr?.response?.data?.error ||
              "Payment verification failed. Please contact support or retry.";
            navigate("/payment/failure", {
              state: {
                orderId: orderRes.order_id,
                orderNumber: orderRes.order_number,
                reason: msg,
              },
            });
          }
        },
        modal: {
          ondismiss: () => {
            setPaying(false);
            setError("Payment window was closed before completing payment. You can try again.");
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", async (resp) => {
        try {
          await verifyRazorpayPayment({
            razorpay_order_id: orderRes.razorpay_order_id,
            status: "failed",
          });
        } catch {
          // Ignore secondary error while navigating to failure page
        }
        setPaying(false);
        navigate("/payment/failure", {
          state: {
            orderId: orderRes.order_id,
            orderNumber: orderRes.order_number,
            reason:
              resp?.error?.description ||
              "Payment was declined or cancelled.",
          },
        });
      });

      rzp.open();
    } catch (err) {
      console.error("Payment initiation error:", err);
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.detail ||
        "Unable to initiate payment. Please try again.";
      setError(msg);
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 flex items-center justify-center p-6">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-gray-600 font-medium">Loading checkout...</p>
        </div>
      </div>
    );
  }

  const items = cart?.items || [];

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center border border-orange-100">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            Your Cart is Empty
          </h2>
          <p className="text-gray-500 mb-6">
            Add some delicious dishes from the menu before checking out.
          </p>
          <button
            onClick={() => navigate("/view")}
            className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-xl transition"
          >
            Browse Menu
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <button
            onClick={() => navigate("/cart")}
            className="text-sm font-medium text-orange-600 hover:text-orange-700 mb-2 inline-flex items-center gap-1"
          >
            &larr; Back to Cart
          </button>
          <h1 className="text-3xl font-extrabold text-gray-900">Checkout</h1>
          <p className="text-gray-500 mt-1">
            Confirm your delivery address and pay securely with Razorpay.
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-medium">
            {error}
          </div>
        )}

        <form
          onSubmit={handlePayNow}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8"
        >
          {/* Left: Delivery Address & Notes */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <h2 className="text-xl font-bold text-gray-900">
                  Delivery Address
                </h2>
                {addresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setUseNewAddress((prev) => !prev);
                      setValidationErrors({});
                    }}
                    className="text-sm font-semibold text-orange-600 hover:text-orange-700"
                  >
                    {useNewAddress
                      ? "Use Saved Address"
                      : "+ Add New Address"}
                  </button>
                )}
              </div>

              {!useNewAddress && addresses.length > 0 ? (
                <div className="space-y-3">
                  {addresses.map((addr) => {
                    const checked = String(addr.id) === String(selectedAddressId);
                    return (
                      <label
                        key={addr.id}
                        className={`block p-4 rounded-xl border-2 cursor-pointer transition ${
                          checked
                            ? "border-orange-500 bg-orange-50/50"
                            : "border-gray-200 hover:border-orange-300"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="savedAddress"
                            value={addr.id}
                            checked={checked}
                            onChange={() => setSelectedAddressId(String(addr.id))}
                            className="mt-1 text-orange-600 focus:ring-orange-500"
                          />
                          <div className="text-sm">
                            <p className="font-bold text-gray-900">
                              {addr.full_name}{" "}
                              <span className="font-normal text-gray-500">
                                ({addr.phone_number})
                              </span>
                            </p>
                            <p className="text-gray-600 mt-0.5">
                              {addr.house_no}, {addr.street}, {addr.city},{" "}
                              {addr.state} - {addr.pincode}
                            </p>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                  {validationErrors.address && (
                    <p className="text-xs text-red-600 font-medium">
                      {validationErrors.address}
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={newAddress.full_name}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, full_name: e.target.value })
                      }
                      placeholder="e.g. Rahul Sharma"
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                    />
                    {validationErrors.full_name && (
                      <p className="text-xs text-red-600 mt-1">
                        {validationErrors.full_name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={newAddress.phone_number}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, phone_number: e.target.value })
                      }
                      placeholder="10-digit mobile number"
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                    />
                    {validationErrors.phone_number && (
                      <p className="text-xs text-red-600 mt-1">
                        {validationErrors.phone_number}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      House / Flat No. *
                    </label>
                    <input
                      type="text"
                      value={newAddress.house_no}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, house_no: e.target.value })
                      }
                      placeholder="e.g. Flat 204, Green Park"
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                    />
                    {validationErrors.house_no && (
                      <p className="text-xs text-red-600 mt-1">
                        {validationErrors.house_no}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Street / Area *
                    </label>
                    <input
                      type="text"
                      value={newAddress.street}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, street: e.target.value })
                      }
                      placeholder="Street, Landmark"
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                    />
                    {validationErrors.street && (
                      <p className="text-xs text-red-600 mt-1">
                        {validationErrors.street}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      value={newAddress.city}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, city: e.target.value })
                      }
                      placeholder="City"
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                    />
                    {validationErrors.city && (
                      <p className="text-xs text-red-600 mt-1">
                        {validationErrors.city}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      State *
                    </label>
                    <input
                      type="text"
                      value={newAddress.state}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, state: e.target.value })
                      }
                      placeholder="State"
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                    />
                    {validationErrors.state && (
                      <p className="text-xs text-red-600 mt-1">
                        {validationErrors.state}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      PIN Code *
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      value={newAddress.pincode}
                      onChange={(e) =>
                        setNewAddress({
                          ...newAddress,
                          pincode: e.target.value,
                        })
                      }
                      placeholder="6-digit PIN code"
                      className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
                    />
                    {validationErrors.pincode && (
                      <p className="text-xs text-red-600 mt-1">
                        {validationErrors.pincode}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <label className="block text-sm font-bold text-gray-900 mb-2">
                Order Notes (Optional)
              </label>
              <textarea
                rows={3}
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Any cooking instructions or delivery notes (e.g., Less spicy, ring bell twice)..."
                className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm"
              />
            </div>
          </div>

          {/* Right: Order Summary & Razorpay Pay Button */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-24">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                Order Summary ({cart.item_count} items)
              </h2>

              <div className="divide-y divide-gray-100 max-h-72 overflow-y-auto pr-1">
                {items.map((item) => {
                  const dish = item.category || {};
                  const unitPrice = Number(dish.price || 0);
                  const lineTotal =
                    item.line_total !== undefined
                      ? Number(item.line_total)
                      : unitPrice * item.quantity;
                  return (
                    <div
                      key={item.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={resolveMediaUrl(dish.img)}
                          alt={dish.name}
                          className="w-12 h-12 rounded-lg object-cover flex-shrink-0 border border-gray-100"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">
                            {dish.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            ₹{unitPrice.toFixed(2)} &times; {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-gray-900 flex-shrink-0">
                        ₹{lineTotal.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-gray-200 mt-4 pt-4 space-y-2.5 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>₹{Number(cart.subtotal || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Delivery Charge</span>
                  <span>
                    {Number(cart.delivery_charge || 0) === 0 ? (
                      <span className="text-green-600 font-semibold">FREE</span>
                    ) : (
                      `₹${Number(cart.delivery_charge).toFixed(2)}`
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>GST Tax (5%)</span>
                  <span>₹{Number(cart.tax || 0).toFixed(2)}</span>
                </div>
                {Number(cart.discount || 0) > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span>-₹{Number(cart.discount).toFixed(2)}</span>
                  </div>
                )}
                <div className="border-t border-gray-200 pt-3 flex justify-between text-lg font-extrabold text-gray-900">
                  <span>Grand Total</span>
                  <span className="text-orange-600">
                    ₹{Number(cart.grand_total || 0).toFixed(2)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={paying}
                className="w-full mt-6 py-3.5 px-6 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 text-white font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2"
              >
                {paying
                  ? "Opening Razorpay..."
                  : `Pay ₹${Number(cart.grand_total || 0).toFixed(2)} with Razorpay`}
              </button>

              <p className="text-xs text-center text-gray-400 mt-3">
                Secured by Razorpay. Totals are verified on the server.
              </p>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Paymentpage;
