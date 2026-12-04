const mongoose = require("mongoose");

const scoreStateSchema = new mongoose.Schema(
  {
    profileKey: { type: String, required: true, unique: true, default: "default" },
    sakhiPoints: { type: Number, default: 140 },
    streakDays: { type: Number, default: 3 },
    mythBestScore: { type: Number, default: 6 },
    thaliCompleted: { type: Number, default: 1 },
    memoryBestMoves: { type: Number, default: null },
    spinCompleted: { type: Number, default: 0 },
    badges: [{ type: String }]
  },
  { timestamps: true }
);

module.exports = mongoose.models.ScoreState || mongoose.model("ScoreState", scoreStateSchema);
