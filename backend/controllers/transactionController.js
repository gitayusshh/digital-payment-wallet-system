const Transaction = require("../models/Transaction");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/errors");
exports.list = asyncHandler(async (req, res) => {
  const page = Math.max(1, Math.floor(Number(req.query.page) || 1));
  const limit = Math.min(100, Math.max(1, Math.floor(Number(req.query.limit) || 10)));
  const allowedStatuses = ["pending", "processing", "success", "failed", "refunded"];
  const allowedTypes = ["wallet_recharge", "money_transfer", "money_received", "refund", "failed"];
  let query;

  if (req.query.type === "money_received") {
    query = { receiver: req.user._id, type: "money_transfer" };
  } else if (req.query.type === "money_transfer") {
    query = { sender: req.user._id, type: "money_transfer" };
  } else {
    query = { $or: [{ sender: req.user._id }, { receiver: req.user._id }] };
    if (req.query.type) {
      if (!allowedTypes.includes(req.query.type)) throw new AppError("Invalid transaction type filter.", 400);
      query.type = req.query.type;
    }
  }

  if (req.query.status) {
    if (!allowedStatuses.includes(req.query.status)) throw new AppError("Invalid transaction status filter.", 400);
    query.status = req.query.status;
  }
  if (req.query.from || req.query.to) {
    query.createdAt = {};
    if (req.query.from) {
      const from = new Date(req.query.from);
      if (Number.isNaN(from.getTime())) throw new AppError("Invalid start date.", 400);
      query.createdAt.$gte = from;
    }
    if (req.query.to) {
      const to = new Date(req.query.to);
      if (Number.isNaN(to.getTime())) throw new AppError("Invalid end date.", 400);
      to.setHours(23, 59, 59, 999);
      query.createdAt.$lte = to;
    }
    if (query.createdAt.$gte && query.createdAt.$lte && query.createdAt.$gte > query.createdAt.$lte) {
      throw new AppError("Start date must be before end date.", 400);
    }
  }
  if (req.query.q) query.transactionId = new RegExp(String(req.query.q).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

  const [items, total] = await Promise.all([
    Transaction.find(query).populate("sender", "name email").populate("receiver", "name email")
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Transaction.countDocuments(query)
  ]);
  res.json({ items, page, limit, total, pages: Math.ceil(total / limit) });
});
exports.details = asyncHandler(async (req, res) => {
  const item = await Transaction.findOne({ _id: req.params.id, $or: [{ sender: req.user._id }, { receiver: req.user._id }] }).populate("sender", "name email").populate("receiver", "name email");
  if (!item) throw new AppError("Transaction not found.", 404);
  res.json({ transaction: item });
});
