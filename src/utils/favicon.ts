/**
 * Smooth animated canvas favicon featuring PraiseTechzw's folded-ribbon 'P' emblem
 * with a softly orbiting luminous ring, diagonal specular sheen sweep, and live pulse dot.
 * Runs gently (~12fps) and honors prefers-reduced-motion automatically.
 */

const FAVICON_SIZE = 64;
const FRAME_INTERVAL_MS = 85;

function ensureIconLink(): HTMLLinkElement {
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"][data-animated="true"]');
  if (!link) {
    // Reuse existing icon link if present, otherwise append a new one
    link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.setAttribute('data-animated', 'true');
  }
  return link;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBrandP(ctx: CanvasRenderingContext2D, sheenPhase: number) {
  ctx.save();
  ctx.translate(32, 32);
  ctx.scale(0.82, 0.82);
  ctx.translate(-32, -32);

  // Layer 1: Vertical indigo-violet stem
  const stemGrad = ctx.createLinearGradient(16, 12, 26, 56);
  stemGrad.addColorStop(0, '#7C3AED');
  stemGrad.addColorStop(0.55, '#5B21B6');
  stemGrad.addColorStop(1, '#3B0764');
  ctx.fillStyle = stemGrad;
  ctx.beginPath();
  ctx.moveTo(16, 18);
  ctx.bezierCurveTo(16, 13, 19, 10, 24, 10);
  ctx.lineTo(27.5, 10);
  ctx.lineTo(27.5, 48);
  ctx.bezierCurveTo(27.5, 53, 23.5, 56.5, 18.5, 56.5);
  ctx.lineTo(16, 56.5);
  ctx.closePath();
  ctx.fill();

  // Layer 2: Top glossy orange folded arch
  const topGrad = ctx.createLinearGradient(15, 9, 51, 29);
  topGrad.addColorStop(0, '#C2410C');
  topGrad.addColorStop(0.45, '#EA580C');
  topGrad.addColorStop(1, '#FBBF24');
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.moveTo(16, 19.5);
  ctx.bezierCurveTo(16, 12.2, 21.4, 8.2, 28.6, 8.2);
  ctx.lineTo(36, 8.2);
  ctx.bezierCurveTo(46.8, 8.2, 53.2, 15, 53.2, 24.5);
  ctx.bezierCurveTo(53.2, 28.5, 51.8, 32, 49, 34.6);
  ctx.lineTo(43.2, 28.8);
  ctx.bezierCurveTo(44.8, 27.4, 45.8, 25.6, 45.8, 23.5);
  ctx.bezierCurveTo(45.8, 18.8, 42, 16, 35.6, 16);
  ctx.lineTo(24.5, 16);
  ctx.bezierCurveTo(20.4, 16, 17.5, 17.6, 16, 20.5);
  ctx.closePath();
  ctx.fill();

  // Layer 3: Front sweeping vibrant-violet ribbon
  const sweepGrad = ctx.createLinearGradient(14, 44, 52, 22);
  sweepGrad.addColorStop(0, '#5B21B6');
  sweepGrad.addColorStop(0.5, '#7C3AED');
  sweepGrad.addColorStop(1, '#C4B5FD');
  ctx.fillStyle = sweepGrad;
  ctx.beginPath();
  ctx.moveTo(16, 47.5);
  ctx.bezierCurveTo(16, 37.8, 22.8, 32, 32.8, 32);
  ctx.lineTo(36.2, 32);
  ctx.bezierCurveTo(43.6, 32, 48.5, 28, 49.4, 21.6);
  ctx.bezierCurveTo(51.6, 24.4, 52.8, 27.8, 52.8, 31.4);
  ctx.bezierCurveTo(52.8, 38.8, 46.8, 43.2, 37.2, 43.2);
  ctx.lineTo(26.2, 43.2);
  ctx.bezierCurveTo(21.2, 43.2, 17.6, 45.4, 16, 49.5);
  ctx.closePath();
  ctx.fill();

  // Subtle periodic diagonal specular sheen sweeping across the mark
  if (sheenPhase >= 0 && sheenPhase <= 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    const sx = -26 + sheenPhase * 116;
    const sheenGrad = ctx.createLinearGradient(sx - 10, 0, sx + 10, 64);
    sheenGrad.addColorStop(0, 'rgba(255,255,255,0)');
    sheenGrad.addColorStop(0.5, 'rgba(255,255,255,0.68)');
    sheenGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(0, 0, 64, 64);
    ctx.restore();
  }

  ctx.restore();
}

export function startAnimatedFavicon(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    return () => {};
  }

  const canvas = document.createElement('canvas');
  canvas.width = FAVICON_SIZE;
  canvas.height = FAVICON_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const link = ensureIconLink();
  let timerId: number | null = null;
  let frame = 0;

  const renderFrame = () => {
    const t = frame * 0.085;
    ctx.clearRect(0, 0, FAVICON_SIZE, FAVICON_SIZE);

    // 1. Deep royal-indigo rounded badge
    drawRoundedRect(ctx, 2, 2, 60, 60, 16);
    ctx.fillStyle = '#130E28';
    ctx.fill();

    // 2. Smoothly orbiting dual-arc luminous rim (violet + orange)
    ctx.save();
    drawRoundedRect(ctx, 2, 2, 60, 60, 16);
    ctx.clip();

    const angle = t * 0.9;
    const arcX = 32 + Math.cos(angle) * 34;
    const arcY = 32 + Math.sin(angle) * 34;
    const glow = ctx.createRadialGradient(arcX, arcY, 2, arcX, arcY, 38);
    glow.addColorStop(0, 'rgba(249, 115, 22, 0.95)');
    glow.addColorStop(0.45, 'rgba(124, 58, 237, 0.65)');
    glow.addColorStop(1, 'rgba(19, 14, 40, 0)');
    ctx.strokeStyle = glow;
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 3, 3, 58, 58, 15);
    ctx.stroke();

    // Subtle crisp inner highlight border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.2;
    drawRoundedRect(ctx, 3, 3, 58, 58, 15);
    ctx.stroke();
    ctx.restore();

    // 3. Draw the PraiseTechzw P emblem with periodic sheen sweep
    const cycle = frame % 34;
    const sheenPhase = cycle < 11 ? cycle / 10 : -1;
    drawBrandP(ctx, sheenPhase);

    // 4. Gentle breathing amber live beacon dot (top-right corner)
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
    ctx.beginPath();
    ctx.arc(52, 12, 4.2 + pulse * 1.4, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(251, 191, 36, ${0.22 + pulse * 0.25})`;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(52, 12, 3.1, 0, Math.PI * 2);
    ctx.fillStyle = '#FBBF24';
    ctx.fill();

    try {
      const dataUrl = canvas.toDataURL('image/png');
      link.type = 'image/png';
      link.href = dataUrl;
    } catch {
      // Ignore if frame blocks canvas serialization
    }

    frame += 1;
  };

  renderFrame();
  timerId = window.setInterval(() => {
    if (!document.hidden) renderFrame();
  }, FRAME_INTERVAL_MS);

  return () => {
    if (timerId !== null) window.clearInterval(timerId);
  };
}
