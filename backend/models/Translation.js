import mongoose from "mongoose";

const translateSchema = new mongoose.Schema({
  externalId: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
  },
  original: { type: String, required: true },
  language: { type: String, default: "fa" },
  type: {
    type: String,
    required: true,
    enum: ["team", "league", "player"],
  },
  translated: { type: String },
});

translateSchema.index(
  { original: 1, translated: 1, type: 1 },
  { unique: true },
);

export default mongoose.model("Translation", translateSchema);
