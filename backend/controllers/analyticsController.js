const Transaction=require("../models/Transaction");
const asyncHandler=require("../utils/asyncHandler");
exports.trends=asyncHandler(async(req,res)=>{
 const days=Math.min(90,Math.max(7,Number(req.query.days)||30));
 const since=new Date(); since.setDate(since.getDate()-days);
 const items=await Transaction.aggregate([
  {$match:{createdAt:{$gte:since}}},
  {$group:{_id:{$dateToString:{format:"%Y-%m-%d",date:"$createdAt"}},count:{$sum:1},
   volumePaise:{$sum:{$cond:[{$eq:["$status","success"]},"$amountPaise",0]}},
   success:{$sum:{$cond:[{$eq:["$status","success"]},1,0]}},
   failed:{$sum:{$cond:[{$eq:["$status","failed"]},1,0]}}}},
  {$sort:{_id:1}}
 ]);
 res.json({days,items});
});
exports.breakdown=asyncHandler(async(req,res)=>{
 const [statuses,types]=await Promise.all([
  Transaction.aggregate([{$group:{_id:"$status",count:{$sum:1},amountPaise:{$sum:"$amountPaise"}}},{$sort:{count:-1}}]),
  Transaction.aggregate([{$group:{_id:"$type",count:{$sum:1}}},{$sort:{count:-1}}])
 ]);
 res.json({statuses,types});
});
