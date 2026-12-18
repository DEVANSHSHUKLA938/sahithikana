import mongoose, { Schema, Document, Model } from "mongoose";

export type UserRoleType = "tenant" | "owner" | "tiffin" | "admin";
export type UserVerificationStatus =
  | "pending_verification"
  | "verified"
  | "rejected_broker";

export interface IUser extends Document {
  name: string;
  phone: string;
  role: UserRoleType;
  parentPhone?: string;
  preferredLang: "en" | "hi" | "ta" | "te" | "kn" | "mr" | "bn";
  isVerified: boolean;
  nonBrokerDeclared: boolean;
  verificationStatus: UserVerificationStatus;
  verificationProof?: string;
  businessOrKitchenName?: string;
  serviceArea?: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    role: {
      type: String,
      enum: ["tenant", "owner", "tiffin", "admin"],
      default: "tenant",
    },
    parentPhone: { type: String, trim: true },
    preferredLang: {
      type: String,
      enum: ["en", "hi", "ta", "te", "kn", "mr", "bn"],
      default: "hi",
    },
    isVerified: { type: Boolean, default: false },
    nonBrokerDeclared: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ["pending_verification", "verified", "rejected_broker"],
      default: "pending_verification",
    },
    verificationProof: { type: String, trim: true, default: "" },
    businessOrKitchenName: { type: String, trim: true, default: "" },
    serviceArea: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;