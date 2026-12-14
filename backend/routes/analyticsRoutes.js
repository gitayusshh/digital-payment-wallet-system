const router=require("express").Router();
const c=require("../controllers/analyticsController");
const {protect,allowRoles}=require("../middleware/auth");
router.use(protect,allowRoles("admin"));
router.get("/trends",c.trends);
router.get("/breakdown",c.breakdown);
module.exports=router;
