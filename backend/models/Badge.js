import mongoose from "mongoose";

const badgeSchema = new mongoose.Schema(
  {
    name: {
      required: true,
      unique: true,
      maxLenth: [3, "must be 3 characters"],
    },
    price: {
      type: Number,
      required: true,
      min: [0, "The price must be greater than zero."],
      max: [100000, "The price cannot exceed 10,000."],
    },
  },
  { timestamps: true },
);

export default mongoose.model("Badge", badgeSchema);
