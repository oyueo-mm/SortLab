import { ART_BY_ID } from './art-presets.js';
import { SortImageAsset } from './image-sort.js';
import { prefs, save } from './store.js';

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_PIXELS = 40_000_000;

/** The picture image sorting takes apart. One at a time, shared by every view. */
export const picture = { asset: null };
let request = 0;

/** Resolves true when the picture changed, false when a newer choice replaced this one. */
export async function choosePicture(theme) {
  const mine = ++request;
  const asset = ART_BY_ID[theme]
    ? await SortImageAsset.preset(theme)
    : SortImageAsset.sample(theme);
  if (mine !== request) return false;
  picture.asset = asset;
  prefs.imageTheme = theme;
  save();
  return true;
}

export async function choosePictureFile(file) {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type))
    throw new Error('PNG, JPG, WEBP, GIF 파일만 쓸 수 있습니다.');
  if (file.size > MAX_BYTES) throw new Error('10MB 이하의 이미지를 골라 주세요.');
  const mine = ++request;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode().catch(() => {
      throw new Error('이미지를 열지 못했습니다. 다른 파일을 골라 주세요.');
    });
    if (image.naturalWidth * image.naturalHeight > MAX_PIXELS)
      throw new Error('4,000만 픽셀 이하의 이미지를 골라 주세요.');
    if (mine !== request) return false;
    picture.asset = SortImageAsset.fromImage(image, file.name.slice(0, 50));
    prefs.imageTheme = 'upload';
    return true;
  } finally {
    URL.revokeObjectURL(url);
  }
}
