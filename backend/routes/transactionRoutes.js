const router = require("express").Router();
const c = require("../controllers/transactionController");
const { protect } = require("../middleware/auth");
router.use(protect);
router.get("/", c.list);
router.get("/:id", c.details);
module.exports = router;
