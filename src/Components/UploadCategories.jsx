import React from "react";
import Navbar from "./Navbar";
import Backcomp from "./Backcomp";
import AdminFoodManager from "./AdminFoodManager";

const UploadCategories = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="w-full">
        <Navbar />
      </div>
      <div className="absolute top-20 left-4 z-40">
        <Backcomp />
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pt-12">
        <AdminFoodManager />
      </div>
    </div>
  );
};

export default UploadCategories;
