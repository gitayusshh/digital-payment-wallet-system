const mongoose = require("mongoose");
const Refund = require("../models/Refund");
const Transaction = require("../models/Transaction");
const Wallet = require("../models/Wallet");
const { makeId } = require("../services/ledgerService");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/errors");

exports.requestRefund = asyncHandler(async (req, res) => {
  const reason = String(req.body.reason || "").trim();
  if (!mongoose.isValidObjectId(req.body.transactionId) || !reason || reason.length > 500) {
    throw new AppError("A valid transaction ID and refund reason (max 500 characters) are required.", 400);
  }
  const txn = await Transaction.findOne({
    _id: req.body.transactionId,
    sender: req.user._id,
    type: "money_transfer",
    status: "success"
  });
  if (!txn) throw new AppError("Only successful outgoing transfers are eligible for refund.", 400);
  try {
    const refund = await Refund.create({ transaction: txn._id, requester: req.user._id, reason });
    return res.status(201).json({ refund });
  } catch (error) {
    if (error.code === 11000) throw new AppError("A refund request already exists for this transaction.", 409);
    throw error;
  }
});

exports.eligibleTransactions = asyncHandler(async (req, res) => {
  const completed = await Transaction.find({
    sender: req.user._id,
    type: "money_transfer",
    status: "success"
  }).sort({ createdAt: -1 }).limit(100).select("_id transactionId receiver amountPaise createdAt");
  const existing = await Refund.find({ transaction: { $in: completed.map((item) => item._id) } }).select("transaction");
  const used = new Set(existing.map((item) => String(item.transaction)));
  const items = completed.filter((item) => !used.has(String(item._id)));
  res.json({ items });
});

exports.listRefunds = asyncHandler(async (req, res) => {
  const query = req.user.role === "admin" ? {} : { requester: req.user._id };
  const items = await Refund.find(query)
    .populate("transaction")
    .populate("requester", "name email")
    .sort({ createdAt: -1 });
  res.json({ items });
});

exports.reviewRefund = asyncHandler(async (req, res) => {
  const { status, adminNote = "" } = req.body;
  if (!["approved", "rejected"].includes(status)) throw new AppError("Status must be approved or rejected.", 400);
  if (typeof adminNote !== "string" || adminNote.length > 500) throw new AppError("Admin note must be 500 characters or fewer.", 400);

  const session = await mongoose.startSession();
  let refund;
  try {
    await session.withTransaction(async () => {
      refund = await Refund.findById(req.params.id).session(session);
      if (!refund || refund.status !== "pending") throw new AppError("Refund request unavailable or already reviewed.", 409);
      const txn = await Transaction.findById(refund.transaction).session(session);
      if (!txn || txn.type !== "money_transfer" || txn.status !== "success") {
        throw new AppError("Original transaction is no longer eligible for refund.", 409);
      }

      if (status === "approved") {
        // A transfer refund reverses the original ledger movement: debit recipient, credit sender.
        const [recipientWallet, senderWallet] = await Promise.all([
          Wallet.findOne({ user: txn.receiver }).session(session),
          Wallet.findOne({ user: txn.sender }).session(session)
        ]);
        if (!recipientWallet || !senderWallet) throw new AppError("Wallet not found.", 404);
        if (recipientWallet.balancePaise - recipientWallet.heldPaise < txn.amountPaise) {
          throw new AppError("Refund cannot be approved because the recipient has insufficient available balance.", 409);
        }

        if (!Number.isSafeInteger(senderWallet.balancePaise + txn.amountPaise)) {
          throw new AppError("Sender wallet balance limit exceeded.", 400);
        }
        recipientWallet.balancePaise -= txn.amountPaise;
        senderWallet.balancePaise += txn.amountPaise;
        await recipientWallet.save({ session });
        await senderWallet.save({ session });

        const [refundTxn] = await Transaction.create([{
          transactionId: makeId("RFD"), sender: txn.receiver, receiver: txn.sender,
          amountPaise: txn.amountPaise, type: "refund", status: "success",
          relatedTransaction: txn._id, paymentReferenceId: makeId("REF"), processedAt: new Date(),
          description: `Refund for ${txn.transactionId}`
        }], { session });
        refund.refundTransaction = refundTxn._id;
        txn.status = "refunded";
        await txn.save({ session });
      }

      refund.status = status;
      refund.adminNote = adminNote.trim();
      refund.reviewedBy = req.user._id;
      refund.reviewedAt = new Date();
      await refund.save({ session });
    });
  } finally {
    await session.endSession();
  }
  res.json({ refund });
});
