const mongoose = require("mongoose");

const medScheduleSchema = new mongoose.Schema(
  {
    medId: { type: String, required: true, unique: true },
    profileKey: { type: String, required: true, index: true },
    name: { type: String, required: true },
    category: { type: String, enum: ["iron", "calcium", "thyroid", "vitamin_d", "bp", "other"], default: "other" },
    time24: { type: String, required: true }, // HH:MM
    notes: { type: String, default: "" },
    takenToday: { type: Boolean, default: false },
    streakCount: { type: Number, default: 0 }
  },
  { timestamps: true }
);

function toMinutes(time24 = "08:00") {
  const [h, m] = String(time24).split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 480;
  return h * 60 + m;
}

function detectMedConflicts(meds = []) {
  const conflicts = [];
  for (let i = 0; i < meds.length; i += 1) {
    for (let j = i + 1; j < meds.length; j += 1) {
      const a = meds[i];
      const b = meds[j];
      const diff = Math.abs(toMinutes(a.time24) - toMinutes(b.time24));

      const pairCats = new Set([a.category, b.category]);
      if (pairCats.has("iron") && pairCats.has("calcium") && diff < 120) {
        conflicts.push({
          id: `conf-${a.medId}-${b.medId}`,
          severity: "high",
          medA: a.name,
          medB: b.name,
          message: `Calcium blocks Iron absorption! Keep at least 2 hours gap between "${a.name}" (${a.time24}) and "${b.name}" (${b.time24}).`
        });
      }
      if (pairCats.has("thyroid") && (pairCats.has("iron") || pairCats.has("calcium")) && diff < 240) {
        conflicts.push({
          id: `conf-${a.medId}-${b.medId}`,
          severity: "high",
          medA: a.name,
          medB: b.name,
          message: `Iron/Calcium can block Thyroid hormone absorption. Space "${a.name}" (${a.time24}) and "${b.name}" (${b.time24}) by 4+ hours.`
        });
      }
    }
  }
  return conflicts;
}

const MedSchedule = mongoose.models.MedSchedule || mongoose.model("MedSchedule", medScheduleSchema);

module.exports = {
  MedSchedule,
  detectMedConflicts
};
