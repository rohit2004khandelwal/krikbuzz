import mongoose, { Schema, Document } from "mongoose";

export interface IPrediction extends Document {
  userId: mongoose.Types.ObjectId;
  matchId: string;
  innings: number;
  over: number;
  bucket: "0-5" | "6-10" | "11+";
  points: number;
  isScored: boolean;
}

const PredictionSchema = new Schema<IPrediction>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    matchId: { type: String, required: true },
    innings: { type: Number, required: true },
    over: { type: Number, required: true },
    bucket: {
      type: String,
      enum: ["0-5", "6-10", "11+"],
      required: true,
    },
    points: { type: Number, default: 0 },
    isScored: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// One prediction per user per innings and over
PredictionSchema.index(
  { userId: 1, matchId: 1, innings: 1, over: 1 },
  { unique: true }
);

export default mongoose.models.Prediction ||
  mongoose.model<IPrediction>("Prediction", PredictionSchema);