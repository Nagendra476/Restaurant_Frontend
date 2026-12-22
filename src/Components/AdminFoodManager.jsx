import React, { useEffect, useMemo, useState } from "react";
import {
  CheckSquare,
  Database,
  Edit3,
  PlusCircle,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  bulkCreateFoodItems,
  createFoodItem,
  deleteFoodItem,
  getFoodPresets,
  getMenuItems,
  resolveMediaUrl,
  updateFoodItem,
} from "../Api/Api";

const PRESET_GROUPS = ["All", "South Indian", "North Indian", "Fast Food", "Beverages"];

const AdminFoodManager = ({ onDataChanged }) => {
  const [presets, setPresets] = useState([]);
  const [savedItems, setSavedItems] = useState([]);
  const [activeGroup, setActiveGroup] = useState("All");
  const [loading, setLoading] = useState(true);
  const [savingBulk, setSavingBulk] = useState(false);
  const [savingCustom, setSavingCustom] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Custom single-item form
  const [customForm, setCustomForm] = useState({
    name: "",
    price: "",
    food_category: "South Indian",
    is_veg: true,
    ingredients: "",
    description: "",
    prep_time_mins: "15",
    img: null,
  });
  const [customPreview, setCustomPreview] = useState(null);

  // Inline edit state for already-saved TiDB records
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    name: "",
    price: "",
    food_category: "",
    is_veg: true,
    is_available: true,
    imgFile: null,
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const user = useMemo(() => {
    try {
      const raw = localStorage.getItem("user");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, []);
  const isAdmin = Boolean(user?.is_superuser || user?.is_staff);

  const loadFromTiDB = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const [presetRes, menuRes] = await Promise.all([
        getFoodPresets(),
        getMenuItems(),
      ]);
      const initializedPresets = (presetRes.presets || []).map((item) => ({
        ...item,
        selected: false,
        imageFile: null,
        imagePreview: null,
      }));
      setPresets(initializedPresets);
      setSavedItems(menuRes || []);
    } catch (err) {
      console.error("Failed to load food items:", err);
      setErrorMsg(
        err.response?.status === 401 || err.response?.status === 403
          ? "Authenticated admin access is required to manage food items."
          : "Could not load food items from TiDB."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadFromTiDB();
    } else {
      setLoading(false);
    }
  }, [isAdmin]);

  const visiblePresets = useMemo(() => {
    if (activeGroup === "All") return presets;
    return presets.filter((p) => p.food_category === activeGroup);
  }, [presets, activeGroup]);

  const selectedCount = useMemo(
    () => presets.filter((p) => p.selected && !p.already_saved).length,
    [presets]
  );

  const updatePresetField = (nameKey, patch) => {
    setPresets((prev) =>
      prev.map((item) => (item.name === nameKey ? { ...item, ...patch } : item))
    );
  };

  const handleSelectAllVisible = (selectState) => {
    const visibleNames = new Set(
      visiblePresets.filter((p) => !p.already_saved).map((p) => p.name)
    );
    setPresets((prev) =>
      prev.map((item) =>
        visibleNames.has(item.name) ? { ...item, selected: selectState } : item
      )
    );
  };

  const handleSaveSelected = async () => {
    const selected = presets.filter((p) => p.selected && !p.already_saved);
    if (selected.length === 0) return;

    setSavingBulk(true);
    setErrorMsg("");
    setStatusBanner(null);

    try {
      const res = await bulkCreateFoodItems(selected);
      await loadFromTiDB();
      if (onDataChanged) onDataChanged();
      setStatusBanner({
        type: "success",
        text: `Saved ${res.created_count} food item(s) to TiDB Cloud (bookmyorder). Verified total saved in TiDB: ${res.total_saved_in_db}.`,
      });
    } catch (err) {
      console.error("Bulk save failed:", err);
      const msg =
        err.response?.data?.error ||
        "Failed to save selected items. Check for duplicates or invalid prices.";
      setErrorMsg(msg);
    } finally {
      setSavingBulk(false);
    }
  };

  const handleCreateCustom = async (e) => {
    e.preventDefault();
    setSavingCustom(true);
    setErrorMsg("");
    setStatusBanner(null);

    const fd = new FormData();
    fd.append("name", customForm.name.trim());
    fd.append("price", customForm.price);
    fd.append("food_category", customForm.food_category);
    fd.append("is_veg", customForm.is_veg);
    fd.append("ingredients", customForm.ingredients);
    fd.append("description", customForm.description);
    fd.append("prep_time_mins", customForm.prep_time_mins || "15");
    if (customForm.img) {
      fd.append("img", customForm.img);
    }

    try {
      const created = await createFoodItem(fd);
      setCustomForm({
        name: "",
        price: "",
        food_category: "South Indian",
        is_veg: true,
        ingredients: "",
        description: "",
        prep_time_mins: "15",
        img: null,
      });
      setCustomPreview(null);
      await loadFromTiDB();
      if (onDataChanged) onDataChanged();
      setStatusBanner({
        type: "success",
        text: `Added "${created.name}" (₹${created.price}) to TiDB Cloud.`,
      });
    } catch (err) {
      console.error("Create custom item error:", err);
      const errData = err.response?.data;
      setErrorMsg(
        errData?.name?.[0] ||
          errData?.price?.[0] ||
          errData?.error ||
          "Failed to add food item."
      );
    } finally {
      setSavingCustom(false);
    }
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditForm({
      name: item.name,
      price: item.price,
      food_category: item.food_category || "Main Course",
      is_veg: Boolean(item.is_veg),
      is_available: item.is_available !== false,
      imgFile: null,
    });
  };

  const handleSaveEdit = async (id) => {
    setSavingEdit(true);
    setErrorMsg("");
    try {
      const fd = new FormData();
      fd.append("name", editForm.name.trim());
      fd.append("price", editForm.price);
      fd.append("food_category", editForm.food_category);
      fd.append("is_veg", editForm.is_veg);
      fd.append("is_available", editForm.is_available);
      if (editForm.imgFile) {
        fd.append("img", editForm.imgFile);
      }
      await updateFoodItem(id, fd);
      setEditingId(null);
      await loadFromTiDB();
      if (onDataChanged) onDataChanged();
      setStatusBanner({
        type: "success",
        text: `Updated "${editForm.name}" in TiDB Cloud.`,
      });
    } catch (err) {
      console.error("Update failed:", err);
      const errData = err.response?.data;
      setErrorMsg(errData?.name?.[0] || errData?.price?.[0] || "Failed to update item.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}" from TiDB database?`)) return;
    setErrorMsg("");
    try {
      await deleteFoodItem(item.id);
      await loadFromTiDB();
      if (onDataChanged) onDataChanged();
      setStatusBanner({
        type: "success",
        text: `Deleted "${item.name}" from TiDB Cloud.`,
      });
    } catch (err) {
      console.error("Delete failed:", err);
      setErrorMsg("Could not delete food item.");
    }
  };

  if (!isAdmin) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-2xl text-center">
        Only authenticated administrators can add, edit, or delete food items.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-gray-500">
        Loading food catalog and TiDB records...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* TiDB Live Summary Header */}
      <div className="bg-gradient-to-r from-red-600 to-orange-500 text-white rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full mb-2">
            <Database className="w-3.5 h-3.5" />
            TiDB Cloud (`bookmyorder.api_category`)
          </div>
          <h2 className="text-2xl font-extrabold">Restaurant Food Item Manager</h2>
          <p className="text-sm text-orange-100 mt-0.5">
            Select preset dishes, customize names/prices/images, and manage live TiDB menu items.
          </p>
        </div>
        <div className="bg-white text-gray-900 rounded-2xl px-5 py-3 text-center shadow-sm shrink-0">
          <p className="text-xs font-semibold text-gray-500 uppercase">Saved in TiDB</p>
          <p className="text-3xl font-extrabold text-red-600">{savedItems.length}</p>
        </div>
      </div>

      {statusBanner && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-xl text-sm font-semibold">
          ✅ {statusBanner.text}
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm font-semibold">
          ❌ {errorMsg}
        </div>
      )}

      {/* SECTION 1: Preset Food Catalog with Checkboxes */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-5">
          <div>
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-red-600" />
              Select Preset Food Items to Add
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Edit name, price, or upload an image before clicking Save Selected Items.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectAllVisible(true)}
              className="px-3 py-1.5 text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg"
            >
              Select Unsaved in Tab
            </button>
            <button
              type="button"
              onClick={() => handleSelectAllVisible(false)}
              className="px-3 py-1.5 text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg"
            >
              Clear Tab Selection
            </button>
            <button
              type="button"
              disabled={selectedCount === 0 || savingBulk}
              onClick={handleSaveSelected}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold disabled:opacity-40 transition"
            >
              <Save className="w-4 h-4" />
              {savingBulk
                ? "Saving to TiDB..."
                : `Save Selected Items (${selectedCount})`}
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-5">
          {PRESET_GROUPS.map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => setActiveGroup(grp)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                activeGroup === grp
                  ? "bg-orange-500 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {grp}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visiblePresets.map((item) => (
            <div
              key={`${item.food_category}-${item.name}`}
              className={`border rounded-2xl p-4 transition ${
                item.already_saved
                  ? "bg-green-50/40 border-green-200"
                  : item.selected
                  ? "bg-orange-50/50 border-orange-400 shadow-xs"
                  : "bg-gray-50/60 border-gray-200"
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={item.already_saved}
                    checked={item.selected}
                    onChange={(e) =>
                      updatePresetField(item.name, { selected: e.target.checked })
                    }
                    className="w-4 h-4 text-red-600 rounded"
                  />
                  <span className="text-xs font-bold uppercase tracking-wide text-gray-500">
                    {item.food_category}
                  </span>
                </label>

                {item.already_saved ? (
                  <span className="text-[11px] font-semibold bg-green-100 text-green-800 px-2.5 py-0.5 rounded-full">
                    Already in TiDB
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      updatePresetField(item.name, { is_veg: !item.is_veg })
                    }
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                      item.is_veg
                        ? "bg-green-100 text-green-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {item.is_veg ? "Veg" : "Non-Veg"}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 mb-2.5">
                <input
                  type="text"
                  disabled={item.already_saved}
                  value={item.name}
                  onChange={(e) =>
                    updatePresetField(item.name, { name: e.target.value })
                  }
                  className="col-span-2 bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm font-semibold disabled:bg-gray-100"
                  placeholder="Item name"
                />
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  disabled={item.already_saved}
                  value={item.price}
                  onChange={(e) =>
                    updatePresetField(item.name, { price: e.target.value })
                  }
                  className="bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm font-semibold disabled:bg-gray-100"
                  placeholder="₹"
                />
              </div>

              {!item.already_saved && (
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer hover:text-red-600">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{item.imageFile ? item.imageFile.name : "Upload image (optional)"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        updatePresetField(item.name, {
                          imageFile: file,
                          imagePreview: file ? URL.createObjectURL(file) : null,
                          selected: true,
                        });
                      }}
                    />
                  </label>
                  {(item.imagePreview || item.default_img_url) && (
                    <img
                      src={item.imagePreview || item.default_img_url}
                      alt={item.name}
                      className="w-10 h-10 rounded-lg object-cover border border-gray-200"
                    />
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 2: Add Custom Food Item */}
      <form
        onSubmit={handleCreateCustom}
        className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4"
      >
        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
          <PlusCircle className="w-5 h-5 text-green-600" />
          Add Custom Food Item
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Food Item Name"
            value={customForm.name}
            onChange={(e) => setCustomForm((p) => ({ ...p, name: e.target.value }))}
            className="border border-gray-200 rounded-xl px-3 py-2 text-sm"
          />
          <input
            type="number"
            required
            min="1"
            step="0.01"
            placeholder="Price (₹)"
            value={customForm.price}
            onChange={(e) => setCustomForm((p) => ({ ...p, price: e.target.value }))}
            className="border border-gray-200 rounded-xl px-3 py-2 text-sm"
          />
          <select
            value={customForm.food_category}
            onChange={(e) =>
              setCustomForm((p) => ({ ...p, food_category: e.target.value }))
            }
            className="border border-gray-200 rounded-xl px-3 py-2 text-sm"
          >
            <option value="South Indian">South Indian</option>
            <option value="North Indian">North Indian</option>
            <option value="Fast Food">Fast Food</option>
            <option value="Beverages">Beverages</option>
            <option value="Main Course">Main Course</option>
            <option value="Starters">Starters</option>
          </select>
          <label className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={customForm.is_veg}
              onChange={(e) =>
                setCustomForm((p) => ({ ...p, is_veg: e.target.checked }))
              }
              className="w-4 h-4 text-green-600"
            />
            <span>Vegetarian</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Ingredients (comma-separated)"
            value={customForm.ingredients}
            onChange={(e) =>
              setCustomForm((p) => ({ ...p, ingredients: e.target.value }))
            }
            className="border border-gray-200 rounded-xl px-3 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Short description"
            value={customForm.description}
            onChange={(e) =>
              setCustomForm((p) => ({ ...p, description: e.target.value }))
            }
            className="border border-gray-200 rounded-xl px-3 py-2 text-sm"
          />
          <div className="flex items-center gap-2">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                setCustomForm((p) => ({ ...p, img: f }));
                setCustomPreview(f ? URL.createObjectURL(f) : null);
              }}
              className="text-xs text-gray-600 w-full"
            />
            {customPreview && (
              <img
                src={customPreview}
                alt="Preview"
                className="w-10 h-10 rounded-lg object-cover shrink-0"
              />
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={savingCustom}
          className="px-5 py-2.5 bg-green-600 hover:bg-green-700 text-white text-sm font-bold rounded-xl disabled:opacity-50"
        >
          {savingCustom ? "Adding..." : "Add Food Item to TiDB"}
        </button>
      </form>

      {/* SECTION 3: Saved Food Items in TiDB (Read Back Live) */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">
            Saved Food Items in TiDB ({savedItems.length})
          </h3>
          <button
            type="button"
            onClick={loadFromTiDB}
            className="text-xs font-semibold text-indigo-600 hover:underline"
          >
            Refresh from TiDB
          </button>
        </div>

        {savedItems.length === 0 ? (
          <p className="text-sm text-gray-500 py-6 text-center">
            No food items saved in TiDB yet. Select preset items above or add a custom item.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase text-gray-500">
                  <th className="py-3 pr-3">Image</th>
                  <th className="py-3 px-3">Name</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Diet</th>
                  <th className="py-3 px-3">Price (₹)</th>
                  <th className="py-3 px-3">Available</th>
                  <th className="py-3 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {savedItems.map((item) => {
                  const isEditing = editingId === item.id;
                  return (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="py-3 pr-3">
                        <img
                          src={resolveMediaUrl(item.img)}
                          alt={item.name}
                          className="w-12 h-12 rounded-xl object-cover border border-gray-200"
                        />
                        {isEditing && (
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) =>
                              setEditForm((p) => ({
                                ...p,
                                imgFile: e.target.files?.[0] || null,
                              }))
                            }
                            className="mt-1 text-[11px] w-32"
                          />
                        )}
                      </td>
                      <td className="py-3 px-3 font-semibold text-gray-900">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editForm.name}
                            onChange={(e) =>
                              setEditForm((p) => ({ ...p, name: e.target.value }))
                            }
                            className="border border-gray-300 rounded-lg px-2 py-1 text-sm w-40"
                          />
                        ) : (
                          item.name
                        )}
                      </td>
                      <td className="py-3 px-3 text-gray-600">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editForm.food_category}
                            onChange={(e) =>
                              setEditForm((p) => ({
                                ...p,
                                food_category: e.target.value,
                              }))
                            }
                            className="border border-gray-300 rounded-lg px-2 py-1 text-sm w-32"
                          />
                        ) : (
                          item.food_category
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {isEditing ? (
                          <label className="inline-flex items-center gap-1 text-xs">
                            <input
                              type="checkbox"
                              checked={editForm.is_veg}
                              onChange={(e) =>
                                setEditForm((p) => ({ ...p, is_veg: e.target.checked }))
                              }
                            />
                            Veg
                          </label>
                        ) : (
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              item.is_veg
                                ? "bg-green-100 text-green-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {item.is_veg ? "Veg" : "Non-Veg"}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-bold text-red-600">
                        {isEditing ? (
                          <input
                            type="number"
                            min="1"
                            step="0.01"
                            value={editForm.price}
                            onChange={(e) =>
                              setEditForm((p) => ({ ...p, price: e.target.value }))
                            }
                            className="border border-gray-300 rounded-lg px-2 py-1 text-sm w-24"
                          />
                        ) : (
                          `₹${item.price}`
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {isEditing ? (
                          <input
                            type="checkbox"
                            checked={editForm.is_available}
                            onChange={(e) =>
                              setEditForm((p) => ({
                                ...p,
                                is_available: e.target.checked,
                              }))
                            }
                          />
                        ) : item.is_available !== false ? (
                          <span className="text-xs font-semibold text-green-700">Yes</span>
                        ) : (
                          <span className="text-xs font-semibold text-gray-400">Hidden</span>
                        )}
                      </td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={() => handleSaveEdit(item.id)}
                              className="px-2.5 py-1 bg-green-600 text-white rounded-lg text-xs font-semibold hover:bg-green-700"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="p-1 text-gray-500 hover:text-gray-800"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              title="Edit item"
                              className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(item)}
                              title="Delete item"
                              className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminFoodManager;
