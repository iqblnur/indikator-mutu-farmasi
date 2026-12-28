import { SignatureStroke } from '../types/form';

/**
 * Draws a list of normalized signature strokes onto a 2D canvas context.
 * Uses quadratic curves between midpoints for smooth, natural ink lines.
 */
export function drawStrokesOnContext(
  ctx: CanvasRenderingContext2D,
  strokes: SignatureStroke[],
  width: number,
  height: number
): void {
  ctx.clearRect(0, 0, width, height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const scaleFactor = width / 400;

  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue;

    const scaledLineWidth = Math.max(1.25, stroke.width * scaleFactor);
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
    ctx.lineWidth = scaledLineWidth;

    if (stroke.points.length === 1) {
      const p = stroke.points[0];
      ctx.beginPath();
      ctx.arc(p.x * width, p.y * height, scaledLineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }

    ctx.beginPath();
    const first = stroke.points[0];
    ctx.moveTo(first.x * width, first.y * height);

    if (stroke.points.length === 2) {
      const second = stroke.points[1];
      ctx.lineTo(second.x * width, second.y * height);
      ctx.stroke();
      continue;
    }

    for (let i = 1; i < stroke.points.length - 1; i++) {
      const curr = stroke.points[i];
      const next = stroke.points[i + 1];
      const midX = ((curr.x + next.x) / 2) * width;
      const midY = ((curr.y + next.y) / 2) * height;
      ctx.quadraticCurveTo(curr.x * width, curr.y * height, midX, midY);
    }

    const last = stroke.points[stroke.points.length - 1];
    ctx.lineTo(last.x * width, last.y * height);
    ctx.stroke();
  }
}

/**
 * Renders normalized signature strokes to a high-resolution transparent PNG data URL
 * so the live preview and printed PDF look crisp at any zoom level.
 */
export function renderStrokesToDataUrl(strokes: SignatureStroke[]): string {
  if (!strokes || strokes.length === 0) return '';

  const exportWidth = 600;
  const exportHeight = 240;
  const canvas = document.createElement('canvas');
  canvas.width = exportWidth;
  canvas.height = exportHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  drawStrokesOnContext(ctx, strokes, exportWidth, exportHeight);
  return canvas.toDataURL('image/png');
}
