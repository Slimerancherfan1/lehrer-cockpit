/**
 * Konfetti-Animation bei abgeschlossenen Meilensteinen, Boss-Siegen,
 * Level-Ups oder Einkäufen im Belohnungs-Shop.
 */
export function triggerSubtleConfetti(
  intensity: 'subtle' | 'celebration' | 'gold' = 'subtle'
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.inset = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '9999';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    return;
  }

  const colors =
    intensity === 'gold'
      ? ['#F59E0B', '#FBBF24', '#FDE047', '#10B981', '#FFFFFF']
      : intensity === 'celebration'
        ? ['#F59E0B', '#10B981', '#0EA5E9', '#8B5CF6', '#EC4899', '#FDE047']
        : ['#D97706', '#0284C7', '#059669', '#0D9488', '#F59E0B'];

  const count = intensity === 'subtle' ? 58 : 95;
  const particles = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: -10 - Math.random() * 140,
    vx: (Math.random() - 0.5) * (intensity === 'subtle' ? 3.2 : 5),
    vy: 2.8 + Math.random() * (intensity === 'subtle' ? 3.5 : 4.6),
    size: 5 + Math.random() * 6,
    rotation: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.16,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));

  let frame = 0;
  const maxFrames = intensity === 'subtle' ? 110 : 140;

  function render() {
    if (!ctx) return;
    frame += 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const alpha = frame > maxFrames - 30 ? (maxFrames - frame) / 30 : 1;
    ctx.globalAlpha = Math.max(0, alpha);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.rotation += p.vRot;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }

    if (frame < maxFrames) {
      requestAnimationFrame(render);
    } else {
      canvas.remove();
    }
  }

  requestAnimationFrame(render);
}
