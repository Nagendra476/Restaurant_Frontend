import axios from "axios";

export const BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "https://restaurant-backend-26lz.onrender.com"
).replace(/\/+$/, "");

export const API_BASE_URL = BASE_URL.endsWith("/api")
  ? BASE_URL
  : `${BASE_URL}/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
});

const PUBLIC_AUTH_PATHS = ["/register/", "/login/"];
const PUBLIC_READ_PATHS = [
  "/categories/",
  "/product/",
  "/recommendations/",
  "/chatbot/",
  "/reviews/",
];

export const clearAuthStorage = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("userid");
  localStorage.removeItem("is_superuser");
  window.dispatchEvent(new Event("storage"));
};

api.interceptors.request.use(
  (config) => {
    const url = config.url || "";
    const isPublicAuth = PUBLIC_AUTH_PATHS.some((path) => url.startsWith(path));
    if (isPublicAuth) {
      if (config.headers?.Authorization) {
        delete config.headers.Authorization;
      }
      return config;
    }

    const token = localStorage.getItem("token");
    if (
      token &&
      token !== "null" &&
      token !== "undefined" &&
      !config.headers.Authorization
    ) {
      config.headers.Authorization = `Token ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const statusCode = error.response?.status;
    const detail = String(error.response?.data?.detail || "").toLowerCase();

    if (
      statusCode === 401 &&
      (detail.includes("invalid token") || detail.includes("authentication credentials"))
    ) {
      clearAuthStorage();
      const url = originalRequest?.url || "";
      const isPublicEndpoint = PUBLIC_READ_PATHS.some((p) => url.startsWith(p));
      if (isPublicEndpoint && originalRequest && !originalRequest._retriedWithoutAuth) {
        originalRequest._retriedWithoutAuth = true;
        if (originalRequest.headers) {
          delete originalRequest.headers.Authorization;
        }
        return api(originalRequest);
      }
    }
    return Promise.reject(error);
  }
);

const FALLBACK_DISH_IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">' +
      '<rect width="400" height="300" fill="#fef3c7"/>' +
      '<circle cx="200" cy="145" r="70" fill="#f97316" opacity="0.18"/>' +
      '<circle cx="200" cy="145" r="52" fill="#ffffff" stroke="#f97316" stroke-width="4"/>' +
      '<text x="200" y="153" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" font-weight="bold" fill="#c2410c">BookMyOrder</text>' +
      '<text x="200" y="245" text-anchor="middle" font-family="Arial,sans-serif" font-size="14" fill="#9a3412">Freshly Prepared</text>' +
    "</svg>"
  );

export const resolveMediaUrl = (path) => {
  if (!path) return FALLBACK_DISH_IMAGE;
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:")) {
    return path;
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${BASE_URL}${normalizedPath}`;
};

export const getMenuItems = async () => {
  const res = await api.get("/categories/");
  return res.data;
};

export const placeOrder = async (order) => {
  const res = await api.post("/Order/", order);
  return res.data;
};

export const getRecommendations = async (params = {}) => {
  const res = await api.get("/recommendations/", { params });
  return res.data;
};

export const getSimilarDishes = async (dishId, limit = 4) => {
  const res = await api.get(`/recommendations/similar/${dishId}/`, {
    params: { limit },
  });
  return res.data;
};

export const getUserPreferences = async () => {
  const res = await api.get("/preferences/");
  return res.data;
};

export const updateUserPreferences = async (preferences) => {
  const res = await api.put("/preferences/", preferences);
  return res.data;
};

export const sendChatMessage = async (message, history = []) => {
  const res = await api.post("/chatbot/", { message, history });
  return res.data;
};

export const addToCartItem = async (categoryId, quantity = 1) => {
  const res = await api.post("/cart/add/", {
    category: categoryId,
    quantity,
  });
  return res.data;
};

export const getCartSummary = async () => {
  const res = await api.get("/cart/");
  return res.data;
};

export const updateCartItemQty = async (cartItemId, quantity) => {
  const res = await api.put(`/cart/update/${cartItemId}/`, { quantity });
  return res.data;
};

export const removeCartItem = async (cartItemId) => {
  const res = await api.delete(`/cart/remove/${cartItemId}/`);
  return res.data;
};

export const clearCartItems = async () => {
  const res = await api.post("/cart/clear/");
  return res.data;
};

export const submitReview = async (payload) => {
  const res = await api.post("/reviews/", payload);
  return res.data;
};

export const getReviews = async (params = {}) => {
  const res = await api.get("/reviews/", { params });
  return res.data;
};

export const updateOrderStatus = async (orderId, orderStatus) => {
  const res = await api.patch(`/admin/orders/${orderId}/status/`, {
    status: orderStatus,
  });
  return res.data;
};

export const getAdminSalesPrediction = async (days = 7) => {
  const res = await api.get("/admin/sales-prediction/", { params: { days } });
  return res.data;
};

export const getAdminReviewAnalytics = async () => {
  const res = await api.get("/admin/review-analytics/");
  return res.data;
};

export const getAdminInventory = async (days = 7) => {
  const res = await api.get("/admin/inventory/", { params: { days } });
  return res.data;
};

export const createIngredient = async (payload) => {
  const res = await api.post("/admin/inventory/ingredients/", payload);
  return res.data;
};

export const restockIngredient = async (ingredientId, quantity, reason = "Admin restock") => {
  const res = await api.post(`/admin/inventory/ingredients/${ingredientId}/restock/`, {
    quantity,
    reason,
  });
  return res.data;
};

export const saveDishRecipe = async (payload) => {
  const res = await api.post("/admin/inventory/recipes/", payload);
  return res.data;
};

export const getFoodPresets = async () => {
  const res = await api.get("/categories/presets/");
  return res.data;
};

export const bulkCreateFoodItems = async (selectedItems) => {
  const formData = new FormData();
  const payloadItems = selectedItems.map((item, idx) => {
    if (item.imageFile) {
      formData.append(`img_${idx}`, item.imageFile);
    }
    return {
      name: item.name,
      price: item.price,
      food_category: item.food_category,
      is_veg: item.is_veg,
      ingredients: item.ingredients || "",
      description: item.description || "",
      prep_time_mins: item.prep_time_mins || 15,
    };
  });
  formData.append("items", JSON.stringify(payloadItems));
  const res = await api.post("/categories/bulk/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const createFoodItem = async (formData) => {
  const res = await api.post("/categories/", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const updateFoodItem = async (id, data) => {
  const headers =
    data instanceof FormData ? { "Content-Type": "multipart/form-data" } : undefined;
  const res = await api.patch(`/categories/${id}/`, data, { headers });
  return res.data;
};

export const deleteFoodItem = async (id) => {
  const res = await api.delete(`/categories/${id}/`);
  return res.data;
};

export const getSavedAddresses = async () => {
  const res = await api.get("/get_addresses/");
  return res.data;
};

export const previewCheckout = async (payload) => {
  const res = await api.post("/checkout/", payload);
  return res.data;
};

export const createRazorpayOrder = async (payload) => {
  const res = await api.post("/payment/create/", payload);
  return res.data;
};

export const verifyRazorpayPayment = async (payload) => {
  const res = await api.post("/payment/verify/", payload);
  return res.data;
};

export const getUserOrders = async () => {
  const res = await api.get("/orders/");
  return res.data;
};

export const getOrderDetails = async (orderId) => {
  const res = await api.get(`/orders/${orderId}/`);
  return res.data;
};

export const getAdminOrders = async () => {
  const res = await api.get("/admin/orders/");
  return res.data;
};

export default api;
