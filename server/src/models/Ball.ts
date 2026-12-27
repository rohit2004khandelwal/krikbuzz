
import mongoose, { Schema, Document } from "mongoose";

export interface IBall extends Document {
  matchId: string;
  seq: number;
  innings: number;
  over: number;
  ball: number;
  batsman: string;
  bowler: string;
  runs: number;
  extras: number;
  extraType: string | null;
  isWicket: boolean;
  wicketType: string | null;
  isLegal: boolean;
  commentary: string;
  createdAt: Date;
}

const ballSchema = new Schema<IBall>(
  {
    matchId: {
      type: String,
      required: true,
      index: true,
    },
    seq: {
      type: Number,
      required: true,
    },
    innings: {
      type: Number,
      required: true,
    },
    over: {
      type: Number,
      required: true,
    },
    ball: {
      type: Number,
      required: true,
    },
    batsman: {
      type: String,
      required: true,
    },
    bowler: {
      type: String,
      required: true,
    },
    runs: {
      type: Number,
      required: true,
    },
    extras: {
      type: Number,
      default: 0,
    },
    extraType: {
      type: String,
      default: null,
    },
    isWicket: {
      type: Boolean,
      default: false,
    },
    wicketType: {
      type: String,
      default: null,
    },
    isLegal: {
      type: Boolean,
      default: true,
    },
    commentary: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

ballSchema.index(
  { matchId: 1, seq: 1 },
  { unique: true }
);

const Ball = mongoose.model<IBall>("Ball", ballSchema);

export default Ball;
