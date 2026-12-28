// BibTeX toggles on publication entries
document.querySelectorAll(".pub-cite").forEach((button) => {
  button.addEventListener("click", () => {
    const panel = button.closest(".pub-body").querySelector(".pub-bibtex");
    panel.hidden = !panel.hidden;
    button.setAttribute("aria-expanded", String(!panel.hidden));
  });
});

// Landing page figure: a signal diffusing over a k-nearest-neighbor graph of
// points sampled from a swiss roll. The diffusion is simulated on the graph.
(() => {
  const canvas = document.getElementById("manifold");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const N = 420;
  const K = 5;

  let seed = 11;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  const points = Array.from({ length: N }, () => {
    const t = 1.5 * Math.PI * (1 + 2 * Math.sqrt(random()) * 0.95);
    const scale = 1 / 14;
    return [t * Math.cos(t) * scale, (random() - 0.5) * 1.5, t * Math.sin(t) * scale];
  });
  const neighbors = points.map(() => new Set());
  points.forEach((p, i) => {
    points
      .map((q, j) => [(p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2, j])
      .sort((a, b) => a[0] - b[0])
      .slice(1, K + 1)
      .forEach(([, j]) => {
        neighbors[i].add(j);
        neighbors[j].add(i);
      });
  });
  const edges = [];
  neighbors.forEach((set, i) => set.forEach((j) => i < j && edges.push([i, j])));

  let signal;
  let steps;
  const reseed = () => {
    signal = new Float32Array(N);
    signal[Math.floor(random() * N)] = 1;
    steps = 0;
  };
  const diffuse = () => {
    const next = new Float32Array(N);
    neighbors.forEach((set, i) => {
      let sum = 0;
      set.forEach((j) => (sum += signal[j]));
      next[i] = 0.5 * signal[i] + (0.5 * sum) / set.size;
    });
    signal = next;
    if (++steps > 420) reseed();
  };

  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const color = (v, dark) => {
    const stops = dark
      ? [
          [70, 84, 80],
          [72, 170, 130],
          [250, 214, 110],
        ]
      : [
          [196, 206, 201],
          [28, 122, 88],
          [232, 158, 28],
        ];
    return v < 0.5 ? mix(stops[0], stops[1], v * 2) : mix(stops[1], stops[2], v * 2 - 1);
  };

  let angle = 0.5;
  const draw = () => {
    const size = canvas.clientWidth;
    const ratio = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(size * ratio)) canvas.width = canvas.height = Math.round(size * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    const [c, s, tilt] = [Math.cos(angle), Math.sin(angle), 0.95];
    const projected = points.map(([x, y, z]) => {
      const rx = x * Math.cos(0.4) - y * Math.sin(0.4) * s * 0.4;
      const px = rx * c + y * s;
      const depth = -rx * s + y * c;
      return [size / 2 + px * size * 0.42, size / 2 - (z * tilt + depth * 0.32) * size * 0.42, depth];
    });
    const peak = Math.max(...signal);
    const value = signal.map((v) => Math.pow(v / peak, 0.45));

    ctx.lineWidth = 0.7;
    edges.forEach(([i, j]) => {
      const v = (value[i] + value[j]) / 2;
      ctx.strokeStyle = `rgba(${color(v, dark).join(",")},${0.35 + 0.4 * v})`;
      ctx.beginPath();
      ctx.moveTo(projected[i][0], projected[i][1]);
      ctx.lineTo(projected[j][0], projected[j][1]);
      ctx.stroke();
    });
    projected
      .map((p, i) => [p, i])
      .sort((a, b) => b[0][2] - a[0][2])
      .forEach(([p, i]) => {
        ctx.fillStyle = `rgb(${color(value[i], dark).join(",")})`;
        ctx.beginPath();
        ctx.arc(p[0], p[1], 1.6 + 1.6 * value[i], 0, 2 * Math.PI);
        ctx.fill();
      });
  };

  reseed();
  for (let i = 0; i < 60; i++) diffuse();
  draw();
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.addEventListener("resize", draw);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let visible = true;
  new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(canvas);
  let last = 0;
  const frame = (now) => {
    if (visible && now - last > 33) {
      last = now;
      angle = 0.5 + 0.35 * Math.sin(now / 5000);
      diffuse();
      draw();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
