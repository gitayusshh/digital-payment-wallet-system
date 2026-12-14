const router = require("express").Router();
const c = require("../controllers/refundController");
const { protect, allowRoles } = require("../middleware/auth");
router.use(protect);
router.post("/", c.requestRefund);
router.get("/eligible", c.eligibleTransactions);
router.get("/", c.listRefunds);
router.patch("/:id/status", allowRoles("admin"), c.reviewRefund);
module.exports = router;
