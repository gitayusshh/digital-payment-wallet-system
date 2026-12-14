const jwt = require("jsonwebtoken");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");

const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return res.status(401).json({ message: "Authentication required." });
  let decoded;
  try { decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET); }
  catch { return res.status(401).json({ message: "Invalid or expired token." }); }
  const user = await User.findById(decoded.id);
  if (!user || user.status !== "active") return res.status(401).json({ message: "Account unavailable." });
  req.user = user;
  next();
});
const allowRoles = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ message: "Access denied." });
  next();
};
module.exports = { protect, allowRoles };
