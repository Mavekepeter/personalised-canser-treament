import express from "express";
import axios from "axios";
import bodyParser from "body-parser";
import cors from "cors";

const app = express();
app.use(cors()); // allow frontend requests
app.use(bodyParser.json());

const PORT = 5000;

// M-Pesa credentials
const consumer_key = "HFdFSwLnhIVPXP7g99Zs4ZZ5QGsokdN4nJ5Ae9S0Cy8GA5yr";
const consumer_secret = "MccVdEswHGAynXjyizNGpr7ruCcWKxXpUbK3aZjCze5hsscVvpWPFRzR37f5pkyR";
const shortCode = "174379";
const passkey = "bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919";
const callbackURL = "https://yourdomain.com/mpesa/callback"; // change to your endpoint

// Generate access token
async function getAccessToken() {
  const auth = Buffer.from(`${consumer_key}:${consumer_secret}`).toString("base64");
  const res = await axios.get(
    "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
    { headers: { Authorization: `Basic ${auth}` } }
  );
  return res.data.access_token;
}

// Initialize STK Push
app.post("/api/donate", async (req, res) => {
  const { phoneNumber, amount } = req.body;

  try {
    const accessToken = await getAccessToken();
    const timestamp = new Date().toISOString().replace(/[^0-9]/g, "").slice(0, 14);
    const password = Buffer.from(shortCode + passkey + timestamp).toString("base64");

    const stkPushData = {
      BusinessShortCode: shortCode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: phoneNumber,
      PartyB: shortCode,
      PhoneNumber: phoneNumber,
      CallBackURL: callbackURL,
      AccountReference: "Donation",
      TransactionDesc: "User donation",
    };

    const response = await axios.post(
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      stkPushData,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    res.json(response.data);
  } catch (error) {
    console.error(error.response?.data || error.message);
    res.status(500).json({ error: "Failed to initiate STK Push" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
