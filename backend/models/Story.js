const mongoose = require("mongoose");

const storySchema = new mongoose.Schema(
  {
    storyId: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    speaker: { type: String, required: true },
    topic: { type: String, required: true },
    durationLabel: { type: String, default: "2 min listen" },
    summary: { type: String, required: true },
    script: { type: String, required: true },
    applauseCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

module.exports = mongoose.models.Story || mongoose.model("Story", storySchema);
