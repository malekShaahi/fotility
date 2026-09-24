import axios from "axios";
import * as cheerio from "cheerio";

export async function abadisTranslateWord(word) {
  try {
    const { data } = await axios.get(
      "https://abadis.ir/ajaxcmd/inlinetranslate",
      {
        timeout: 5000,
        params: {
          in: "en",
          exp: word,
        },
        headers: {
          "User-Agent":
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/149.0.0.0 Safari/537.36",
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
