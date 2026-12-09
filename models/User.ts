import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  name: string;
  phone: string;
  role: "tenant" | "owner" | "admin";
  parentPhone?: string;
  preferredLang: "en" | "hi" | "ta" | "te" | "kn" | "mr" | "bn";
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    role: {
      type: String,
      enum: ["tenant", "owner", "admin"],
      default: "tenant",
    },
    parentPhone: { type: String, trim: true },
    preferredLang: {
      type: String,
      enum: ["en", "hi", "ta", "te", "kn", "mr", "bn"],
      default: "hi",
    },
    isVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;
