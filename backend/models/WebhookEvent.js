const mongoose = require("mongoose");
const schema = new mongoose.Schema({
 eventId:{type:String,required:true,unique:true,index:true},
 eventType:{type:String,required:true}, transactionId:{type:String,required:true,index:true},
 payload:{type:mongoose.Schema.Types.Mixed,default:{}},
 processedAt:{type:Date,default:null},
 result:{type:String,enum:["received","processed","ignored","failed"],default:"received"}
},{timestamps:true});
module.exports=mongoose.model("WebhookEvent",schema);
