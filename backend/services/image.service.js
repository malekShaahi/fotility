import sharp from "sharp";
import path from "path";
import fs from "fs/promises";

const UPLOADS_DIR = "/uploads";

export const processAvatar = async (file, userId) => {
  // create unique file name
  const fileName = `${userId}.webp`;
  // difine file path for save images
  const avatarsDir = path.join(UPLOADS_DIR, "avatars");
  const outputPath = path.join(avatarsDir, fileName);
  // craete folder if not exsists
  await fs.mkdir(avatarsDir, {
    recursive: true,
  });

  // config shrp

  await sharp(file.buffer)
    .rotate()
    .resize({ width: 400, height: 400, fit: "cover" })
    .webp({ quality: 80 })
    .toFile(outPutPatch);

  return {
    filename: `avatars/${fileName}`,
  };
};
