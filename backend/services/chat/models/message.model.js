import mongoose from "mongoose";

const fileSchema=new mongoose.Schema({
    name:String,
    content:String
},{
    _id:false
})

const artifactSchema=new mongoose.Schema({
    id:Number,
    type:String,
    title:String,
    files:[fileSchema],

},{
    _id:false
})


const messageSchema=new mongoose.Schema({
    conversationId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Conversation"
    },
    role:{
        type:String,
        enum:["user","assistant"]
    },
    content:String,
    images:[String],
    artifacts:[artifactSchema]

},{
    timestamps:true
})

// Every read is "all messages in this conversation, oldest first"
// (chat.controller.getMessages). Without this the query was a full collection
// scan plus an in-memory sort, on the collection that grows fastest.
messageSchema.index({ conversationId: 1, createdAt: 1, _id: 1 })

const Message=mongoose.model("Message",messageSchema)
export default Message