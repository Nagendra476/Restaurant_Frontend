import { useEffect, useState } from "react";
import {
  IndianRupee,
  ShoppingBag,
  Users,
  TrendingUp,
  MessageSquareHeart,
  Package,
  UtensilsCrossed,
} from "lucide-react";
import api, {
  getAdminInventory,
  getAdminReviewAnalytics,
  getAdminSalesPrediction,
  getMenuItems,
} from "../Api/Api";
import Navbar from "./Navbar";
import Backcomp from "./Backcomp";
import AdminSalesTab from "./AdminSalesTab";
import AdminSentimentTab from "./AdminSentimentTab";
import AdminInventoryTab from "./AdminInventoryTab";
import AdminFoodManager from "./AdminFoodManager";

function Profits() {
  const [activeTab, setActiveTab] = useState("sales");
  const [profitChartData, setProfitChartData] = useState([]);
  const [selectedDay, setSelectedDay] = useState(null);
  const [mode, setMode] = useState("day");

  const [salesData, setSalesData] = useState(null);
  const [sentimentData, setSentimentData] = useState(null);
  const [inventoryData, setInventoryData] = useState(null);
  const [dishes, setDishes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  const loadDashboard = async () => {
    if (!token) {
      setError("Please login as an administrator to view the AI analytics dashboard.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const [salesRes, sentimentRes, invRes, menuRes] = await Promise.all([
        getAdminSalesPrediction(7),
        getAdminReviewAnalytics(),
        getAdminInventory(7),
        getMenuItems(),
      ]);
      setSalesData(salesRes);
      setSentimentData(sentimentRes);
      setInventoryData(invRes);
      setDishes(menuRes);
    } catch (err) {
      console.error("Admin dashboard load error:", err);
      setError(
        err.response?.status === 403
          ? "Administrator privileges are required to view this dashboard."
          : "Failed to load admin AI analytics. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const url =
      mode === "day"
        ? "/dayprofits/"
        : mode === "week"
        ? "/weekprofits/"
        : "/monthprofits/";

    api
      .get(url)
      .then((resp) => {
        const formatted = resp.data.map((item) => ({
          label:
            mode === "day"
              ? item.day
              : mode === "week"
              ? `Week ${item.week}`
              : item.month,
          total: item.total_sum,
          profit: item.total_sum * 0.2,
        }));
        setProfitChartData(formatted);
      })
      .catch((err) => {
        console.error("Profit chart error:", err);
      });
  }, [mode, token]);

  const kpis = salesData?.kpis || {
    total_revenue: 0,
    total_orders: 0,
    active_customers: 0,
    avg_order_value: 0,
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="w-full">
        <Navbar />
      </div>

      <div className="absolute top-20 left-4 z-40">
        <Backcomp />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 pl-10 sm:pl-0">
          <h1 className="text-3xl font-extrabold text-gray-900">
            Admin AI Analytics & Operations
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Real-time order intelligence, sales forecasting, review sentiment, and smart inventory
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 bg-white rounded-2xl border border-gray-200 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-2xl flex items-center justify-between">
            <span>{error}</span>
            <button
              onClick={loadDashboard}
              className="px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* Top KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-2xs flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">
                    Total Revenue
                  </p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-1">
                    ₹{Number(kpis.total_revenue).toLocaleString()}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-green-100 text-green-700 flex items-center justify-center">
                  <IndianRupee className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-2xs flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">
                    Total Orders
                  </p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-1">
                    {kpis.total_orders}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-2xs flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">
                    Active Customers
                  </p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-1">
                    {kpis.active_customers}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-2xs flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">
                    Avg Order Value
                  </p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-1">
                    ₹{Number(kpis.avg_order_value).toLocaleString()}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Section Tabs */}
            <div className="flex flex-wrap gap-2 mb-6">
              <button
                onClick={() => setActiveTab("sales")}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                  activeTab === "sales"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                Sales & AI Prediction
              </button>

              <button
                onClick={() => setActiveTab("sentiment")}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                  activeTab === "sentiment"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
                }`}
              >
                <MessageSquareHeart className="w-4 h-4" />
                Review Sentiment ({sentimentData?.total_reviews || 0})
              </button>

              <button
                onClick={() => setActiveTab("inventory")}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                  activeTab === "inventory"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
                }`}
              >
                <Package className="w-4 h-4" />
                Smart Inventory
                {inventoryData?.low_stock_count > 0 && (
                  <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                    {inventoryData.low_stock_count}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab("menu")}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
                  activeTab === "menu"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-100"
                }`}
              >
                <UtensilsCrossed className="w-4 h-4" />
                Food Items ({dishes.length})
              </button>
            </div>

            {activeTab === "sales" && (
              <AdminSalesTab
                salesData={salesData}
                mode={mode}
                setMode={setMode}
                profitChartData={profitChartData}
                selectedDay={selectedDay}
                setSelectedDay={setSelectedDay}
              />
            )}

            {activeTab === "sentiment" && (
              <AdminSentimentTab sentimentData={sentimentData} />
            )}

            {activeTab === "inventory" && (
              <AdminInventoryTab
                inventoryData={inventoryData}
                dishes={dishes}
                onRefresh={loadDashboard}
              />
            )}

            {activeTab === "menu" && (
              <AdminFoodManager onDataChanged={loadDashboard} />
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default Profits;
