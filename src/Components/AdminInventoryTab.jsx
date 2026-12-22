import React, { useState } from "react";
import { AlertTriangle, PackagePlus, Utensils, History } from "lucide-react";
import {
  createIngredient,
  restockIngredient,
  saveDishRecipe,
} from "../Api/Api";

const STATUS_STYLE = {
  Healthy: "bg-green-100 text-green-800",
  "Reorder Soon": "bg-amber-100 text-amber-800",
  "Low Stock": "bg-orange-100 text-orange-800",
  "Out of Stock": "bg-red-100 text-red-800",
};

const AdminInventoryTab = ({ inventoryData, dishes = [], onRefresh }) => {
  const [ingForm, setIngForm] = useState({
    name: "",
    unit: "g",
    current_stock: "",
    reorder_threshold: "",
    cost_per_unit: "",
  });
  const [recipeForm, setRecipeForm] = useState({
    category: "",
    ingredient: "",
    quantity_required: "",
  });
  const [saving, setSaving] = useState(false);

  const alerts = inventoryData?.alerts || [];
  const ingredients = inventoryData?.ingredients || [];
  const recommendations = inventoryData?.restock_recommendations || [];
  const logs = inventoryData?.recent_logs || [];
  const recipes = inventoryData?.recipes || [];

  const handleAddIngredient = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createIngredient({
        name: ingForm.name.trim(),
        unit: ingForm.unit,
        current_stock: Number(ingForm.current_stock || 0),
        reorder_threshold: Number(ingForm.reorder_threshold || 500),
        cost_per_unit: Number(ingForm.cost_per_unit || 0),
      });
      setIngForm({
        name: "",
        unit: "g",
        current_stock: "",
        reorder_threshold: "",
        cost_per_unit: "",
      });
      await onRefresh();
    } catch (err) {
      console.error("Failed to create ingredient:", err);
      alert(err.response?.data?.name?.[0] || "Could not add ingredient.");
    } finally {
      setSaving(false);
    }
  };

  const handleRestock = async (ing) => {
    const suggested = ing.recommended_restock_qty > 0 ? ing.recommended_restock_qty : 500;
    const raw = window.prompt(
      `Enter restock quantity for ${ing.name} (${ing.unit}):`,
      String(suggested)
    );
    if (!raw) return;
    const qty = Number(raw);
    if (!qty || qty <= 0) return;

    try {
      await restockIngredient(ing.id, qty, "Admin dashboard restock");
      await onRefresh();
    } catch (err) {
      console.error("Restock failed:", err);
      alert("Restock failed.");
    }
  };

  const handleSaveRecipe = async (e) => {
    e.preventDefault();
    if (!recipeForm.category || !recipeForm.ingredient || !recipeForm.quantity_required) return;
    setSaving(true);
    try {
      await saveDishRecipe({
        category: Number(recipeForm.category),
        ingredient: Number(recipeForm.ingredient),
        quantity_required: Number(recipeForm.quantity_required),
      });
      setRecipeForm({ category: "", ingredient: "", quantity_required: "" });
      await onRefresh();
    } catch (err) {
      console.error("Failed to save recipe:", err);
      alert("Could not save dish recipe mapping.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Low-Stock Alerts Banner */}
      {alerts.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
          <h3 className="text-base font-bold text-red-800 flex items-center gap-2 mb-2">
            <AlertTriangle className="w-5 h-5" />
            Inventory Shortage Alerts ({alerts.length})
          </h3>
          <ul className="space-y-1.5 text-sm text-red-700">
            {alerts.map((a) => (
              <li key={a.ingredient_id}>
                • <strong>{a.status}:</strong> {a.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Restocking Recommendations */}
      <div className="bg-gradient-to-r from-amber-50 to-white border border-amber-200 rounded-2xl p-5">
        <h3 className="text-base font-bold text-gray-900 mb-2">
          🤖 AI Restocking Recommendations
        </h3>
        <ul className="space-y-1.5 text-sm text-gray-700">
          {recommendations.map((rec, idx) => (
            <li key={idx}>• {rec}</li>
          ))}
        </ul>
      </div>

      {/* Ingredient Stock Table */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">
          Ingredient Stock & 7-Day Requirement Forecast
        </h3>

        {ingredients.length === 0 ? (
          <p className="text-sm text-gray-500">
            No ingredients tracked yet. Use the form below to add kitchen ingredients.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                  <th className="py-3 pr-4">Ingredient</th>
                  <th className="py-3 px-3">Current Stock</th>
                  <th className="py-3 px-3">Reorder Level</th>
                  <th className="py-3 px-3">Est. 7d Usage</th>
                  <th className="py-3 px-3">Days Left</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 pl-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {ingredients.map((ing) => (
                  <tr key={ing.id} className="hover:bg-gray-50">
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-gray-900">{ing.name}</p>
                      {ing.used_in_dishes?.length > 0 && (
                        <p className="text-xs text-gray-400">
                          Used in: {ing.used_in_dishes.join(", ")}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3 font-medium">
                      {ing.current_stock} {ing.unit}
                    </td>
                    <td className="py-3 px-3 text-gray-600">
                      {ing.reorder_threshold} {ing.unit}
                    </td>
                    <td className="py-3 px-3 font-medium text-indigo-700">
                      {ing.projected_7d_usage} {ing.unit}
                    </td>
                    <td className="py-3 px-3">
                      {ing.days_remaining !== null ? `${ing.days_remaining} d` : "—"}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          STATUS_STYLE[ing.status] || "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {ing.status}
                      </span>
                    </td>
                    <td className="py-3 pl-3">
                      <button
                        onClick={() => handleRestock(ing)}
                        className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition"
                      >
                        Restock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Ingredient & Link Dish Recipe Forms */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleAddIngredient}
          className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4"
        >
          <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <PackagePlus className="w-5 h-5 text-green-600" />
            Add New Ingredient
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Name (e.g., Basmati Rice)"
              value={ingForm.name}
              onChange={(e) => setIngForm((p) => ({ ...p, name: e.target.value }))}
              className="border border-gray-200 rounded-xl px-3 py-2 text-sm"
            />
            <select
              value={ingForm.unit}
              onChange={(e) => setIngForm((p) => ({ ...p, unit: e.target.value }))}
              className="border border-gray-200 rounded-xl px-3 py-2 text-sm"
            >
              <option value="g">Grams (g)</option>
              <option value="kg">Kilograms (kg)</option>
              <option value="ml">Milliliters (ml)</option>
              <option value="l">Liters (l)</option>
              <option value="pcs">Pieces (pcs)</option>
            </select>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              placeholder="Initial Stock"
              value={ingForm.current_stock}
              onChange={(e) =>
                setIngForm((p) => ({ ...p, current_stock: e.target.value }))
              }
              className="border border-gray-200 rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="number"
              required
              min="0"
              step="0.01"
              placeholder="Reorder Threshold"
              value={ingForm.reorder_threshold}
              onChange={(e) =>
                setIngForm((p) => ({ ...p, reorder_threshold: e.target.value }))
              }
              className="border border-gray-200 rounded-xl px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Cost per unit (₹)"
              value={ingForm.cost_per_unit}
              onChange={(e) =>
                setIngForm((p) => ({ ...p, cost_per_unit: e.target.value }))
              }
              className="col-span-2 border border-gray-200 rounded-xl px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded-xl text-sm font-semibold disabled:opacity-50"
          >
            Add Ingredient
          </button>
        </form>

        <form
          onSubmit={handleSaveRecipe}
          className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4"
        >
          <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <Utensils className="w-5 h-5 text-orange-500" />
            Link Dish Recipe (Auto-Deduct on Order)
          </h3>

          <div className="space-y-3">
            <select
              required
              value={recipeForm.category}
              onChange={(e) =>
                setRecipeForm((p) => ({ ...p, category: e.target.value }))
              }
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm"
            >
              <option value="">Select Menu Dish...</option>
              {dishes.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-3">
              <select
                required
                value={recipeForm.ingredient}
                onChange={(e) =>
                  setRecipeForm((p) => ({ ...p, ingredient: e.target.value }))
                }
                className="border border-gray-200 rounded-xl px-3 py-2 text-sm"
              >
                <option value="">Select Ingredient...</option>
                {ingredients.map((ing) => (
                  <option key={ing.id} value={ing.id}>
                    {ing.name} ({ing.unit})
                  </option>
                ))}
              </select>

              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                placeholder="Qty per dish serving"
                value={recipeForm.quantity_required}
                onChange={(e) =>
                  setRecipeForm((p) => ({
                    ...p,
                    quantity_required: e.target.value,
                  }))
                }
                className="border border-gray-200 rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white py-2 rounded-xl text-sm font-semibold disabled:opacity-50"
          >
            Save Recipe Mapping
          </button>

          {recipes.length > 0 && (
            <div className="pt-2 border-t border-gray-100 max-h-28 overflow-y-auto text-xs text-gray-600 space-y-1">
              {recipes.map((r) => (
                <p key={r.id}>
                  • Dish #{r.category}: {r.quantity_required} {r.ingredient_unit}{" "}
                  {r.ingredient_name}
                </p>
              ))}
            </div>
          )}
        </form>
      </div>

      {/* Recent Stock Logs */}
      {logs.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <h3 className="text-base font-bold text-gray-900 flex items-center gap-2 mb-3">
            <History className="w-5 h-5 text-gray-600" />
            Recent Stock Activity
          </h3>
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between text-sm bg-gray-50 px-3.5 py-2 rounded-xl"
              >
                <div>
                  <span className="font-semibold text-gray-800">
                    {log.ingredient_name}
                  </span>{" "}
                  <span className="text-gray-500">— {log.reason}</span>
                </div>
                <span
                  className={`font-bold ${
                    log.change_amount >= 0 ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {log.change_amount >= 0 ? `+${log.change_amount}` : log.change_amount}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminInventoryTab;
