// The baked file stores horizontal deltas of the binary16 words. Adjacent
// scanlines are highly correlated; the build packs differences *between*
// these deltas and zigzags them, leaving mostly zeros in the high byte plane.
export const lightWidth = 768;
export const lightHeight = 1024;
const count = lightWidth * lightHeight;

export function decodeLightPixels(bytes: Uint8Array) {
  if (bytes.length !== count * 2) throw new Error('Invalid lighting data length');
  const pixels = new Uint16Array(count * 4);
  let vertical = 0;
  for (let i = 0; i < count; i++) {
    const code = bytes[i]! | (bytes[count + i]! << 8);
    // Summing the signed residuals horizontally gives the vertical delta.
    vertical = (vertical + ((code >>> 1) ^ -(code & 1))) & 0xffff;
    const above = i < lightWidth ? 0 : pixels[(i - lightWidth) * 4]!;
    const value = (above + vertical) & 0xffff;
    pixels[i * 4] = pixels[i * 4 + 1] = pixels[i * 4 + 2] = value;
    pixels[i * 4 + 3] = 0x3c00; // 1.0 in binary16
  }
  return pixels;
}
