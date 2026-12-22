import React, { useEffect, useState } from "react";
import api from "../Api/Api";
import Orders from "./Orders";

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = () => {
    setLoading(true);
    setError("");
    api
      .get("/Order/")
      .then((res) => {
        setOrders(res.data);
      })
      .catch((err) => {
        console.error(err);
        setError("Could not load your orders. Please make sure you are logged in.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  return (
    <Orders
      orders={orders}
      loading={loading}
      error={error}
      onRefresh={fetchOrders}
    />
  );
}
