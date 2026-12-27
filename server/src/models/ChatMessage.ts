import mongoose, { Schema, Document } from "mongoose";

export interface IChatMessage extends Document {
  matchId: string;
  userId: mongoose.Types.ObjectId;
  userName: string;
  text: string;
}

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    matchId: { type: String, required: true, index: true },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    userName: { type: String, required: true },
    text: { type: String, required: true, maxlength: 500 },
  },
  { timestamps: true }
);

export default mongoose.models.ChatMessage ||
  mongoose.model<IChatMessage>("ChatMessage", ChatMessageSchema);