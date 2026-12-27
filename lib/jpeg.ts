// The only sections a JPEG needs to be shown right: JFIF, colour profile, Adobe colour, tables, scans.
const NEEDED_SECTIONS = [0xe0, 0xe2, 0xee, 0xdb, 0xc4, 0xdd, 0xda];
const SCAN = 0xda;
const END_OF_PICTURE = 0xd9;

/** Where the picture data that follows a scan's header stops: at the next section. */
function endOfScan(bytes: Uint8Array, from: number) {
  let at = from;
  while (at + 1 < bytes.length) {
    const next = bytes[at + 1];
    const isPictureData = bytes[at] !== 0xff || next === 0 || (next >= 0xd0 && next <= 0xd7);
    if (!isPictureData) break;
    at += 1;
  }
  return at;
}

/**
 * Reads the size of a JPEG and leaves out everything the camera or phone wrote into it, because
 * that can say exactly where a photo was taken. Gives null for anything that isn't a whole JPEG.
 */
export function cleanJpeg(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 4 || view.getUint16(0) !== 0xffd8) return null;

  // A JPEG is a row of sections, each with a two-byte marker and a length.
  const kept = [bytes.subarray(0, 2)];
  let size: { width: number; height: number } | null = null;
  let at = 2;
  while (at + 2 <= bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1];
    if (marker === END_OF_PICTURE) {
      // Phones can add a second picture or a video after this. It is left out too.
      kept.push(bytes.subarray(at, at + 2));
      return size && { ...size, bytes: Buffer.concat(kept) };
    }
    if (at + 9 > bytes.length) return null;

    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame) size = { height: view.getUint16(at + 5), width: view.getUint16(at + 7) };
    let end = at + 2 + view.getUint16(at + 2);
    if (marker === SCAN) end = endOfScan(bytes, end);
    if (isFrame || NEEDED_SECTIONS.includes(marker)) kept.push(bytes.subarray(at, end));
    at = end;
  }
  return null;
}
