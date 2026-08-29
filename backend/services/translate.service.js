import axios from "axios";
import * as cheerio from "cheerio";

const BING_TRANSLATE_URL = "https://www.bing.com/ttranslatev3";

export async function bingTranslateWord(word, token, key) {
  try {
    const body = new URLSearchParams({
      fromLang: "en",
      to: "fa",
      tone: "Casual",
      text: word,
      token,
      key,
    });

    const { data } = await axios.post(
      `${BING_TRANSLATE_URL}?isVertical=1&IG=07EC07016BA74778A573C919346BEDD3&IID=translator.5023&SFX=1`,
      body.toString(),
      {
        timeout: 100000,
        headers: {
          accept: "*/*",
          "accept-language": "en-US,en;q=0.8",
          "content-type": "application/x-www-form-urlencoded",

          origin: "https://www.bing.com",

          referer: "https://www.bing.com/translator?to=en&setlang=fa",

          "user-agent":
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.0.0 Safari/537.36",
        },
      },
    );

    return data?.[0]?.translations?.[0]?.text?.trim() || null;
  } catch (error) {
    console.error(
      "Bing error:",
      error.response?.status,
      error.response?.data || error.message,
    );

    return null;
  }
}
export async function translateWord(word) {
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
