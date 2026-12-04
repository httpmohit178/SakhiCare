const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    eventId: { type: String, required: true, unique: true },
    circleId: { type: String, required: true },
    title: { type: String, required: true },
    date: { type: String, required: true },
    mode: { type: String, required: true },
    host: { type: String, required: true },
    rsvpCount: { type: Number, default: 0 },
    rsvped: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.models.Event || mongoose.model("Event", eventSchema);
