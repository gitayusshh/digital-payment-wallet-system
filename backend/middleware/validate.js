const AppError = require("../utils/errors");

const validate = (schema) => (req, res, next) => {
  try {
    const result = schema(req.body || {});
    if (result !== true) {
      const containsSubmittedValue = Object.values(req.body || {}).some(
        (value) => typeof value === "string" && value.length > 0 && value === result
      );
      const message = typeof result === "string" && !containsSubmittedValue
        ? result
        : "Invalid request data.";
      return next(new AppError(message, 400));
    }
    return next();
  } catch {
    return next(new AppError("Invalid request data.", 400));
  }
};

module.exports = validate;
