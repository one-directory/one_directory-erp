const FULL_SIDE = 2048;
const SMALL_SIDE = 640;
const JPEG_QUALITY = 0.82;

type Picture = HTMLImageElement | HTMLCanvasElement;

/** Draws a picture again so that its longer side is at most this many pixels. */
function draw(picture: Picture, width: number, height: number, longestSide: number) {
  const scale = Math.min(1, longestSide / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d')!;
  context.fillStyle = 'white'; // shows where a PNG is see-through
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const toJpeg = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (jpeg) => (jpeg ? resolve(jpeg) : reject(new Error('The picture could not be saved.'))),
      'image/jpeg',
      JPEG_QUALITY
    )
  );

/**
 * Turns a picture straight from a phone or camera into the two JPEGs the server keeps, the right
 * way up. Runs in the browser, and fails when the browser can't open the file.
 */
export async function preparePhoto(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const picture = new Image();
    picture.src = url;
    await picture.decode();
    const full = draw(picture, picture.naturalWidth, picture.naturalHeight, FULL_SIDE);
    const small = draw(full, full.width, full.height, SMALL_SIDE);
    const [fullJpeg, smallJpeg] = await Promise.all([toJpeg(full), toJpeg(small)]);
    return { full: fullJpeg, small: smallJpeg };
  } finally {
    URL.revokeObjectURL(url);
  }
}
