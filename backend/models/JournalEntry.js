const mongoose = require("mongoose");

const journalEntrySchema = new mongoose.Schema(
  {
    entryId: { type: String, required: true, unique: true },
    profileKey: { type: String, required: true, index: true },
    dateLabel: { type: String, required: true },
    mood: { type: String, required: true },
    energy: { type: Number, min: 1, max: 5, default: 3 },
    note: { type: String, default: "" }
  },
  { timestamps: true }
);

module.exports = mongoose.models.JournalEntry || mongoose.model("JournalEntry", journalEntrySchema);
