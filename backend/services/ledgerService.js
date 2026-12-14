const mongoose = require("mongoose");
const crypto = require("crypto");
const Wallet = require("../models/Wallet");
const Transaction = require("../models/Transaction");
const AppError = require("../utils/errors");
const { toPaise } = require("../utils/money");

const makeId = (prefix = "TXN") => `${prefix}-${Date.now()}-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;

function fingerprint(value) {
  return crypto.createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function assertSameRequest(existing, requestFingerprint) {
  if (existing.idempotencyFingerprint && existing.idempotencyFingerprint !== requestFingerprint) {
    throw new AppError("This Idempotency-Key was already used with different payment details.", 409);
  }
  return existing;
}

function scopedKey(scope, userId, key) {
  const value = String(key || "").trim();
  if (!value || value.length > 128) throw new AppError("A valid Idempotency-Key header is required (1–128 characters).", 400);
  return `${scope}:${String(userId)}:${value}`;
}

async function transfer({ senderId, receiverId, amount, description = "", idempotencyKey }) {
  if (String(senderId) === String(receiverId)) throw new AppError("You cannot transfer money to yourself.", 400);
  const key = scopedKey("transfer", senderId, idempotencyKey);
  const amountPaise = toPaise(amount);
  const requestFingerprint = fingerprint({ receiverId: String(receiverId), amountPaise, description: String(description || "") });
  const existing = await Transaction.findOne({ idempotencyKey: key });
  if (existing) return assertSameRequest(existing, requestFingerprint);

  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const duplicate = await Transaction.findOne({ idempotencyKey: key }).session(session);
      if (duplicate) { result = assertSameRequest(duplicate, requestFingerprint); return; }

      const sender = await Wallet.findOne({ user: senderId }).session(session);
      const receiver = await Wallet.findOne({ user: receiverId }).session(session);
      if (!sender || !receiver) throw new AppError("Wallet not found.", 404);
      if (sender.balancePaise - sender.heldPaise < amountPaise) {
        const [failedTxn] = await Transaction.create([{
          transactionId: makeId("TXN"), sender: senderId, receiver: receiverId,
          amountPaise, type: "failed", status: "failed", description,
          idempotencyKey: key, idempotencyFingerprint: requestFingerprint, failureReason: "Insufficient available balance", failedOperation: "money_transfer",
          paymentReferenceId: makeId("REF"), processedAt: new Date()
        }], { session });
        result = failedTxn;
        return;
      }

      if (!Number.isSafeInteger(receiver.balancePaise + amountPaise)) {
        throw new AppError("Recipient wallet balance limit exceeded.", 400);
      }
      sender.balancePaise -= amountPaise;
      receiver.balancePaise += amountPaise;
      await sender.save({ session });
      await receiver.save({ session });

      const [txn] = await Transaction.create([{
        transactionId: makeId(), sender: senderId, receiver: receiverId,
        amountPaise, type: "money_transfer", status: "success", description,
        idempotencyKey: key, idempotencyFingerprint: requestFingerprint, paymentReferenceId: makeId("REF"), processedAt: new Date()
      }], { session });
      result = txn;
    });
  } catch (error) {
    if (error.code === 11000) {
      result = await Transaction.findOne({ idempotencyKey: key });
      if (result) return assertSameRequest(result, requestFingerprint);
    }
    throw error;
  } finally {
    await session.endSession();
  }
  return result;
}

async function initiateRecharge({ userId, amount, idempotencyKey }) {
  const key = scopedKey("recharge", userId, idempotencyKey);
  const amountPaise = toPaise(amount);
  const requestFingerprint = fingerprint({ amountPaise });
  const existing = await Transaction.findOne({ idempotencyKey: key });
  if (existing) return assertSameRequest(existing, requestFingerprint);

  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const duplicate = await Transaction.findOne({ idempotencyKey: key }).session(session);
      if (duplicate) { result = assertSameRequest(duplicate, requestFingerprint); return; }
      const wallet = await Wallet.findOne({ user: userId }).session(session);
      if (!wallet) throw new AppError("Wallet not found.", 404);
      const [txn] = await Transaction.create([{
        transactionId: makeId("ADD"), sender: userId, receiver: userId,
        amountPaise, type: "wallet_recharge", status: "pending",
        idempotencyKey: key, idempotencyFingerprint: requestFingerprint, paymentReferenceId: makeId("SIM")
      }], { session });
      result = txn;
    });
  } catch (error) {
    if (error.code === 11000) {
      result = await Transaction.findOne({ idempotencyKey: key });
      if (result) return assertSameRequest(result, requestFingerprint);
    }
    throw error;
  } finally {
    await session.endSession();
  }
  return result;
}

async function processRecharge({ transactionId, userId, outcome }) {
  if (!["success", "failed"].includes(outcome)) throw new AppError("Invalid simulated payment outcome.", 400);
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const query = { transactionId };
      if (userId) query.sender = userId;
      const txn = await Transaction.findOne(query).session(session);
      if (!txn || !(txn.type === "wallet_recharge" || (txn.type === "failed" && txn.failedOperation === "wallet_recharge"))) {
        throw new AppError("Recharge transaction not found.", 404);
      }
      if (!["pending", "processing"].includes(txn.status)) { result = txn; return; }

      txn.status = "processing";
      await txn.save({ session });
      if (outcome === "success") {
        const wallet = await Wallet.findOne({ user: txn.receiver }).session(session);
        if (!wallet) throw new AppError("Wallet not found.", 404);
        if (!Number.isSafeInteger(wallet.balancePaise + txn.amountPaise)) {
          throw new AppError("Wallet balance limit exceeded.", 400);
        }
        wallet.balancePaise += txn.amountPaise;
        await wallet.save({ session });
        txn.status = "success";
        txn.processedAt = new Date();
      } else {
        txn.status = "failed";
        txn.type = "failed";
        txn.failureReason = "Simulated payment failure";
        txn.failedOperation = "wallet_recharge";
        txn.processedAt = new Date();
      }
      await txn.save({ session });
      result = txn;
    });
  } finally {
    await session.endSession();
  }
  return result;
}

module.exports = { transfer, initiateRecharge, processRecharge, makeId };
