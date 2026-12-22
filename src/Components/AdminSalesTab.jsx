import React from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { TrendingUp, Lightbulb, Award } from "lucide-react";
import Piechart from "./Piechart";

const AdminSalesTab = ({
  salesData,
  mode,
  setMode,
  profitChartData,
  selectedDay,
  setSelectedDay,
}) => {
  const forecast = salesData?.sales_forecast || [];
  const topDishes = salesData?.top_selling_dishes || [];
  const demandForecast = salesData?.dish_demand_forecast || [];
  const insights = salesData?.business_insights || [];

  const demandMap = {};
  demandForecast.forEach((d) => {
    demandMap[d.category_id] = d;
  });

  return (
    <div className="space-y-8">
      {/* AI 7-Day Sales Forecast & Business Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-600" />
                7-Day AI Revenue & Order Prediction
              </h3>
              <p className="text-xs text-gray-500">
                {salesData?.has_sufficient_data
                  ? "Forecasted using pandas + scikit-learn Ridge regression on historical orders"
                  : "Showing baseline projection from available order history"}
              </p>
            </div>
          </div>

          {forecast.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-gray-500 text-sm bg-gray-50 rounded-xl">
              No order history yet to generate forecasts.
            </div>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={forecast}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day_name" />
                  <YAxis />
                  <Tooltip
                    formatter={(value, name) =>
                      name === "Predicted Revenue (₹)"
                        ? `₹${Number(value).toLocaleString()}`
                        : value
                    }
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="predicted_revenue"
                    stroke="#4f46e5"
                    fill="#c7d2fe"
                    name="Predicted Revenue (₹)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* AI Business Insights */}
        <div className="bg-gradient-to-br from-indigo-50 to-white rounded-2xl border border-indigo-100 p-6 shadow-xs">
          <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-4">
            <Lightbulb className="w-5 h-5 text-amber-500" />
            AI Business Insights
          </h3>
          <ul className="space-y-3">
            {insights.map((insight, idx) => (
              <li
                key={idx}
                className="bg-white border border-indigo-100 rounded-xl p-3 text-sm text-gray-700 leading-relaxed shadow-2xs"
              >
                {insight}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Top Selling Dishes & Expected 7-Day Demand */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs">
        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-4">
          <Award className="w-5 h-5 text-orange-500" />
          Top-Selling Dishes & Expected 7-Day Demand
        </h3>

        {topDishes.length === 0 ? (
          <p className="text-sm text-gray-500">No dish sales recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500 text-xs uppercase">
                  <th className="py-3 pr-4">Dish</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Units Sold</th>
                  <th className="py-3 px-4">Revenue</th>
                  <th className="py-3 px-4">Expected Next 7 Days</th>
                  <th className="py-3 pl-4">Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {topDishes.map((dish) => {
                  const forecastItem = demandMap[dish.category_id];
                  const trend = forecastItem?.trend || "Steady";
                  return (
                    <tr key={dish.category_id} className="hover:bg-gray-50">
                      <td className="py-3 pr-4 font-semibold text-gray-900">
                        {dish.name}
                      </td>
                      <td className="py-3 px-4 text-gray-600">
                        {dish.food_category}
                      </td>
                      <td className="py-3 px-4 font-medium">{dish.units_sold}</td>
                      <td className="py-3 px-4 font-semibold text-green-700">
                        ₹{Number(dish.revenue).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-semibold text-indigo-700">
                        {forecastItem ? `${forecastItem.expected_next_7_days} units` : "—"}
                      </td>
                      <td className="py-3 pl-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            trend === "Rising"
                              ? "bg-green-100 text-green-800"
                              : trend === "Cooling"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {trend}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Preserved Historical Daily / Weekly / Monthly Profit Breakdown */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h3 className="text-xl font-bold text-indigo-700">
            📊 {mode.toUpperCase()} Revenue & Profit Breakdown
          </h3>
          <div className="flex gap-2">
            {["day", "week", "month"].map((m) => (
              <button
                key={m}
                className={`px-4 py-2 rounded-xl text-sm font-semibold capitalize transition ${
                  mode === m
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
                onClick={() => setMode(m)}
              >
                {m === "day" ? "Daily" : m === "week" ? "Weekly" : "Monthly"}
              </button>
            ))}
          </div>
        </div>

        {profitChartData.length === 0 ? (
          <p className="text-sm text-gray-500 py-8 text-center">
            No historical revenue data for this period.
          </p>
        ) : (
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={profitChartData}
                onClick={
                  mode === "day"
                    ? (barData) => {
                        if (barData?.activeLabel) {
                          setSelectedDay(barData.activeLabel);
                        }
                      }
                    : null
                }
                barCategoryGap="15%"
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fill: "#4F46E5", fontSize: 12 }} />
                <YAxis />
                <Tooltip formatter={(value) => `₹${Number(value).toLocaleString()}`} />
                <Legend />
                <Bar
                  dataKey="total"
                  fill="#65251cc0"
                  name="Total Sales"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="profit"
                  fill="#297f37ff"
                  name="Profit (20%)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {mode === "day" && <Piechart selectedDay={selectedDay} />}
      </div>
    </div>
  );
};

export default AdminSalesTab;
