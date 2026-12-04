const mongoose = require("mongoose");

const pollOptionSchema = new mongoose.Schema(
  {
    optionId: { type: String, required: true },
    label: { type: String, required: true },
    votes: { type: Number, default: 0 }
  },
  { _id: false }
);

const pollSchema = new mongoose.Schema(
  {
    pollId: { type: String, required: true, unique: true },
    circleId: { type: String, required: true },
    question: { type: String, required: true },
    options: [pollOptionSchema]
  },
  { timestamps: true }
);

module.exports = mongoose.models.Poll || mongoose.model("Poll", pollSchema);
