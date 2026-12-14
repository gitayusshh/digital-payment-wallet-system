const AppError = require("./errors");

function toPaise(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new AppError("Amount must be greater than zero.", 400);
  }
  const scaled = amount * 100;
  const paise = Math.round(scaled);
  if (Math.abs(scaled - paise) > 1e-7) {
    throw new AppError("Amount can have at most two decimal places.", 400);
  }
  if (!Number.isSafeInteger(paise)) {
    throw new AppError("Amount is too large.", 400);
  }
  return paise;
}

function formatRupees(paise = 0) {
  return Number(paise / 100).toFixed(2);
}

module.exports = { toPaise, formatRupees };
