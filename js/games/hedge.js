// Paints a hedge maze on a canvas, in the look of the sample mazes.
import { rng } from '../rng.js';

export function paintMaze(canvas, m, cell, width, height, seed) {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const c = canvas.getContext('2d');
  c.scale(dpr, dpr);
  const r = rng(seed ^ 0x5eed);
  const edge = cell / 4;

  // Sand
  c.fillStyle = '#F5DFAB';
  c.fillRect(0, 0, width, height);
  for (let i = 0; i < m.cols * m.rows * 1.8; i++) {
    const x = r.next() * width, y = r.next() * height, size = cell * (0.35 + r.next() * 0.6);
    const g = c.createRadialGradient(x, y, 0, x, y, size);
    g.addColorStop(0, r.next() < 0.5 ? 'rgba(255,232,178,.55)' : 'rgba(218,188,132,.42)');
    g.addColorStop(1, 'rgba(240,215,160,0)');
    c.fillStyle = g;
    c.fillRect(x - size, y - size, size * 2, size * 2);
  }
  c.fillStyle = '#DCBD85';
  for (let i = 0; i < m.cols * m.rows * 2.2; i++) {
    c.beginPath();
    c.ellipse(r.next() * width, r.next() * height, cell * 0.022, cell * 0.014, 0, 0, 7);
    c.fill();
  }

  // Hedges: rows of soft round bushes along every wall
  const P = (x, y) => [edge + x * cell, edge + y * cell];
  const lines = [[0, 0, m.cols, 0], [0, m.rows, m.cols, m.rows], [0, 0, 0, m.rows], [m.cols, 0, m.cols, m.rows]];
  for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
    const open = m.open[y * m.cols + x];
    if (x < m.cols - 1 && !(open & 2)) lines.push([x + 1, y, x + 1, y + 1]);
    if (y < m.rows - 1 && !(open & 4)) lines.push([x, y + 1, x + 1, y + 1]);
  }
  const base = cell * 0.215;
  const bushes = [];
  for (const [ax, ay, bx, by] of lines) {
    const [x1, y1] = P(ax, ay), [x2, y2] = P(bx, by);
    const n = Math.round(Math.hypot(x2 - x1, y2 - y1) / (cell * 0.17));
    for (let i = 0; i <= n; i++) bushes.push([x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, base * (0.95 + r.next() * 0.1)]);
  }
  const layer = (color, dx, dy, grow) => {
    c.fillStyle = color;
    c.beginPath();
    for (const [x, y, size] of bushes) { c.moveTo(x + dx + size + grow, y + dy); c.arc(x + dx, y + dy, size + grow, 0, 7); }
    c.fill();
  };
  const u = cell / 66;
  layer('#CBAC74', 3.6 * u, 6.4 * u, 0.6 * u);
  layer('#452C20', 0.3 * u, 0.3 * u, 1.5 * u);
  layer('#4E7039', 0, 0, 0);
  layer('#6E9F50', -1.1 * u, -2.3 * u, -1.5 * u);
  c.strokeStyle = '#A9D077';
  c.lineWidth = 1.1 * u;
  c.lineCap = 'round';
  c.beginPath();
  for (const [x, y] of bushes) {
    for (let i = 0; i < 3; i++) {
      const px = x + (r.next() - 0.56) * base * 1.2, py = y + (r.next() - 0.68) * base * 1.05;
      const size = (2.2 + r.next() * 1.3) * u, turn = (r.next() - 0.5) * 0.8;
      c.moveTo(px + size * Math.cos(Math.PI * 1.08 + turn), py + size * Math.sin(Math.PI * 1.08 + turn));
      c.arc(px, py, size, Math.PI * 1.08 + turn, Math.PI * 1.9 + turn);
    }
  }
  c.stroke();
}
