export async function dominantColor(blob: Blob): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(blob);
    const size = 24;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return null;

    context.drawImage(bitmap, 0, 0, size, size);
    bitmap.close();

    const { data } = context.getImageData(0, 0, size, size);
    let r = 0;
    let g = 0;
    let b = 0;
    let total = 0;

    for (let i = 0; i < data.length; i += 4) {
      const max = Math.max(data[i], data[i + 1], data[i + 2]);
      const min = Math.min(data[i], data[i + 1], data[i + 2]);
      const saturation = max === 0 ? 0 : (max - min) / max;
      const lightness = (max + min) / 510;
      const weight = 0.05 + saturation * saturation * (1 - Math.abs(lightness - 0.5));
      r += data[i] * weight;
      g += data[i + 1] * weight;
      b += data[i + 2] * weight;
      total += weight;
    }

    if (total === 0) return null;
    r /= total;
    g /= total;
    b /= total;

    const peak = Math.max(r, g, b);
    const lift = peak > 0 && peak < 140 ? 140 / peak : 1;
    const hex = (v: number) =>
      Math.min(255, Math.round(v * lift)).toString(16).padStart(2, "0");

    return `#${hex(r)}${hex(g)}${hex(b)}`;
  } catch {
    return null;
  }
}