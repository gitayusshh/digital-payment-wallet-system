const crypto = require("crypto");
const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const WebhookEvent = require("../models/WebhookEvent");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/errors");
const { processRecharge, initiateRecharge } = require("../services/ledgerService");

exports.simulate = asyncHandler(async (req, res) => {
  const transactionId = String(req.params.transactionId || "");
  const txn = await Transaction.findOne({
    transactionId,
    sender: req.user._id,
  });
  if (!txn || !(txn.type === "wallet_recharge" || (txn.type === "failed" && txn.failedOperation === "wallet_recharge"))) {
    throw new AppError("Recharge transaction not found.", 404);
  }

  const failRate = Math.max(0, Math.min(1, Number(process.env.SIMULATION_FAILURE_RATE || 0)));
  const outcome = Math.random() < failRate ? "failed" : "success";
  const transaction = await processRecharge({ transactionId, userId: req.user._id, outcome });
  res.json({ transaction, simulated: true });
});

exports.webhook = asyncHandler(async (req, res) => {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret) throw new AppError("Webhook secret is not configured.", 503);
  const supplied = req.get("x-webhook-secret") || "";
  const a = Buffer.from(supplied);
  const b = Buffer.from(secret);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new AppError("Invalid webhook signature.", 401);
  }

  const { eventId, transactionId, outcome = "success" } = req.body;
  if (typeof eventId !== "string" || !eventId.trim() || eventId.length > 150 ||
      typeof transactionId !== "string" || !transactionId.trim() ||
      !["success", "failed"].includes(outcome)) {
    throw new AppError("Valid eventId, transactionId and outcome are required.", 400);
  }

  const session = await mongoose.startSession();
  let response;
  try {
    await session.withTransaction(async () => {
      const prior = await WebhookEvent.findOne({ eventId }).session(session);
      if (prior) {
        response = { received: true, duplicate: true, event: prior };
        return;
      }

      const txn = await Transaction.findOne({ transactionId }).session(session);
      if (!txn || !(txn.type === "wallet_recharge" || (txn.type === "failed" && txn.failedOperation === "wallet_recharge"))) throw new AppError("Recharge transaction not found.", 404);
      const [event] = await WebhookEvent.create([{
        eventId,
        eventType: "payment.updated",
        transactionId,
        payload: { outcome },
        result: "received"
      }], { session });

      if (!["pending", "processing"].includes(txn.status)) {
        event.result = "ignored";
      } else if (outcome === "success") {
        const Wallet = require("../models/Wallet");
        const wallet = await Wallet.findOne({ user: txn.receiver }).session(session);
        if (!wallet) throw new AppError("Wallet not found.", 404);
        if (!Number.isSafeInteger(wallet.balancePaise + txn.amountPaise)) {
          throw new AppError("Wallet balance limit exceeded.", 400);
        }
        wallet.balancePaise += txn.amountPaise;
        await wallet.save({ session });
        txn.status = "success";
        txn.processedAt = new Date();
        await txn.save({ session });
        event.result = "processed";
      } else {
        txn.status = "failed";
        txn.type = "failed";
        txn.failureReason = "Simulated payment callback reported failure";
        txn.failedOperation = "wallet_recharge";
        txn.processedAt = new Date();
        await txn.save({ session });
        event.result = "processed";
      }
      event.processedAt = new Date();
      await event.save({ session });
      response = { received: true, duplicate: false, event };
    });
  } catch (error) {
    if (error.code === 11000) {
      const prior = await WebhookEvent.findOne({ eventId });
      if (prior) return res.json({ received: true, duplicate: true, event: prior });
    }
    throw error;
  } finally {
    await session.endSession();
  }
  res.json(response);
});

exports.retry = asyncHandler(async (req, res) => {
  const txn = await Transaction.findOne({
    transactionId: req.params.transactionId,
    sender: req.user._id,
    type: "failed",
    failedOperation: "wallet_recharge"
  });
  if (!txn) throw new AppError("Failed transaction not found.", 404);

  const initiated = await initiateRecharge({
    userId: req.user._id,
    amount: txn.amountPaise / 100,
    idempotencyKey: `retry:${txn.transactionId}:${crypto.randomUUID()}`
  });
  const failRate = Math.max(0, Math.min(1, Number(process.env.SIMULATION_FAILURE_RATE || 0)));
  const outcome = Math.random() < failRate ? "failed" : "success";
  const retried = await processRecharge({ transactionId: initiated.transactionId, userId: req.user._id, outcome });
  res.status(201).json({ transaction: retried, retriedFrom: txn.transactionId });
});
