const mongoose = require("mongoose");

const questionSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true, unique: true },
    trackingCode: { type: String, required: true, unique: true, index: true },
    alias: { type: String, default: "Private-Sakhi" },
    category: { type: String, default: "General Wellness" },
    language: { type: String, default: "en" },
    question: { type: String, required: true },
    status: { type: String, enum: ["pending", "answered"], default: "pending" },
    isPublicAnonymized: { type: Boolean, default: false },
    submittedAt: { type: String, required: true },
    facilitatorName: { type: String, default: null },
    answer: { type: String, default: null }
  },
  { timestamps: true }
);

module.exports = mongoose.models.Question || mongoose.model("Question", questionSchema);
