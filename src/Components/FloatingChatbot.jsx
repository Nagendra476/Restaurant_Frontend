import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bot, Send, X, Sparkles, RotateCcw, ShoppingCart, AlertCircle } from "lucide-react";
import { addToCartItem, resolveMediaUrl, sendChatMessage } from "../Api/Api";

const QUICK_PROMPTS = [
  "What food items are available?",
  "Which dishes are vegetarian?",
  "What are today's popular dishes?",
  "Dishes under ₹200",
  "What is my order status?",
  "What are the restaurant timings?",
];

const INITIAL_MESSAGE = {
  id: "welcome",
  role: "assistant",
  text: "Hi! I'm your BookMyOrder AI Assistant. Ask me about our menu, vegetarian options, dishes under ₹200, ingredients, restaurant timings, or your order status.",
  matched_dishes: [],
};

const FloatingChatbot = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cartNotice, setCartNotice] = useState("");

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading, isOpen]);

  // Keep auth pages distraction-free
  if (["/login", "/register", "/logout"].includes(location.pathname)) {
    return null;
  }

  const handleSend = async (textOverride = null) => {
    const query = (textOverride ?? input).trim();
    if (!query || loading) return;

    setError("");
    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      text: query,
    };

    const historyPayload = messages
      .filter((m) => m.id !== "welcome")
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    if (textOverride === null) {
      setInput("");
    }
    setLoading(true);

    try {
      const data = await sendChatMessage(query, historyPayload);
      const botMsg = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.reply,
        matched_dishes: data.matched_dishes || [],
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error("Chatbot error:", err);
      setError(
        err.response?.data?.error ||
          "Unable to reach the assistant right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAdd = async (dish) => {
    const token = localStorage.getItem("token");
    if (!token) {
      setIsOpen(false);
      navigate("/login");
      return;
    }
    try {
      await addToCartItem(dish.id, 1);
      setCartNotice(`${dish.name} added to cart`);
      setTimeout(() => setCartNotice(""), 2500);
    } catch (err) {
      console.error("Chatbot quick-add failed:", err);
      setCartNotice("Failed to add item to cart");
      setTimeout(() => setCartNotice(""), 2500);
    }
  };

  const handleReset = () => {
    setMessages([INITIAL_MESSAGE]);
    setError("");
  };

  return (
    <div className="fixed bottom-5 left-5 z-50">
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          aria-label="Open AI Restaurant Assistant"
          className="group flex items-center gap-2.5 bg-gradient-to-r from-red-600 to-orange-500 text-white px-4 py-3 rounded-full shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-200"
        >
          <div className="relative">
            <Bot className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 w-2 h-2 bg-green-300 rounded-full animate-ping" />
          </div>
          <span className="font-semibold text-sm hidden sm:inline">Ask AI Assistant</span>
        </button>
      ) : (
        <div className="w-[calc(100vw-2.5rem)] sm:w-96 h-[75vh] max-h-[600px] bg-white rounded-3xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-red-600 to-orange-500 text-white px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm leading-tight">BookMyOrder AI</h3>
                <p className="text-[11px] text-orange-100">
                  Live menu & order assistant
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={handleReset}
                title="Reset conversation"
                className="p-1.5 rounded-full hover:bg-white/20 transition"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                title="Close chat"
                className="p-1.5 rounded-full hover:bg-white/20 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Cart notice */}
          {cartNotice && (
            <div className="bg-green-600 text-white text-xs font-medium px-3 py-1.5 text-center">
              {cartNotice}
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-gray-50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-line shadow-xs ${
                    msg.role === "user"
                      ? "bg-red-600 text-white rounded-br-sm"
                      : "bg-white text-gray-800 border border-gray-200 rounded-bl-sm"
                  }`}
                >
                  {msg.text}
                </div>

                {/* Matched Dish Mini-Cards */}
                {msg.role === "assistant" &&
                  Array.isArray(msg.matched_dishes) &&
                  msg.matched_dishes.length > 0 && (
                    <div className="mt-2 w-full max-w-[90%] space-y-2">
                      {msg.matched_dishes.map((dish) => (
                        <div
                          key={dish.id}
                          className="flex items-center gap-2.5 bg-white border border-gray-200 rounded-xl p-2 shadow-xs"
                        >
                          <img
                            src={resolveMediaUrl(dish.img || dish.image)}
                            alt={dish.name}
                            className="w-12 h-12 rounded-lg object-cover shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-gray-900 truncate">
                              {dish.name}
                            </p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-xs font-semibold text-red-600">
                                ₹{dish.price}
                              </span>
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                                  dish.is_veg
                                    ? "bg-green-100 text-green-700"
                                    : "bg-red-100 text-red-700"
                                }`}
                              >
                                {dish.is_veg ? "Veg" : "Non-Veg"}
                              </span>
                            </div>
                          </div>
                          <button
                            onClick={() => handleQuickAdd(dish)}
                            title="Add to cart"
                            className="p-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white transition shrink-0"
                          >
                            <ShoppingCart className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            ))}

            {loading && (
              <div className="flex items-start">
                <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-4 py-2.5 text-xs text-gray-500 flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-orange-400 rounded-full animate-bounce" />
                  <span className="w-2 h-2 bg-orange-400 rounded-full animate-bounce [animation-delay:0.15s]" />
                  <span className="w-2 h-2 bg-orange-400 rounded-full animate-bounce [animation-delay:0.3s]" />
                  <span className="ml-1">Checking restaurant data...</span>
                </div>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-2.5 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestion Chips */}
          <div className="px-3 py-2 bg-white border-t border-gray-100 flex gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => handleSend(prompt)}
                className="shrink-0 text-xs bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 px-2.5 py-1 rounded-full transition disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-white border-t border-gray-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about menu, veg, ₹200, order..."
              disabled={loading}
              className="flex-1 text-sm bg-gray-100 rounded-xl px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="p-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white disabled:opacity-40 transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default FloatingChatbot;
