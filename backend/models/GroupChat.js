const mongoose = require("mongoose");

const groupMessageSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    groupId: { type: String, required: true },
    userId: { type: String, required: true },
    author: { type: String, required: true },
    role: { type: String, default: "member" },
    gender: { type: String, enum: ["women", "men"], default: "women" },
    text: { type: String, required: true },
    time: { type: String, required: true }
  },
  { _id: false }
);

const groupChatSchema = new mongoose.Schema(
  {
    groupId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    audience: { type: String, enum: ["all", "women", "men"], default: "all" },
    createdBy: { type: String, required: true },
    creatorName: { type: String, default: "Community Member" },
    memberIds: { type: [String], default: [] },
    messages: { type: [groupMessageSchema], default: [] }
  },
  { timestamps: true }
);

module.exports = mongoose.models.GroupChat || mongoose.model("GroupChat", groupChatSchema);
