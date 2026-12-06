
export class PortraitController {
  constructor() {
    this.cache = new Map();
  }

  /**
   * @param {string} sheetName
   * @returns {Promise<HTMLImageElement>}
   */
  loadSheet(sheetName) {
    if (this.cache.has(sheetName)) {
      return this.cache.get(sheetName);
    }
    const promise = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = `assets/images/general/faces/${sheetName}`;
    });
    this.cache.set(sheetName, promise);
    return promise;
  }

  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ sheet: string, index: number }} portraitSpec
   * @param {{ grayscale?: boolean, verticalShiftPx?: number }} [options]
   */
  async drawPortrait(canvas, portraitSpec, options = {}) {
    if (!canvas || !portraitSpec) return;
    const { grayscale = false, verticalShiftPx = 0 } = options;
    try {
      const img = await this.loadSheet(portraitSpec.sheet);
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cellW = 150;
      const cellH = 120;
      const col = portraitSpec.index % 2;
      const row = Math.floor(portraitSpec.index / 2);
      const sx = col * cellW;
      const sy = row * cellH;

      ctx.drawImage(
        img,
        sx,
        sy,
        cellW,
        cellH,
        0,
        verticalShiftPx,
        canvas.width,
        canvas.height
      );

      if (grayscale) {
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 20) continue;
          const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);

          d[i] = Math.min(255, Math.round(lum * 0.96));
          d[i + 1] = Math.min(255, Math.round(lum * 0.94));
          d[i + 2] = Math.min(255, Math.round(lum * 0.92));
        }
        ctx.putImageData(imgData, 0, 0);
      }
    } catch {

    }
  }
}