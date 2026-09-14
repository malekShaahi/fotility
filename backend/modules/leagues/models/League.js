import mongoose from "mongoose";

const leagueSchema = new mongoose.Schema({
  id: {
    type: Number,
    required: true,
    unique: true,
  },
  name: {
    type: String,
    required: true,
    unique: true,
  },
  ccode: {
    type: String,
  },
});

export default mongoose.model("League", leagueSchema);
