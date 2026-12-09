import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISabootVault extends Document {
  tenantName: string;
  tenantPhone: string;
  propertyTitle: string;
  videoUrl: string;
  videoPublicId?: string;
  notes?: string;
  geoLocation?: {
    lat: number;
    lng: number;
  };
  lockedAt: Date;
}

const SabootVaultSchema = new Schema<ISabootVault>({
  tenantName: { type: String, required: true, trim: true, immutable: true },
  tenantPhone: { type: String, required: true, trim: true, immutable: true },
  propertyTitle: { type: String, required: true, trim: true, immutable: true },
  videoUrl: { type: String, required: true, immutable: true },
  videoPublicId: { type: String, immutable: true },
  notes: { type: String, trim: true, immutable: true },
  geoLocation: {
    lat: { type: Number, immutable: true },
    lng: { type: Number, immutable: true },
  },
  lockedAt: { type: Date, default: Date.now, immutable: true },
});

const SabootVault: Model<ISabootVault> =
  mongoose.models.SabootVault ||
  mongoose.model<ISabootVault>("SabootVault", SabootVaultSchema);

export default SabootVault;
