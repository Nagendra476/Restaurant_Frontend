import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api, { clearAuthStorage } from "../Api/Api";

const Logout = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const performLogout = async () => {
      try {
        if (localStorage.getItem("token")) {
          await api.post("/logout/");
        }
      } catch (err) {
        console.error("Logout request error:", err);
      } finally {
        clearAuthStorage();
        alert("Logged out successfully!");
        navigate("/login");
      }
    };
    performLogout();
  }, [navigate]);

  return null;
};

export default Logout;
