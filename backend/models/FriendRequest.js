const mongoose = require("mongoose");

const friendRequestSchema = new mongoose.Schema(
  {
    requestId: { type: String, required: true, unique: true },
    pairKey: { type: String, required: true, unique: true },
    fromUserId: { type: String, required: true, index: true },
    fromName: { type: String, required: true },
    fromGender: { type: String, enum: ["women", "men"], default: "women" },
    toUserId: { type: String, required: true, index: true },
    toName: { type: String, required: true },
    toGender: { type: String, enum: ["women", "men"], default: "women" },
    status: { type: String, enum: ["pending", "accepted", "declined"], default: "pending" }
  },
  { timestamps: true }
);

module.exports = mongoose.models.FriendRequest || mongoose.model("FriendRequest", friendRequestSchema);
