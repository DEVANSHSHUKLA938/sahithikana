import mongoose, { Schema, models } from "mongoose";

const AgreementSchema = new Schema(
  {
    fileName: { type: String, required: true },
    fileUrl: { type: String, required: true },
    safetyScore: { type: Number, default: 0 },
    summary: { type: String, required: true },
    rentDetails: {
      monthlyRent: String,
      securityDeposit: String,
      lockInPeriod: String,
      noticePeriod: String,
      rentIncrement: String,
    },
    redFlags: [
      {
        title: String,
        severity: String,
        explanation: String,
      },
    ],
    goodClauses: [String],
  },
  { timestamps: true }
);

const Agreement =
  models.Agreement || mongoose.model("Agreement", AgreementSchema);

export default Agreement;