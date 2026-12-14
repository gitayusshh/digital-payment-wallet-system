const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");
const Wallet = require("../models/Wallet");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/errors");

const tokenFor = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });
const safeUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  mobile: u.mobile,
  role: u.role,
  status: u.status,
});

exports.register = asyncHandler(async (req, res) => {
  const { name, email, mobile, password } = req.body;
  const session = await mongoose.startSession();
  let user;
  try {
    await session.withTransaction(async () => {
      const existing = await User.findOne({
        $or: [{ email: String(email).toLowerCase().trim() }, { mobile: String(mobile).trim() }]
      }).session(session);
      if (existing) throw new AppError("Email or mobile already registered.", 409);
      const [createdUser] = await User.create([{
        name: name.trim(),
        email: String(email).toLowerCase().trim(),
        mobile: String(mobile).trim(),
        password,
        role: "customer"
      }], { session });
      await Wallet.create([{ user: createdUser._id }], { session });
      user = createdUser;
    });
  } catch (error) {
    if (error.code === 11000) throw new AppError("Email or mobile already registered.", 409);
    throw error;
  } finally {
    await session.endSession();
  }
  res.status(201).json({ token: tokenFor(user), user: safeUser(user) });
});
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({
    $or: [{ email: String(email).toLowerCase() }, { mobile: email }],
  }).select("+password");
  if (!user || !(await user.comparePassword(password)))
    throw new AppError("Invalid credentials.", 401);
  if (user.status !== "active") throw new AppError("Account is blocked.", 403);
  res.json({ token: tokenFor(user), user: safeUser(user) });
});
exports.profile = asyncHandler(async (req, res) =>
  res.json({ user: safeUser(req.user) }),
);
exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, mobile } = req.body;
  if (name !== undefined) {
    if (typeof name !== "string" || !name.trim() || name.trim().length > 80) {
      throw new AppError("Name must contain 1–80 characters.", 400);
    }
    req.user.name = name.trim();
  }
  if (mobile !== undefined) {
    if (!/^[0-9]{10,15}$/.test(String(mobile))) {
      throw new AppError("Mobile number must contain 10–15 digits.", 400);
    }
    req.user.mobile = String(mobile);
  }
  if (name === undefined && mobile === undefined) throw new AppError("Provide a name or mobile number to update.", 400);
  await req.user.save();
  res.json({ user: safeUser(req.user) });
});
