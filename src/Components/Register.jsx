import React, { useState } from "react";
import Backcomp from "./Backcomp";
import { useNavigate } from "react-router-dom";
import api, { clearAuthStorage } from "../Api/Api";
import registerBg from "../images/register_img.png"; // ✅ use your own image

const Register = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    contact: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // handle input change
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const extractErrorMessage = (error) => {
    if (!error?.response) {
      return "Unable to reach the server. Please check your internet connection or try again shortly.";
    }
    const errData = error.response.data;
    if (typeof errData === "string" && errData.trim()) {
      return errData;
    }
    if (errData && typeof errData === "object") {
      const priorityFields = [
        "email",
        "full_name",
        "contact",
        "password",
        "non_field_errors",
        "detail",
        "error",
        "message",
      ];
      for (const field of priorityFields) {
        const val = errData[field];
        if (Array.isArray(val) && val.length > 0) {
          return `${field === "non_field_errors" || field === "detail" || field === "error" || field === "message" ? "" : `${field}: `}${val[0]}`;
        }
        if (typeof val === "string" && val.trim()) {
          return val;
        }
      }
      const firstKey = Object.keys(errData)[0];
      if (firstKey) {
        const firstVal = errData[firstKey];
        if (Array.isArray(firstVal) && firstVal.length > 0) {
          return `${firstKey}: ${firstVal[0]}`;
        }
        if (typeof firstVal === "string") {
          return `${firstKey}: ${firstVal}`;
        }
      }
    }
    return "Registration failed. Please verify your details and try again.";
  };

  // handle submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setMessage("");
    clearAuthStorage();

    try {
      const payload = {
        full_name: formData.full_name.trim(),
        email: formData.email.trim().toLowerCase(),
        contact: formData.contact.trim(),
        password: formData.password,
      };
      const res = await api.post("/register/", payload);
      if (res.data?.token) {
        localStorage.setItem("token", res.data.token);
      }
      setMessage("🎉 Registration successful! Redirecting to login...");
      setTimeout(() => navigate("/login"), 1500);
    } catch (error) {
      console.error("Registration error:", error.response?.data || error.message);
      setMessage(`❌ ${extractErrorMessage(error)}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
    <div className="absolute top-4 left-4 z-50">
      <Backcomp />
    </div>
    <div
      className="min-h-screen w-full flex items-center justify-center bg-cover bg-center"
      style={{
        backgroundImage: `url(${registerBg})`,
      }}  
    >
      <div className="bg-white/80 backdrop-blur-md shadow-2xl rounded-3xl p-10 w-96 max-w-full">
        <h2 className="text-3xl font-extrabold text-center mb-6 text-gray-800">
          Create Account ✨
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              name="full_name"
              value={formData.full_name}
              onChange={handleChange}
              placeholder="Enter your full name"
              className="w-full border border-gray-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
              className="w-full border border-gray-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Contact Number
            </label>
            <input
              type="tel"
              name="contact"
              value={formData.contact}
              onChange={handleChange}
              placeholder="Enter your contact number"
              className="w-full border border-gray-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Create a password"
              className="w-full border border-gray-300 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-green-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 disabled:bg-green-400 disabled:cursor-not-allowed transition duration-300"
          >
            {isSubmitting ? "Creating Account..." : "Register"}
          </button>
        </form>

        {message && (
          <p
            className={`text-center mt-4 font-semibold ${
              message.includes("successful") ? "text-green-700" : "text-red-700"
            }`}
          >
            {message}
          </p>
        )}

        <p className="text-sm mt-5 text-center text-gray-700">
          Already have an account?{" "}
          <span
            onClick={() => navigate("/login")}
            className="text-green-700 font-semibold cursor-pointer hover:underline"
          >
            Login here
          </span>
        </p>
      </div>
    </div>
    </>
  );
};

export default Register;
