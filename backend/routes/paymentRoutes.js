const router = require("express").Router();
const c = require("../controllers/paymentController");
const { protect } = require("../middleware/auth");

router.post("/webhook", c.webhook);
router.post("/simulate/:transactionId", protect, c.simulate);
router.post("/retry/:transactionId", protect, c.retry);

module.exports = router;
