import mongoose, { Schema, Model } from "mongoose";

export interface IProperty {
  title: string;
  description?: string;
  propertyType?: string;
  city: string;
  locality?: string;
  address?: string;
  rent: number;
  securityDeposit?: number;
  electricityRatePerUnit?: number;
  coolerAcCharge?: number;
  waterCharge?: number;
  maintenanceCharge?: number;
  ownerName: string;
  ownerPhone?: string;
  phone?: string;
  videoUrl?: string;
  videoPublicId?: string;
  amenities?: string[];
  genderPreference?: string;
  furnishing?: string;
  isVerified?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
  [key: string]: unknown;
}

const PropertySchema = new Schema<IProperty>(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    propertyType: { type: String, trim: true, default: "single_room" },
    city: { type: String, required: true, trim: true, index: true },
    locality: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    rent: { type: Number, required: true, min: 1 },
    securityDeposit: { type: Number, default: 0, min: 0 },
    electricityRatePerUnit: { type: Number, default: 8, min: 0 },
    coolerAcCharge: { type: Number, default: 0, min: 0 },
    waterCharge: { type: Number, default: 0, min: 0 },
    maintenanceCharge: { type: Number, default: 0, min: 0 },
    ownerName: { type: String, required: true, trim: true },
    ownerPhone: { type: String, trim: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    videoUrl: { type: String, trim: true, default: "" },
    videoPublicId: { type: String, trim: true, default: "" },
    amenities: { type: [String], default: [] },
    genderPreference: { type: String, trim: true, default: "any" },
    furnishing: { type: String, trim: true, default: "unfurnished" },
    isVerified: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    strict: false,
  }
);

PropertySchema.index({ createdAt: -1 });
PropertySchema.index({ city: 1, rent: 1 });
PropertySchema.index({ title: 1, city: 1 });

const Property: Model<IProperty> =
  mongoose.models.Property || mongoose.model<IProperty>("Property", PropertySchema);

export default Property;
