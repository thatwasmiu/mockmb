const express = require("express");
const { v4: uuidv4 } = require("uuid");
const axios = require("axios");
const crypto = require("crypto");
const app = express();
app.use(express.json());

const PORT = 3000;

// change this to your backend
const CALLBACK_URL = "http://localhost:8080/api/mb/purchase-callback";

const transactions = new Map();

function randomFinalStatus() {
  const statuses = ["PAID", "FAILED"];
  return statuses[Math.floor(Math.random() * statuses.length)];
}

const checksumKey = "VGh1IHBow60gdOG7sSDEkeG7mW5nIFZFVEM=";

function buildLocalChecksum(message) {
  return crypto
    .createHmac("sha256", checksumKey)
    .update(message)
    .digest("base64");
}

function buildCallbackData(transaction) {
  const callback = {
    id: transaction.id,

    merchant: {
      code: transaction.merchant.code,
      name: transaction.merchant.name
    },

    cif: transaction.cif,

    amount: transaction.amount,

    description: transaction.description,

    type: {
      code: transaction.type.code,
      name: transaction.type.name,
      allowCard: transaction.type.allowCard
    },

    successMessage: transaction.successMessage,

    metadata: transaction.metadata,

    createdTime: transaction.createdTime,
    paidTime: new Date().toISOString(),

    status: transaction.status || randomFinalStatus(),

    fundingSource: transaction.fundingSource || "ACCOUNT", // or "CARD"
    cardType: transaction.cardType || "VISA_CREDIT"
  };

  // checksum string
  const rawChecksum =
    callback.merchant.code +
    callback.id +
    callback.type.code +
    callback.cif +
    callback.amount +
    callback.status;

  // if MB requires SHA256 (usually yes)
  callback.checksum = buildLocalChecksum(rawChecksum);

  return callback;
}

/**
 * simulate callback
 */
async function sendCallback(transaction) {

  const payload = buildCallbackData(transaction);

  try {
    console.log("Sending callback:", payload);

    await axios.post(CALLBACK_URL, payload, {
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer eyJhbGciOiJSUzI1NiIsInR5cCIgOiAiSldUIiwia2lkIiA6ICJvbWVybUVGUDlnVExpZXYyWjRySjRDWjZ1Wk1xc1VXbXFMTTlZdTYwbzJRIn0.eyJleHAiOjE3NzMxMzQwMjYsImlhdCI6MTc3MzEzMjIyNiwianRpIjoib25ydHJvOjRlNTlkZmUxLTBjMzYtNGEzZi05MGE2LWZiN2Q0MDI1NDc4YyIsImlzcyI6Imh0dHBzOi8vdWF0LWF1dGgtc3NvLnZldGMuY29tLnZuL3JlYWxtcy9yc2EiLCJhdWQiOiJhY2NvdW50Iiwic3ViIjoiZjo3MTE5MWFlNS01ODRhLTQwN2UtOTIxZi01MDc5MzBjNzZmNjM6cnNhX3Rlc3QxIiwidHlwIjoiQmVhcmVyIiwiYXpwIjoiVkVUQy5SU0EiLCJzaWQiOiJkNDBiZTQxZC05ZDA2LTRjZWItOWEzNS05OWM2MjExNDg3ZTgiLCJhY3IiOiIxIiwiYWxsb3dlZC1vcmlnaW5zIjpbIioiXSwicmVhbG1fYWNjZXNzIjp7InJvbGVzIjpbIm9mZmxpbmVfYWNjZXNzIiwidW1hX2F1dGhvcml6YXRpb24iXX0sInJlc291cmNlX2FjY2VzcyI6eyJhY2NvdW50Ijp7InJvbGVzIjpbIm1hbmFnZS1hY2NvdW50IiwibWFuYWdlLWFjY291bnQtbGlua3MiLCJ2aWV3LXByb2ZpbGUiXX19LCJzY29wZSI6ImVtYWlsIHByb2ZpbGUiLCJ0cmFuc2FjdGlvbl9pZCI6IjVmYzgzNTk3LTc1NzItNDg4Zi1iMWNiLTI0YmRmOThiNGRiOC15M2hyeG5sZnh2IiwiZW1haWxfdmVyaWZpZWQiOnRydWUsIm5hbWUiOiJFSU0gVXNlciIsInByZWZlcnJlZF91c2VybmFtZSI6InJzYV90ZXN0MSIsImVpbV9yb2xlcyI6IlJTQV9QQVJUTkVSLFJTQV9QUk9WSURFUl9BRE1JTixSU0FfRFJJVkVSLFJTQV9BRE1JTixSU0FfUFJPVklERVIifQ.kvf52tLGWU4DiU_XPk2HJlV3BUxK7s73P6tvS1eTGDlzp3FCv3ZKo3MW-Y6BHbljNaI2wIJryACuSNFgSwCryk1MhhWsHksmr5yD0rL_VdPNOx8ibxQq-SpJkwKEhPwHOcab9Wxg6WOjK6CfeIFfrmj6tZuwEbVXke32xBwknwgtbBSuvI-CFpA8up5d0g5_MLRlAhexTuZuMD6Sm7kf2JrPvFdCxLXMOiKYulFKmGu6pIZzswNL_Mrkz-lz5pqrRyPa5LDIRldVxJyI2Bu7QrXuC_YaZvthiqboUNwv8jXifo3qHA3PS2fKc0P7HvYJnm6PyQLu5QhrM7pzkFszaw"
      },
    });

    console.log("Callback sent successfully");
  } catch (err) {
    console.error("Callback failed:", err.message);
  }
}

/**
 * POST create transaction
 */
app.post("/api/merchant/v1/transaction", (req, res) => {
  console.log("Request body:", req.body);
  const body = req.body;

  const data = {
    id: uuidv4().replace(/-/g, "").substring(0, 30),
    // id: "AJX014TUYI1121",
    merchant: {
      code: VALID_MERCHANT_CODE,
      name: "VETC Merchant"
    },
  
    cif: body.cif || null,
  
    amount: body.amount || null,
  
    description: "Thanh toan don hang",
  
    type: {
      code: "BHUT",
      name: "Thanh toán",
      allowCard: body.allowCard || false
    },
  
    successMessage: body.successMessage || "Thanh toán thành công",
  
    metadata: body.metadata || null,
  
    createdTime: new Date().toISOString(),
    paidTime: null,
  
    status: "PAID",
  
    fundingSource: null,
    cardType: null
  };

  transactions.set(data.id, data);

  // send callback after delay
  const delay = Math.floor(Math.random() * 3000) + 2000;
  setTimeout(() => sendCallback(data), delay);

  res.json(data);
});

/**
 * GET transaction info
 */
app.get("/api/merchant/v3/transaction/:transactionId", (req, res) => {
  const data = transactions.get(req.params.transactionId);

  res.json({
    code: "00",
    message: "Success",
    data,
  });
});


function randomVehicleTypes() {
  const types = ["CAR", "TRUCK"];
  return types[Math.floor(Math.random() * types.length)];
}

app.get("/vehicle-info", (req, res) => {
  const { plate, color } = req.query;

  if (!plate || !color) {
    return res.status(400).json({
      message: "plate and color are required"
    });
  }

  const mock = {
    registerVehicleType: randomVehicleTypes(),   // @NotBlank
    seatNumber: 5,
    weight: 1500,
    plate: plate
  };

  res.json(mock);
});

app.get("/customer-info", (req, res) => {
  const { phone } = req.query;

  if (!phone) {
    return res.status(400).json({
      message: "phone is required"
    });
  }

  const mock = {
    encryptTasId: uuidv4().replace(/-/g, "").substring(0, 30), // Long
    name: "Nguyen Van A",
    address: "Ha Noi, Viet Nam"
  };

  res.json(mock);
});

const VALID_MERCHANT_CODE = "PHZVETC";
const VALID_MERCHANT_SECRET = "YTVhYTk4MzgtMWRmYS00YTdlLTg0MWMtMmQ2NmNmNzEzNGZj";

app.post("/api/merchant/v1/session/verify", (req, res) => {
    const merchantCode = req.header("MERCHANT_CODE");
    const merchantSecret = req.header("MERCHANT_SECRET");

    // check headers
    if (!merchantCode || !merchantSecret) {
        return res.status(400).json({
            code: "INVALID_HEADER",
            message: "Missing MERCHANT_CODE or MERCHANT_SECRET"
        });
    }

    if (
        merchantCode !== VALID_MERCHANT_CODE ||
        merchantSecret !== VALID_MERCHANT_SECRET
    ) {
        return res.status(401).json({
            code: "UNAUTHORIZED",
            message: "Invalid merchant credentials"
        });
    }

    const {
        token
    } = req.body;

    // required fields
    if (!token) {
        return res.status(400).json({
            code: "INVALID_BODY",
            message: "Missing required fields"
        });
    }

    // mock success response
    const cif = uuidv4();
    const sessionId = uuidv4();

    return res.json({
        code: "00",
        message: "Verify session success",
        data: {
            cif,
            sessionId,
            fullname: "Nguyen Van A",
            dob: "1995-05-20",
            idCardNo: "012345678901",
            mobile: "0901234567",
            email: "nguyenvana@example.com",
            verified: true
        }
    });
});

app.listen(PORT, () => {
  console.log("Mock MB server running on port", PORT);
});
