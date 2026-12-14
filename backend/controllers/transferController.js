const User = require("../models/User");
const Transaction = require("../models/Transaction");
const { transfer } = require("../services/ledgerService");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/errors");
exports.createTransfer = asyncHandler(async (req, res) => {
  const { recipient, amount, description = "" } = req.body;
  const lookup = String(recipient).trim();
  const receiver = await User.findOne({ status: "active", role: "customer", $or: [{ email: lookup.toLowerCase() }, { mobile: lookup }] });
  if (!receiver) throw new AppError("Recipient not found.", 404);
  const transaction = await transfer({ senderId: req.user._id, receiverId: receiver._id, amount, description: String(description || "").trim(), idempotencyKey: req.get("Idempotency-Key") });
  res.status(201).json({ transaction });
});
exports.listTransfers = asyncHandler(async (req, res) => {
  const items = await Transaction.find({ type: "money_transfer", $or: [{ sender: req.user._id }, { receiver: req.user._id }] }).sort({ createdAt: -1 }).limit(100);
  res.json({ items });
});
exports.transferDetails = asyncHandler(async (req, res) => {
  const item = await Transaction.findOne({ _id: req.params.id, $or: [{ sender: req.user._id }, { receiver: req.user._id }] }).populate("sender", "name email").populate("receiver", "name email");
  if (!item) throw new AppError("Transaction not found.", 404);
  res.json({ transaction: item });
});
