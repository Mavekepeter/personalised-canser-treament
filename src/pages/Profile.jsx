import React, { useEffect, useState } from "react";
import { useStateContext } from "../context";
import { usePrivy } from "@privy-io/react-auth";
import axios from "axios";

const Profile = () => {
  const { currentUser, fetchUserByEmail } = useStateContext();
  const { user } = usePrivy();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [phoneNumber, setPhoneNumber] = useState(""); 
  const [amount, setAmount] = useState(""); 

  useEffect(() => {
    if (!currentUser) {
      fetchUserByEmail(user?.email?.address);
    }
  }, [currentUser, fetchUserByEmail, user]);

  if (!currentUser) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-lg text-gray-500">Loading...</div>
      </div>
    );
  }

  const handleDonate = async () => {
    if (!phoneNumber || !amount) {
      setMessage("Please enter both phone number and amount.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const res = await axios.post("http://localhost:5000/api/donate", {
        phoneNumber,
        amount: parseFloat(amount),
      });

      console.log("STK Push Response:", res.data);
      setMessage("STK Push sent! Check your phone to complete payment.");
    } catch (error) {
      console.error(error.response?.data || error.message);
      setMessage("Failed to send STK Push. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto mt-16 max-w-lg rounded-lg bg-[#1c1c24] p-6 shadow-lg">
      <div className="flex flex-col items-center">
        <p className="mb-4 flex h-20 w-20 flex-row items-center justify-center rounded-full bg-[#0092F3]">
          <span className="text-6xl">😊</span>
        </p>
        <h1 className="mb-2 text-3xl font-semibold text-white">User Profile</h1>
        <div className="mt-4 w-full">
          <p className="mb-1 text-sm text-gray-400">Email:</p>
          <p className="mb-4 text-lg font-semibold text-white">{currentUser.createdBy}</p>

          <p className="mb-1 text-sm text-gray-400">Username:</p>
          <p className="mb-4 text-lg font-semibold text-white">{currentUser.username}</p>

          <p className="mb-1 text-sm text-gray-400">Age:</p>
          <p className="mb-4 text-lg font-semibold text-white">{currentUser.age}</p>

          <p className="mb-1 text-sm text-gray-400">Location:</p>
          <p className="mb-4 text-lg font-semibold text-white">{currentUser.location}</p>

          <input
            type="text"
            placeholder="Enter phone number (e.g., 2547xxxxxxx)"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            className="mb-4 w-full rounded-lg p-2 text-black"
          />

          {/* Amount Input */}
          <input
            type="number"
            placeholder="Enter donation amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mb-4 w-full rounded-lg p-2 text-black"
          />

          <button
            onClick={handleDonate}
            disabled={loading}
            className="mt-2 w-full rounded-lg bg-[#0092F3] px-4 py-2 text-lg font-semibold text-white hover:bg-[#0077C2] transition-colors"
          >
            {loading ? "Processing..." : "Donate"}
          </button>

          {message && <p className="mt-2 text-center text-sm text-green-400">{message}</p>}
        </div>
      </div>
    </div>
  );
};

export default Profile;
