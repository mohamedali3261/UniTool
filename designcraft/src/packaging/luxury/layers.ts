import type { FaceLayer } from "./model";
export async function drawLayers(
  ctx: CanvasRenderingContext2D,
  layers: FaceLayer[] = [],
  w: number,
  h: number,
) {
  for (const layer of layers) {
    let image: HTMLImageElement | undefined;
    if (layer.type === "image") {
      image = new Image();
      image.src = layer.content;
      await image.decode();
    }
    ctx.save();
    ctx.translate(layer.x * w, layer.y * h);
    ctx.rotate((layer.rotation * Math.PI) / 180);
    ctx.globalAlpha = layer.opacity;
    ctx.fillStyle = layer.color;
    const width = layer.width * w,
      height = layer.height * h;
    if (image) ctx.drawImage(image, -width / 2, -height / 2, width, height);
    else if (layer.type === "text") {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `${Math.max(1, height)}px Arial`;
      ctx.fillText(layer.content, 0, 0, Math.max(1, width));
    } else if (layer.type === "circle") {
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        Math.max(0.1, width / 2),
        Math.max(0.1, height / 2),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    } else ctx.fillRect(-width / 2, -height / 2, width, height);
    ctx.restore();
  }
}
