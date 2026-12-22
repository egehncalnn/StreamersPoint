import sharp from "sharp";
import { imageTypes } from "./profile";
export async function photo(value: FormDataEntryValue | null, width: number) {
  if (!value || typeof value === "string" || !value.size) return undefined;
  if (value.size > 2 * 1024 * 1024 || !imageTypes.includes(value.type))
    throw Error();
  const img = sharp(await value.arrayBuffer(), { limitInputPixels: 16000000 });
  const data = await img.metadata();
  if (!["png", "jpeg", "webp"].includes(data.format)) throw Error();
  return (
    "data:image/webp;base64," +
    (
      await img
        .rotate()
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer()
    ).toString("base64")
  );
}
