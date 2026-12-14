const emailOk = (value) => /^\S+@\S+\.\S+$/.test(String(value || ""));

const validAmount = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) return false;
  const paise = Math.round(amount * 100);
  return Number.isSafeInteger(paise) && Math.abs(amount * 100 - paise) <= 1e-7;
};

exports.register = (body) => (
  typeof body.name === "string" &&
  body.name.trim().length > 0 &&
  body.name.trim().length <= 80 &&
  emailOk(body.email) &&
  /^[0-9]{10,15}$/.test(body.mobile || "") &&
  typeof body.password === "string" &&
  body.password.length >= 8
) || "Enter name, valid email, mobile and password (8+ characters).";

exports.login = (body) => (
  (emailOk(body.email) || /^[0-9]{10,15}$/.test(body.email || "")) &&
  typeof body.password === "string" &&
  body.password.length > 0
) || "Enter valid email/mobile and password.";

exports.amount = (body) => validAmount(body.amount) ||
  "Enter a positive amount with at most two decimals.";

exports.transfer = (body) => (
  validAmount(body.amount) &&
  typeof body.recipient === "string" &&
  body.recipient.trim().length > 0 &&
  body.recipient.trim().length <= 254 &&
  (body.description === undefined || (typeof body.description === "string" && body.description.length <= 250))
) || "Enter a valid recipient, positive amount and description (max 250 characters).";
