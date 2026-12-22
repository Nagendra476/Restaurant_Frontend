import React from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { MessageSquareHeart, AlertTriangle, Sparkles, Star } from "lucide-react";

const SENTIMENT_BADGE = {
  Positive: "bg-green-100 text-green-800",
  Neutral: "bg-gray-100 text-gray-700",
  Negative: "bg-red-100 text-red-800",
};

const AdminSentimentTab = ({ sentimentData }) => {
  if (!sentimentData) return null;

  const counts = sentimentData.sentiment_counts || {};
  const percentages = sentimentData.sentiment_percentages || {};
  const trend = sentimentData.satisfaction_trend || [];
  const complaints = sentimentData.frequent_complaints || [];
  const suggestions = sentimentData.improvement_suggestions || [];
  const recentReviews = sentimentData.recent_reviews || [];

  const barData = [
    { name: "Positive", count: counts.Positive || 0 },
    { name: "Neutral", count: counts.Neutral || 0 },
    { name: "Negative", count: counts.Negative || 0 },
  ];

  return (
    <div className="space-y-8">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <p className="text-xs font-semibold text-gray-500 uppercase">Total Reviews</p>
          <p className="text-3xl font-extrabold text-gray-900 mt-1">
            {sentimentData.total_reviews}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-5">
          <p className="text-xs font-semibold text-gray-500 uppercase">Avg Rating</p>
          <p className="text-3xl font-extrabold text-amber-500 mt-1 flex items-center gap-1.5">
            {sentimentData.average_rating}
            <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
          </p>
        </div>
        <div className="bg-green-50 rounded-2xl border border-green-200 p-5">
          <p className="text-xs font-semibold text-green-700 uppercase">Positive</p>
          <p className="text-3xl font-extrabold text-green-800 mt-1">
            {percentages.Positive || 0}%
          </p>
        </div>
        <div className="bg-red-50 rounded-2xl border border-red-200 p-5">
          <p className="text-xs font-semibold text-red-700 uppercase">Negative</p>
          <p className="text-3xl font-extrabold text-red-800 mt-1">
            {percentages.Negative || 0}%
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <MessageSquareHeart className="w-5 h-5 text-indigo-600" />
            Sentiment Distribution
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} name="Reviews" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">
            Customer Satisfaction Trend
          </h3>
          {trend.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-gray-500 bg-gray-50 rounded-xl">
              Submit reviews to track satisfaction trends over time.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis domain={[0, 5]} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="avg_rating"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    name="Avg Rating"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Complaints & AI Improvement Suggestions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-4">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            Frequently Mentioned Complaints
          </h3>
          {complaints.length === 0 ? (
            <p className="text-sm text-gray-500">
              No recurring complaint topics detected.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {complaints.map((c) => (
                <span
                  key={c.topic}
                  className="px-3.5 py-1.5 rounded-full bg-red-50 border border-red-200 text-red-800 text-sm font-semibold"
                >
                  {c.topic} ({c.mentions})
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-white rounded-2xl border border-orange-100 p-6">
          <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-orange-500" />
            AI Improvement Suggestions
          </h3>
          <ul className="space-y-2.5">
            {suggestions.map((s, idx) => (
              <li
                key={idx}
                className="bg-white border border-orange-100 rounded-xl p-3 text-sm text-gray-700"
              >
                {s}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Recent Reviews List */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Customer Reviews</h3>
        {recentReviews.length === 0 ? (
          <p className="text-sm text-gray-500">No reviews submitted yet.</p>
        ) : (
          <div className="space-y-3">
            {recentReviews.map((rev) => (
              <div
                key={rev.id}
                className="border border-gray-100 bg-gray-50 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-gray-900">
                      {rev.user_name || "Customer"}
                    </span>
                    {rev.dish_name && (
                      <span className="text-xs bg-white border border-gray-200 px-2 py-0.5 rounded-full text-gray-600">
                        {rev.dish_name}
                      </span>
                    )}
                    <span className="text-xs font-bold text-amber-600">
                      {rev.rating}★
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        SENTIMENT_BADGE[rev.sentiment_label] || "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {rev.sentiment_label || "Neutral"}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700 mt-1.5">{rev.comment}</p>
                  {Array.isArray(rev.key_topics) && rev.key_topics.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {rev.key_topics.map((t) => (
                        <span
                          key={t}
                          className="text-[11px] bg-white border border-gray-200 text-gray-600 px-2 py-0.5 rounded"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <span className="text-xs text-gray-400 shrink-0">
                  {new Date(rev.created_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminSentimentTab;
