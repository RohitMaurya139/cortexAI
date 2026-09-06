import mongoose from "mongoose"
import Conversation from "../models/coversation.model.js"
import Message from "../models/message.model.js"

// Every conversation-scoped read or write has to prove the caller owns the
// conversation - filtering on conversationId alone lets any authenticated user
// read or mutate anyone else's chat by guessing an id.
const findOwnedConversation = async (conversationId, userId) => {
    if (!mongoose.isValidObjectId(conversationId)) {
        return null
    }
    return Conversation.findOne({ _id: conversationId, userId })
}

export const createConversation = async (req, res) => {
  try {
    const conversation = await Conversation.create({
        userId: req.userId
    })

    return res.status(200).json(conversation)
  } catch (error) {
     console.error("create conversation error", error)
     return res.status(500).json({ message: "create conversation failed" })
  }
}

export const getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
        userId: req.userId
    }).sort({ updatedAt: -1 })

    return res.status(200).json(conversations)
  } catch (error) {
     console.error("get conversations error", error)
     return res.status(500).json({ message: "get conversations failed" })
  }
}

export const updateConversation = async (req, res) => {
  try {
    const { id, title } = req.body

    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: "invalid conversation id" })
    }

    const conversation = await Conversation.findOneAndUpdate(
        { _id: id, userId: req.userId },
        { title },
        { new: true }
    )

    if (!conversation) {
        return res.status(404).json({ message: "conversation not found" })
    }

    return res.status(200).json(conversation)
  } catch (error) {
     console.error("update conversation error", error)
     return res.status(500).json({ message: "update conversation failed" })
  }
}

export const saveMessage = async (req, res) => {
    try {
        const { conversationId, role, content, images, artifacts } = req.body

        const conversation = await findOwnedConversation(conversationId, req.userId)
        if (!conversation) {
            return res.status(404).json({ message: "conversation not found" })
        }

        const message = await Message.create({
            conversationId,
            content,
            role,
            images,
            artifacts
        })

        return res.status(200).json(message)
    } catch (error) {
        console.error("save message error", error)
        return res.status(500).json({ message: "save message failed" })
    }
}

export const getMessages = async (req, res) => {
    try {
        const { conversationId } = req.params

        const conversation = await findOwnedConversation(conversationId, req.userId)
        if (!conversation) {
            return res.status(404).json({ message: "conversation not found" })
        }

        // _id breaks ties: the two turns of one exchange are written back to
        // back and can land on the same millisecond.
        const messages = await Message.find({ conversationId }).sort({ createdAt: 1, _id: 1 })

        return res.status(200).json(messages)
    } catch (error) {
        console.error("get messages error", error)
        return res.status(500).json({ message: "get messages failed" })
    }
}
