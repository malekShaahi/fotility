import axios from "axios";
import * as cheerio from "cheerio";

export async function translateWord(word) {
  try {
    const { data } = await axios.get(
      "https://abadis.ir/ajaxcmd/inlinetranslate",
      {
        params: {
          in: "en",
          exp: word,
        },
        headers: {
          "User-Agent": "Mozilla/5.0",
        },
      },
    );

    const $ = cheerio.load(data);

    const translated = $(".boxMain").first().text().trim();

    return translated || null;
  } catch (error) {
    console.error("Translate error:", error.message);
    return null;
  }
}
