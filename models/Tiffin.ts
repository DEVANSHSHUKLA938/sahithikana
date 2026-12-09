import mongoose, { Schema, Model } from "mongoose";

export interface ITiffin {
  title: string;
  description?: string;
  kitchenName?: string;
  city: string;
  locality?: string;
  pricePerMonth: number;
  mealType?: string;
  dietary?: string;
  providerName: string;
  providerPhone?: string;
  phone?: string;
  videoUrl?: string;
  videoPublicId?: string;
  isVerified?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const TiffinSchema = new Schema<ITiffin>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    kitchenName: { type: String, trim: true, default: "" },
    city: { type: String, required: true, trim: true },
    locality: { type: String, trim: true, default: "" },
    pricePerMonth: { type: Number, required: true, min: 1 },
    mealType: { type: String, trim: true, default: "lunch_dinner" },
    dietary: { type: String, trim: true, default: "pure_veg" },
    providerName: { type: String, required: true, trim: true },
    providerPhone: { type: String, trim: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    videoUrl: { type: String, trim: true, default: "" },
    videoPublicId: { type: String, trim: true, default: "" },
    isVerified: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    strict: true,
  }
);

TiffinSchema.index({ createdAt: -1 });
TiffinSchema.index({ city: 1, pricePerMonth: 1 });
TiffinSchema.index({ title: 1, city: 1 });
TiffinSchema.index({ providerPhone: 1 });

const Tiffin: Model<ITiffin> =
  mongoose.models.Tiffin || mongoose.model<ITiffin>("Tiffin", TiffinSchema);

export default Tiffin;