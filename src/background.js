let initialized = false;

export function initBackground() {
  if (initialized) return;
  initialized = true;

  const canvas = document.getElementById('flow');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W = innerWidth, H = innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    W = innerWidth; H = innerHeight;
    canvas.width  = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width  = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);
  }
  resize();
  addEventListener('resize', resize);

  const N = 120;
  const parts = [];
  for (let i = 0; i < N; i++) {
    parts.push({
      x: Math.random() * W,
      y: Math.random() * H,
      life: Math.random() * 300,
      max: 200 + Math.random() * 250,
      hue: 35 + Math.random() * 50,
    });
  }

  function flowAngle(x, y, t) {
    return (
      Math.sin(x * 0.0028 + t * 0.00009) +
      Math.cos(y * 0.0036 + t * 0.00007) +
      Math.sin((x + y) * 0.0018 + t * 0.00012)
    ) * Math.PI;
  }

  let last = 0;
  function tick(t) {
    if (t - last < 33) { requestAnimationFrame(tick); return; }
    last = t;
    ctx.fillStyle = 'oklch(0.16 0.035 250 / 0.04)';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const a = flowAngle(p.x, p.y, t);
      p.x += Math.cos(a) * 0.55;
      p.y += Math.sin(a) * 0.55;
      p.life++;
      if (p.life > p.max || p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) {
        p.x = Math.random() * W;
        p.y = Math.random() * H;
        p.life = 0;
        p.max = 200 + Math.random() * 250;
        p.hue = 35 + Math.random() * 50;
      }
      const alpha = Math.min(p.life / 40, 1) * Math.min((p.max - p.life) / 60, 1);
      ctx.fillStyle = `oklch(0.75 0.16 ${p.hue.toFixed(0)} / ${(alpha * 0.55).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
