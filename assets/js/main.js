// ---------- nav background after leaving the hero ----------
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > window.innerHeight * 0.75);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ---------- reveal on scroll ----------
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.reveal').forEach((el, i) => {
  el.style.transitionDelay = `${(i % 4) * 60}ms`;
  io.observe(el);
});

// ---------- publication filters ----------
document.querySelectorAll('.filters button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filters button').forEach((b) => b.classList.toggle('active', b === btn));
    const f = btn.dataset.filter;
    document.querySelectorAll('.pub-card').forEach((p) => {
      const show = f === 'all' || p.dataset.tags.split(' ').includes(f);
      p.classList.toggle('hidden', !show);
      if (show) p.classList.add('in');
    });
  });
});

// ---------- rotating diamond lattice with glowing color centers ----------
(() => {
  const canvas = document.getElementById('lattice');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // diamond cubic: FCC + (1/4,1/4,1/4) basis
  const N = 3;
  const fcc = [[0, 0, 0], [0, .5, .5], [.5, 0, .5], [.5, .5, 0]];
  const atoms = [];
  for (let i = -1; i <= N; i++) for (let j = -1; j <= N; j++) for (let k = -1; k <= N; k++)
    for (const b of fcc) for (const s of [0, .25]) {
      const p = [i + b[0] + s, j + b[1] + s, k + b[2] + s];
      if (p.every((c) => c >= -1e-6 && c <= N + 1e-6)) atoms.push(p.map((c) => c - N / 2));
    }
  const bonds = [];
  const bl = Math.sqrt(3) / 4;
  for (let a = 0; a < atoms.length; a++) for (let b = a + 1; b < atoms.length; b++) {
    const d = Math.hypot(atoms[a][0] - atoms[b][0], atoms[a][1] - atoms[b][1], atoms[a][2] - atoms[b][2]);
    if (Math.abs(d - bl) < 1e-3) bonds.push([a, b]);
  }
  // pick a few sites as emitting color centers
  const near = (t) => atoms.reduce((best, p, i) =>
    Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]) < Math.hypot(atoms[best][0] - t[0], atoms[best][1] - t[1], atoms[best][2] - t[2]) ? i : best, 0);
  const centers = [
    { i: near([0.2, 0.3, 0.1]), rgb: [255, 90, 120], phase: 0 },      // red (NV-like)
    { i: near([-0.9, -0.5, 0.8]), rgb: [110, 170, 255], phase: 2.1 }, // blue
    { i: near([0.9, -0.8, -0.6]), rgb: [255, 210, 110], phase: 4.2 }, // amber
    { i: near([-0.6, 1.0, -0.9]), rgb: [170, 140, 255], phase: 1.2 }, // violet
  ];
  const centerSet = new Map(centers.map((c) => [c.i, c]));

  let W = 0, H = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  window.addEventListener('resize', resize);
  resize();

  let mx = 0, my = 0;
  window.addEventListener('pointermove', (e) => { mx = e.clientX / W - .5; my = e.clientY / H - .5; }, { passive: true });

  const draw = (t) => {
    ctx.clearRect(0, 0, W, H);
    const wide = W > 900;
    const cx = wide ? W * 0.74 : W * 0.5;
    const cy = H * (wide ? 0.5 : 0.62);
    const scale = Math.min(W, H) * (wide ? 0.2 : 0.22);
    const ay = t * 0.00012 + mx * 0.6;
    const ax = 0.55 + my * 0.4;
    const cyA = Math.cos(ay), syA = Math.sin(ay), cxA = Math.cos(ax), sxA = Math.sin(ax);
    const D = 6.5;
    const proj = atoms.map(([x, y, z]) => {
      const x1 = x * cyA + z * syA, z1 = -x * syA + z * cyA;
      const y2 = y * cxA - z1 * sxA, z2 = y * sxA + z1 * cxA;
      const f = D / (D + z2);
      return [cx + x1 * scale * f, cy + y2 * scale * f, z2, f];
    });
    const alphaBase = wide ? 1 : 0.55;

    ctx.lineWidth = 1;
    for (const [a, b] of bonds) {
      const pa = proj[a], pb = proj[b];
      const depth = ((pa[2] + pb[2]) / 2 + 2.6) / 5.2; // 0 front .. 1 back
      ctx.strokeStyle = `rgba(150,190,255,${(0.32 - depth * 0.24) * alphaBase})`;
      ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
    }
    const order = proj.map((p, i) => i).sort((a, b) => proj[b][2] - proj[a][2]);
    for (const i of order) {
      const [x, y, z, f] = proj[i];
      const depth = (z + 2.6) / 5.2;
      const c = centerSet.get(i);
      if (c) {
        const pulse = 0.55 + 0.45 * Math.sin(t * 0.0018 + c.phase);
        const r = (26 + 18 * pulse) * f;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        const [R, G, B] = c.rgb;
        g.addColorStop(0, `rgba(${R},${G},${B},${0.95 * alphaBase})`);
        g.addColorStop(0.25, `rgba(${R},${G},${B},${0.45 * pulse * alphaBase})`);
        g.addColorStop(1, `rgba(${R},${G},${B},0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${alphaBase})`;
        ctx.beginPath(); ctx.arc(x, y, 3.2 * f, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = `rgba(200,220,255,${(0.85 - depth * 0.6) * alphaBase})`;
        ctx.beginPath(); ctx.arc(x, y, 2.4 * f, 0, Math.PI * 2); ctx.fill();
      }
    }
  };

  if (reduce) { draw(0); window.addEventListener('resize', () => draw(0)); return; }
  let visible = true, raf = 0;
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(loop);
  }).observe(canvas);
  function loop(t) {
    raf = 0;
    if (!visible) return;
    draw(t);
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
})();
