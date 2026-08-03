import mongoose from "mongoose"


const playerInfoSchema = new mongoose.Schema({
  country: String,
  gender: String,
  id: Number,
  name: String,
  seopath: String,
  primaryLeagueId: Number,
  primaryLeagueName: String,
  teamLogo: {
    type: String,
    default: function () {
      return `https://images.fotmob.com/image_resources/logo/teamlogo/${this.id}.png`
    }
  }
});


export default mongoose.model("PlayerInfo", playerInfoSchema);
