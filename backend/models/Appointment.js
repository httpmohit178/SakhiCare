const mongoose = require("mongoose");

const appointmentSchema = new mongoose.Schema(
  {
    appointmentId: { type: String, required: true, unique: true },
    bookingCode: { type: String, required: true, unique: true },
    profileKey: { type: String, required: true, index: true },
    clinicId: { type: String, required: true },
    clinicName: { type: String, required: true },
    patientAlias: { type: String, required: true },
    gender: { type: String, enum: ["women", "men"], default: "women" },
    visitType: { type: String, required: true },
    preferredDate: { type: String, required: true },
    timeSlot: { type: String, required: true },
    notes: { type: String, default: "" },
    status: { type: String, default: "confirmed" }
  },
  { timestamps: true }
);

module.exports = mongoose.models.Appointment || mongoose.model("Appointment", appointmentSchema);
