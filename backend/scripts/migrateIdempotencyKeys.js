require("dotenv").config();
const mongoose = require("mongoose");
mongoose.set("autoIndex", false);
const connectDB = require("../config/db");
const Transaction = require("../models/Transaction");

(async () => {
  try {
    await connectDB();
    try {
      await Transaction.createCollection();
    } catch (error) {
      if (error.code !== 48) throw error; // NamespaceExists: collection is already present.
    }
    const indexes = await Transaction.collection.indexes();
    const existing = indexes.find((index) => index.key?.idempotencyKey === 1);
    if (existing && (!existing.unique || !existing.sparse)) {
      await Transaction.collection.dropIndex(existing.name);
    }

    const result = await Transaction.collection.updateMany(
      { idempotencyKey: null },
      { $unset: { idempotencyKey: "" } }
    );
    await Transaction.collection.createIndex(
      { idempotencyKey: 1 },
      { unique: true, sparse: true, name: "idempotencyKey_1" }
    );
    console.log(`Removed ${result.modifiedCount} legacy null idempotency keys and verified the unique sparse index.`);
    process.exit(0);
  } catch (error) {
    console.error("Idempotency key migration failed:", error.message);
    process.exit(1);
  }
})();
