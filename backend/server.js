
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const connectDB = require("./config/db");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();


app.set("trust proxy", 1);

app.use(helmet());


const allowedOrigins = [
  "http://localhost:5173",
  "https://digital-payment-wallet-system.vercel.app",
  "https://digital-payment-wallet-system-mpdr7ffsa-gitayusshhs-projects.vercel.app",
  ...(process.env.CLIENT_URL || "")
    .split(",")
    .map(url => url.trim())
    .filter(Boolean)
];


app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "Idempotency-Key"
  ]
}));

app.use(express.json({ limit: "20kb" }));
app.use(morgan("dev"));


app.use(
  "/api/auth",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false
  })
);


app.use(
  "/api/transfers",
  rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false
  })
);


app.use(
  "/api/payments/simulate",
  rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false
  })
);


app.use(
  "/api/payments/webhook",
  rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false
  })
);


app.use(
  "/api/payments/retry",
  rateLimit({
    windowMs: 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false
  })
);


app.use(
  "/api/wallet/add-money",
  rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false
  })
);


app.use(
  "/api/refunds",
  rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false
  })
);


app.get("/", (req, res) => {
  res.json({
    status: "ok",
    message: "Digital Wallet Backend is running",
    health: "/api/health"
  });
});


app.get("/api/health", (req, res) => {
  const mongoose = require("mongoose");
  const connected = mongoose.connection.readyState === 1;

  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "error",
    service: "digital-wallet-api",
    database: connected ? "connected" : "disconnected"
  });
});

// API routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/wallet", require("./routes/walletRoutes"));
app.use("/api/transfers", require("./routes/transferRoutes"));
app.use("/api/transactions", require("./routes/transactionRoutes"));
app.use("/api/refunds", require("./routes/refundRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/admin/analytics", require("./routes/analyticsRoutes"));
app.use("/api/payments", require("./routes/paymentRoutes"));


app.use(notFound);
app.use(errorHandler);


const PORT = process.env.PORT || 5001;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`API running on ${PORT}`);
    });
  })
  .catch(err => {
    console.error("Database connection failed", err);
    process.exit(1);
  });
