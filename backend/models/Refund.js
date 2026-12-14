const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  transaction: { type: mongoose.Schema.Types.ObjectId, ref: "Transaction", required: true, unique: true },
  requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  reason: { type: String, required: true, maxlength: 500 },
  status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  reviewedAt: { type: Date, default: null },
  adminNote: { type: String, maxlength: 500, default: "" },
  refundTransaction: { type: mongoose.Schema.Types.ObjectId, ref: "Transaction", default: null }
}, { timestamps: true });
module.exports = mongoose.model("Refund", schema);
