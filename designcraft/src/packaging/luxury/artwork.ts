import { drawLayers } from "./layers";
import type { fabric as FabricTypes } from "fabric";
import type { LuxuryDesign, LuxuryFace } from "./model";
import { faceSize } from "./model";
export async function faceCanvas(
  d: LuxuryDesign,
  face: LuxuryFace,
  resolution = 1024,
) {
  const sz = faceSize(d, face),
    c = document.createElement("canvas");
  const rasterScale = Math.min(resolution / sz.w, (resolution * 2) / sz.h);
  c.width = Math.max(1, Math.round(sz.w * rasterScale));
  c.height = Math.max(1, Math.round(sz.h * rasterScale));
  const ctx = c.getContext("2d")!,
    w = c.width,
    h = c.height;
  const background = d.faces[face].background;
  ctx.fillStyle = background?.color ?? (face === "inside" ? d.lining : d.color);
  if (background?.mode === "gradient") {
    const angle = (background.angle * Math.PI) / 180,
      dx = (Math.cos(angle) * w) / 2,
      dy = (Math.sin(angle) * h) / 2;
    const gradient = ctx.createLinearGradient(
      w / 2 - dx,
      h / 2 - dy,
      w / 2 + dx,
      h / 2 + dy,
    );
    gradient.addColorStop(0, background.color);
    gradient.addColorStop(1, background.color2);
    ctx.fillStyle = gradient;
  }
  ctx.fillRect(0, 0, w, h);
  if (!background && d.finish === "wood" && face !== "inside") {
    ctx.strokeStyle = "#d4a26a";
    ctx.globalAlpha = 0.14;
    for (let x = 0; x < w; x += 5) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 8, h * 0.3, x - 10, h * 0.6, x + 2, h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  if (!background && d.pattern !== "plain") {
    ctx.save();
    ctx.strokeStyle = d.accent;
    ctx.globalAlpha = 0.2;
    ctx.lineWidth = 1.5;
    for (let y = 20; y < h; y += 75)
      for (let x = 20; x < w; x += 75) {
        ctx.beginPath();
        if (d.pattern === "lattice") {
          ctx.moveTo(x, y - 23);
          ctx.lineTo(x + 23, y);
          ctx.lineTo(x, y + 23);
          ctx.lineTo(x - 23, y);
          ctx.closePath();
        } else {
          ctx.ellipse(x, y, 12, 24, 0.6, 0, Math.PI * 2);
          ctx.moveTo(x - 18, y + 28);
          ctx.lineTo(x + 18, y - 28);
        }
        ctx.stroke();
      }
    ctx.restore();
  }
  ctx.strokeStyle = d.accent;
  ctx.lineWidth = 2;
  if (!background) ctx.strokeRect(w * 0.045, h * 0.045, w * 0.91, h * 0.91);
  const f = d.faces[face],
    x = f.x * w,
    y = f.y * h,
    s = Math.max(0.1, f.scale);
  let bottom = y;
  if (f.logo) {
    const im = new Image();
    im.src = f.logo;
    await im.decode();
    const width = w * s * 0.55,
      height = Math.min(h * 0.35, (width * im.height) / im.width);
    const realW = (height * im.width) / im.height;
    ctx.drawImage(im, x - realW / 2, y - height / 2, realW, height);
    bottom += height / 2 + (30 * w) / 1024;
  }
  ctx.fillStyle = d.accent;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${Math.max(1, Math.round((80 * s * w) / 1024))}px Georgia, serif`;
  ctx.fillText(f.brand, x, bottom, w * 0.88);
  ctx.font = `${Math.max(1, Math.round((26 * Math.max(0.5, s) * w) / 1024))}px Arial`;
  ctx.fillText(f.subtitle, x, bottom + (60 * s * w) / 1024, w * 0.88);
  await drawLayers(ctx, f.layers, w, h);
  return c;
}
export async function graphicFaceProject(d: LuxuryDesign, face: LuxuryFace) {
  const { fabric } = await import("fabric"),
    { faceSize } = await import("./model");
  const size = faceSize(d, face),
    w = (size.w * 96) / 25.4,
    h = (size.h * 96) / 25.4,
    f = d.faces[face];
  const objects: FabricTypes.Object[] = [];
  const blank = structuredClone(d);
  blank.faces[face] = {
    ...blank.faces[face],
    brand: "",
    subtitle: "",
    logo: "",
    layers: [],
  };
  const backgroundCanvas = await faceCanvas(blank, face);
  const backgroundImage = await new Promise<FabricTypes.Image>((resolve) =>
    fabric.Image.fromURL(backgroundCanvas.toDataURL(), resolve),
  );
  backgroundImage.set({
    left: 0,
    top: 0,
    scaleX: w / backgroundCanvas.width,
    scaleY: h / backgroundCanvas.height,
  });
  objects.push(backgroundImage);

  const scale = Math.max(0.1, f.scale),
    unit = w / 1024;
  let bottom = h * f.y;
  if (f.logo) {
    const im = await new Promise<FabricTypes.Image>((resolve, reject) =>
      fabric.Image.fromURL(f.logo, (i) =>
        i ? resolve(i) : reject(Error("Logo decode failed")),
      ),
    );
    const targetW = w * scale * 0.55,
      targetH = Math.min(h * 0.35, (targetW * im.height!) / im.width!);
    im.scaleToHeight(targetH);
    im.set({
      left: w * f.x - im.getScaledWidth() / 2,
      top: h * f.y - targetH / 2,
    });
    objects.push(im);
    bottom += targetH / 2 + 30 * unit;
  }
  for (const [content, y, font, size] of [
    [f.brand, bottom, "Georgia", 80 * scale * unit],
    [
      f.subtitle,
      bottom + 60 * scale * unit,
      "Arial",
      26 * Math.max(0.5, f.scale) * unit,
    ],
  ] as const) {
    const text = new fabric.Text(content, {
      left: w * f.x,
      top: y,
      originX: "center",
      originY: "center",
      fontFamily: font,
      fontSize: size,
      fill: d.accent,
    });
    if (text.getScaledWidth() > w * 0.88)
      text.scaleX = (w * 0.88) / text.getScaledWidth();
    objects.push(text);
  }
  for (const layer of f.layers ?? []) {
    let object: FabricTypes.Object;
    if (layer.type === "image") {
      const image = await new Promise<FabricTypes.Image>((resolve) =>
        fabric.Image.fromURL(layer.content, resolve),
      );
      image.set({
        scaleX: (layer.width * w) / image.width!,
        scaleY: (layer.height * h) / image.height!,
      });
      object = image;
    } else if (layer.type === "text")
      object = new fabric.Text(layer.content, {
        fontFamily: "Arial",
        fontSize: Math.max(1, layer.height * h),
        fill: layer.color,
      });
    else if (layer.type === "circle")
      object = new fabric.Ellipse({
        rx: (layer.width * w) / 2,
        ry: (layer.height * h) / 2,
        fill: layer.color,
      });
    else
      object = new fabric.Rect({
        width: layer.width * w,
        height: layer.height * h,
        fill: layer.color,
      });
    object.set({
      originX: "center",
      originY: "center",
      left: layer.x * w,
      top: layer.y * h,
      angle: layer.rotation,
      opacity: layer.opacity,
    });
    if (layer.type === "text" && object.getScaledWidth() > layer.width * w)
      object.scaleX = (layer.width * w) / object.getScaledWidth();
    objects.push(object);
  }
  const now = Date.now();
  return {
    id: "proj-luxury-" + crypto.randomUUID(),
    title: `${d.kind} — ${face} (artwork concept)`,
    width: w,
    height: h,
    category: "packaging",
    createdAt: now,
    updatedAt: now,
    canvasData: {
      version: fabric.version,
      background: face === "inside" ? d.lining : d.color,
      objects: objects.map((o, i) => ({
        ...o.toObject(),
        id: "luxury-art-" + i,
      })),
    },
  };
}
