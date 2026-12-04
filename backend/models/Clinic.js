const mongoose = require("mongoose");

const clinicSchema = new mongoose.Schema(
  {
    clinicId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    type: { type: String, required: true },
    district: { type: String, required: true },
    distanceKm: { type: Number, required: true },
    verified: { type: Boolean, default: true },
    freeCare: { type: Boolean, default: false },
    open24x7: { type: Boolean, default: false },
    femaleStaff: { type: Boolean, default: true },
    hours: { type: String, required: true },
    phone: { type: String, required: true },
    services: [{ type: String }],
    notes: { type: String, default: "" }
  },
  { timestamps: true }
);

module.exports = mongoose.models.Clinic || mongoose.model("Clinic", clinicSchema);
