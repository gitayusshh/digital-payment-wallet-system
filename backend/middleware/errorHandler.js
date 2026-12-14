module.exports = (err, req, res, next) => {
  // Do not log request bodies or echo arbitrary exception messages to clients.
  console.error(err.stack || err);
  const status = err.statusCode ||
    (["ValidationError", "CastError"].includes(err.name) ? 400 : err.code === 11000 ? 409 : 500);

  let message = "Internal server error.";
  if (err.statusCode && status < 500) message = err.message;
  else if (status === 400) message = err.name === "CastError" ? "Invalid resource identifier." : "Validation failed.";
  else if (status === 409) message = "A record with these details already exists or conflicts with the current state.";

  res.status(status).json({ message });
};
