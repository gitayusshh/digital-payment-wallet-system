const Wallet = require("../models/Wallet");
const Transaction = require("../models/Transaction");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const { initiateRecharge } = require("../services/ledgerService");
const AppError = require("../utils/errors");
exports.getWallet = asyncHandler(async (req, res) => {
  const wallet = await Wallet.findOne({ user: req.user._id });
  if (!wallet) throw new AppError("Wallet not found.", 404);
  res.json({ wallet: {
    walletId: wallet._id,
    balancePaise: wallet.balancePaise,
    availablePaise: wallet.balancePaise - wallet.heldPaise,
    heldPaise: wallet.heldPaise,
    currency: wallet.currency,
    createdAt: wallet.createdAt
  } });
});
exports.addMoney = asyncHandler(async (req, res) => {
  const txn = await initiateRecharge({ userId: req.user._id, amount: req.body.amount, idempotencyKey: req.get("Idempotency-Key") });
  res.status(202).json({ transaction: txn, nextStep: `/api/payments/simulate/${txn.transactionId}` });
});
exports.walletTransactions = asyncHandler(async (req, res) => {
  const page = Math.max(1, Math.floor(Number(req.query.page) || 1)), limit = Math.min(100, Math.max(1, Math.floor(Number(req.query.limit) || 10)));
  const query = { $or: [{ sender: req.user._id }, { receiver: req.user._id }] };
  const [items, total] = await Promise.all([
    Transaction.find(query).populate("sender", "name email").populate("receiver", "name email").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Transaction.countDocuments(query)
  ]);
  res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
});
exports.searchUsers = asyncHandler(async (req, res) => {
  const q = String(req.query.q || "").trim().slice(0, 254);
  if (q.length < 3) return res.json({ users: [] });
  const users = await User.find({
    status: "active",
    role: "customer",
    _id: { $ne: req.user._id },
    $or: [{ email: q.toLowerCase() }, { mobile: q }]
  }).select("name email mobile").limit(1);
  res.json({ users });
});
