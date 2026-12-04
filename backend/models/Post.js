const mongoose = require("mongoose");

const replySchema = new mongoose.Schema(
  {
    replyId: { type: String, required: true },
    author: { type: String, required: true },
    text: { type: String, required: true },
    timeAgo: { type: String, default: "Just now" }
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    postId: { type: String, required: true, unique: true },
    circleId: { type: String, required: true, index: true },
    userId: { type: String, default: null },
    author: { type: String, required: true },
    isAnonymous: { type: Boolean, default: false },
    badge: { type: String, default: "Circle Member" },
    timeAgo: { type: String, default: "Just now" },
    title: { type: String, required: true },
    body: { type: String, required: true },
    reactions: {
      helpful: { type: Number, default: 0 },
      strength: { type: Number, default: 0 },
      meToo: { type: Number, default: 0 }
    },
    replies: [replySchema]
  },
  { timestamps: true }
);

module.exports = mongoose.models.Post || mongoose.model("Post", postSchema);
