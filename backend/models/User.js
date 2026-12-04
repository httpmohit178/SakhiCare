const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["member", "facilitator", "admin"], default: "member" },
    gender: { type: String, enum: ["women", "men"], default: "women" },
    preferredLanguage: { type: String, default: "en" },
    avatarEmoji: { type: String, default: "🌸" }
  },
  { timestamps: true }
);

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
