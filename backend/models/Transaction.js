const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  transactionId: { type: String, required: true, unique: true, index: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  amountPaise: { type: Number, required: true, min: 1 },
  type: { type: String, enum: ["wallet_recharge", "money_transfer", "money_received", "refund", "failed"], required: true, index: true },
  status: { type: String, enum: ["pending", "processing", "success", "failed", "refunded"], default: "pending", index: true },
  description: { type: String, maxlength: 250, default: "" },
  paymentReferenceId: { type: String, default: null, index: true },
  idempotencyKey: { type: String, default: undefined },
  idempotencyFingerprint: { type: String, default: undefined },
  relatedTransaction: { type: mongoose.Schema.Types.ObjectId, ref: "Transaction", default: null },
  failureReason: { type: String, default: null },
  failedOperation: { type: String, enum: ["wallet_recharge", "money_transfer"], default: undefined },
  processedAt: { type: Date, default: null }
}, { timestamps: true });
schema.index({ sender: 1, createdAt: -1 });
schema.index({ receiver: 1, createdAt: -1 });
schema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
module.exports = mongoose.model("Transaction", schema);
