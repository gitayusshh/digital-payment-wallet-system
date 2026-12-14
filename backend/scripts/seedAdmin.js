// require("dotenv").config();
// const connectDB = require("../config/db");
// const User = require("../models/User");
// const Wallet = require("../models/Wallet");
// (async () => {
//   try {
//     await connectDB();
//     const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
//     if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) throw new Error("Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD (12+ chars) in .env");
//     let user = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() });
//     if (!user) user = await User.create({ name: ADMIN_NAME, email: ADMIN_EMAIL, mobile: "9999999999", password: ADMIN_PASSWORD, role: "admin" });
//     else if (user.role !== "admin") { user.role = "admin"; await user.save(); }
//     await Wallet.updateOne({ user: user._id }, { $setOnInsert: { user: user._id } }, { upsert: true });
//     console.log(`Admin ready: ${user.email}`);
//     process.exit(0);
//   } catch (e) { console.error(e); process.exit(1); }
// })();





require("dotenv").config();

const connectDB = require("../config/db");
const User = require("../models/User");
const Wallet = require("../models/Wallet");

(async () => {
  try {
    await connectDB();

    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

    if (
      !ADMIN_NAME ||
      !ADMIN_EMAIL ||
      !ADMIN_PASSWORD ||
      ADMIN_PASSWORD.length < 12
    ) {
      throw new Error(
        "Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD (12+ chars) in .env"
      );
    }

    const email = ADMIN_EMAIL.toLowerCase().trim();

    let user = await User.findOne({ email }).select("+password");

    if (!user) {
      user = await User.create({
        name: ADMIN_NAME,
        email,
        mobile: "7268989465",
        password: ADMIN_PASSWORD,
        role: "admin",
      });
    } else {
      user.name = ADMIN_NAME;
      user.password = ADMIN_PASSWORD;
      user.role = "admin";
      user.status = "active";

      await user.save();
    }

    await Wallet.updateOne(
      { user: user._id },
      { $setOnInsert: { user: user._id } },
      { upsert: true }
    );

    console.log(`Admin ready: ${user.email}`);

    process.exit(0);
  } catch (error) {
    console.error("Admin seed failed:", error);
    process.exit(1);
  }
})();
