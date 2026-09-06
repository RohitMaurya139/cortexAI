import mongoose from "mongoose";

const conversationSchema=new mongoose.Schema({
    title:{
        type:String,
        default:"New Chat"
    },
    userId:{
        type:String
    }
},{
    timestamps:true
})

// Matches getConversations: find({ userId }).sort({ updatedAt: -1 }).
// The ownership check findOne({ _id, userId }) is served by the _id index.
conversationSchema.index({ userId: 1, updatedAt: -1 })

const Conversation=mongoose.model("Conversation",conversationSchema)
export default Conversation