import React, { useEffect, useRef } from 'react';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

interface Cloud {
  x: number;
  y: number;
  r: number;
  speed: number;
  alpha: number;
}

export const IntroCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 1280;
    let height = 720;
    const bgCanvas = document.createElement('canvas');
    const bgCtx = bgCanvas.getContext('2d');

    const stars = Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.55,
      r: 0.8 + Math.random() * 1.6,
      twinkle: Math.random() * Math.PI * 2,
    }));

    const rebuildBgCache = () => {
      if (!bgCtx) return;
      bgCanvas.width = width;
      bgCanvas.height = height;
      const skyGrad = bgCtx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#070b14');
      skyGrad.addColorStop(0.55, '#172030');
      skyGrad.addColorStop(0.84, '#432818');
      skyGrad.addColorStop(1, '#111827');
      bgCtx.fillStyle = skyGrad;
      bgCtx.fillRect(0, 0, width, height);

      const glow = bgCtx.createRadialGradient(
        width * 0.28,
        height * 0.78,
        10,
        width * 0.28,
        height * 0.78,
        width * 0.45
      );
      glow.addColorStop(0, 'rgba(249, 115, 22, 0.35)');
      glow.addColorStop(0.5, 'rgba(180, 83, 9, 0.14)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      bgCtx.fillStyle = glow;
      bgCtx.fillRect(0, 0, width, height);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      width = Math.max(320, Math.round(rect.width));
      height = Math.max(240, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildBgCache();
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    const clouds: Cloud[] = Array.from({ length: 8 }, (_, i) => ({
      x: (i / 8) * 1600,
      y: 70 + Math.random() * 180,
      r: 55 + Math.random() * 75,
      speed: 14 + Math.random() * 18,
      alpha: 0.08 + Math.random() * 0.09,
    }));

    const sparks: Spark[] = Array.from({ length: 14 }, () => ({
      x: Math.random() * width,
      y: height * (0.4 + Math.random() * 0.55),
      vx: -18 + Math.random() * 36,
      vy: -45 - Math.random() * 65,
      life: 1.0 + Math.random() * 1.6,
      maxLife: 2.6,
      size: 1.5 + Math.random() * 2.2,
    }));
    const smoke: Spark[] = [];
    let tankX = Math.round(width * 0.22);
    let hillOffset = 0;
    let last = 0;
    let rafId = 0;
    let smokeTimer = 0;

    const drawFrame = (now: number, force = false) => {
      if (!force && last > 0 && now - last < 30) return;
      const dt = last === 0 ? 0.016 : Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      hillOffset += dt * 24;
      tankX += dt * 62;
      if (tankX > width + 160) tankX = -160;

      smokeTimer -= dt;
      if (smokeTimer <= 0) {
        smokeTimer = 0.12;
        smoke.push({
          x: tankX - 46,
          y: height - 66,
          vx: -28 - Math.random() * 20,
          vy: -22 - Math.random() * 24,
          life: 1.2,
          maxLife: 1.2,
          size: 7 + Math.random() * 6,
        });
        if (Math.random() > 0.4) {
          sparks.push({
            x: Math.random() * width,
            y: height - 20,
            vx: -18 + Math.random() * 36,
            vy: -45 - Math.random() * 65,
            life: 1.8 + Math.random() * 1.4,
            maxLife: 3.2,
            size: 1.5 + Math.random() * 2.2,
          });
        }
      }

      // Draw cached sky & horizon glow
      ctx.drawImage(bgCanvas, 0, 0, width, height);

      // Stars
      for (const s of stars) {
        const a = 0.35 + 0.45 * Math.sin(now * 0.002 + s.twinkle);
        ctx.fillStyle = `rgba(226, 232, 240, ${a})`;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Parallax drifting smoke clouds
      for (const c of clouds) {
        c.x -= c.speed * dt;
        if (c.x < -c.r * 2) c.x = width + c.r * 2;
        ctx.fillStyle = `rgba(148, 163, 184, ${c.alpha})`;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.arc(c.x + c.r * 0.55, c.y + 8, c.r * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }

      // Parallax distant jagged hills
      ctx.fillStyle = '#151c28';
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width + 60; x += 60) {
        const y = height * 0.74 - Math.sin((x + hillOffset * 0.4) * 0.006) * 28 - Math.cos((x + hillOffset * 0.4) * 0.015) * 14;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();

      // Midground armored ridge
      ctx.fillStyle = '#1b2432';
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width + 40; x += 40) {
        const y = height * 0.83 - Math.sin((x + hillOffset) * 0.011) * 16;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();

      // Foreground ground strip
      const groundY = height - 42;
      ctx.fillStyle = '#0f141d';
      ctx.fillRect(0, groundY, width, 42);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, groundY, width, 3);

      // Update & draw tank exhaust smoke
      for (let i = smoke.length - 1; i >= 0; i--) {
        const p = smoke[i];
        p.life -= dt;
        if (p.life <= 0) {
          smoke.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const t = 1 - p.life / p.maxLife;
        ctx.fillStyle = `rgba(100, 116, 139, ${(1 - t) * 0.45})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + t * 14, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw animated tank driving across bottom
      const bob = Math.sin(now * 0.015) * 1.4;
      const ty = groundY - 24 + bob;
      ctx.save();
      ctx.translate(tankX, ty);

      // Headlight beam
      const beam = ctx.createLinearGradient(44, 4, 185, 14);
      beam.addColorStop(0, 'rgba(254, 240, 138, 0.42)');
      beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(44, 2);
      ctx.lineTo(185, -12);
      ctx.lineTo(185, 28);
      ctx.closePath();
      ctx.fill();

      // Treads
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.roundRect(-48, 8, 92, 18, 8);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Wheels
      for (let wx = -36; wx <= 32; wx += 17) {
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(wx, 17, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hull
      ctx.fillStyle = '#5a7438';
      ctx.strokeStyle = '#1a2414';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-44, 8);
      ctx.lineTo(-34, -8);
      ctx.lineTo(36, -8);
      ctx.lineTo(48, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cannon barrel
      ctx.fillStyle = '#364622';
      ctx.fillRect(14, -22, 54, 7);
      ctx.strokeRect(14, -22, 54, 7);

      // Turret
      ctx.fillStyle = '#6f8f45';
      ctx.beginPath();
      ctx.moveTo(-24, -8);
      ctx.lineTo(-16, -26);
      ctx.lineTo(18, -26);
      ctx.lineTo(26, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Turret star
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(2, -17, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life -= dt;
        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        const a = Math.min(1, sp.life / sp.maxLife);
        ctx.fillStyle = `rgba(251, 191, 36, ${a * 0.8})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      drawFrame(now, false);
    };

    drawFrame(performance.now(), true);
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
};
