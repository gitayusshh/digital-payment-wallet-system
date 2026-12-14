const User = require("../models/User");
const Wallet = require("../models/Wallet");
const Transaction = require("../models/Transaction");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/errors");
exports.dashboard = asyncHandler(async (req, res) => {
  const [users, wallets, transactions, successful, failed, volume] = await Promise.all([
    User.countDocuments({ role: "customer" }),
    Wallet.aggregate([{ $group: { _id: null, total: { $sum: "$balancePaise" } } }]),
    Transaction.countDocuments(),
    Transaction.countDocuments({ status: "success" }),
    Transaction.countDocuments({ status: "failed" }),
    Transaction.aggregate([{ $match: { status: "success" } }, { $group: { _id: null, total: { $sum: "$amountPaise" } } }])
  ]);
  res.json({ totalUsers: users, totalWalletBalancePaise: wallets[0]?.total || 0, totalTransactions: transactions, successfulTransactions: successful, failedTransactions: failed, totalTransactionVolumePaise: volume[0]?.total || 0 });
});
exports.users = asyncHandler(async (req, res) => {
  const page = Math.max(1, Math.floor(Number(req.query.page) || 1)), limit = Math.min(100, Math.max(1, Math.floor(Number(req.query.limit) || 20)));
  const q = String(req.query.q || "").trim().slice(0, 80);
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const filter = { role: "customer" };
  if (q) filter.$or = [{ name: new RegExp(escaped, "i") }, { email: new RegExp(escaped, "i") }, { mobile: q }];
  const [items, total] = await Promise.all([User.find(filter).select("-password").sort({ createdAt: -1 }).skip((page-1)*limit).limit(limit), User.countDocuments(filter)]);
  res.json({ items, page, limit, total, pages: Math.ceil(total/limit) });
});
exports.userWallet = asyncHandler(async (req, res) => {
  const wallet = await Wallet.findOne({ user: req.params.id }).populate("user", "name email mobile");
  if (!wallet) throw new AppError("Wallet not found.", 404);
  res.json({ wallet });
});
exports.userStatus = asyncHandler(async (req, res) => {
  if (!["active", "blocked"].includes(req.body.status)) throw new AppError("Invalid status.", 400);
  const user = await User.findOneAndUpdate({ _id: req.params.id, role: "customer" }, { status: req.body.status }, { new: true }).select("-password");
  if (!user) throw new AppError("User not found.", 404);
  res.json({ user });
});
exports.transactions = asyncHandler(async (req, res) => {
  const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
  const limit = Math.min(100, Math.max(1, Math.floor(Number(req.query.limit) || 20)));
  const filter = {};
  const allowedStatuses = ["pending", "processing", "success", "failed", "refunded"];
  const allowedTypes = ["wallet_recharge", "money_transfer", "money_received", "refund", "failed"];
  if (req.query.status) {
    if (!allowedStatuses.includes(req.query.status)) throw new AppError("Invalid transaction status filter.", 400);
    filter.status = req.query.status;
  }
  if (req.query.type) {
    if (!allowedTypes.includes(req.query.type)) throw new AppError("Invalid transaction type filter.", 400);
    filter.type = req.query.type;
  }
  const q = String(req.query.q || "").trim().slice(0, 80);
  if (q) filter.transactionId = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const [items, total] = await Promise.all([
    Transaction.find(filter).populate("sender", "name email").populate("receiver", "name email")
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Transaction.countDocuments(filter)
  ]);
  res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
});
