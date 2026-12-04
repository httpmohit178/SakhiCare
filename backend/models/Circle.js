const mongoose = require("mongoose");

const circleSchema = new mongoose.Schema(
  {
    circleId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    localName: { type: String, default: "" },
    category: { type: String, required: true },
    description: { type: String, required: true },
    membersCount: { type: Number, default: 0 },
    joined: { type: Boolean, default: false },
    facilitator: { type: String, default: "" },
    nextMeetup: { type: String, default: "" },
    tags: [{ type: String }]
  },
  { timestamps: true }
);

module.exports = mongoose.models.Circle || mongoose.model("Circle", circleSchema);
