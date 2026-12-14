const mongoose = require("mongoose");
const walletSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
  balancePaise: { type: Number, default: 0, min: 0 },
  heldPaise: { type: Number, default: 0, min: 0 },
  currency: { type: String, default: "INR", immutable: true }
}, { timestamps: true });
walletSchema.virtual("availablePaise").get(function() { return this.balancePaise - this.heldPaise; });
module.exports = mongoose.model("Wallet", walletSchema);
