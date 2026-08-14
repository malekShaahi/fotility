import mongoose from "mongoose";

const gradientData = new mongoose.Schema(
  {
    deg: String,
    color1: String,
    color2: String,
    color3: String,
  },
  { _id: false },
);

const themeSchema = new mongoose.Schema({
  themeName: { type: String, unique: true, required: true },
  background: { type: String, required: true },
  surface: { type: String, required: true },
  surface2: { type: String, required: true },
  elevated: { type: String, required: true },
  border: { type: String, required: true },
  primary: { type: String, required: true },
  secondary: { type: String, required: true },
  accent: { type: String, required: true },
  highlight: { type: String, required: true },
  danger: { type: String, required: true },
  warning: { type: String, required: true },

  gradient: gradientData,
});

themeSchema.index({ themeSchema: 1, gradient: 1 }, { unique: true });

export default mongoose.model("Theme", themeSchema);
