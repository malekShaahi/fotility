import mongoose from "mongoose";

const analyticsSchema = new mongoose.Schema(
  {
    visitorId: {
      type: mongoose.Schema.Types.UUID,
      required: true,
    },
    event: {
      type: String,
      enum: ["page_view"],
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true },
);

export default mongoose.model("Analytics", analyticsSchema);
