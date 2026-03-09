/**
 * CAD-style blueprint SVG generator.
 * Draws in viewBox coordinates so strokes and text stay readable at reduced display size.
 */

const CANVAS_W = 960;
const CANVAS_H = 800;
const MARGIN_LOG = 120;
const OUTER_WALL_STROKE = 18;
const INNER_WALL_STROKE = 10;
const DIM_STROKE = 4;
const FONT_SIZE_LABEL = 32;     // room names – sized to fit in rooms
const FONT_SIZE_LABEL_TIGHT = 20; // shallow rooms (two lines)
const FONT_SIZE_DIM = 22;        // dimension text
const FONT_SIZE_DIM_TIGHT = 14;  // shallow rooms (two lines)
const FONT_SIZE_SINGLE_LINE = 14; // very shallow: one line "ROOM W×H mm"
const FONT_SIZE_TITLE = 18;      // title block & legend
const FONT_FAMILY = 'Arial, sans-serif';
const DOOR_OPENING_MM = 900;
const WINDOW_WIDTH_MM = 1200;
const DIM_OFFSET_LOG = 80;
const TITLE_BLOCK_WIDTH_LOG = 280;
const TITLE_BLOCK_HEIGHT_LOG = 100;
const TITLE_BLOCK_OFFSET_LOG = 265; // clear gap below bottom dim line + all dim text
const LEGEND_WIDTH_LOG = 170;
const LEGEND_HEIGHT_LOG = 195;
const LEGEND_ROW = 36; // vertical spacing between symbol+label rows
const SCALE_TEXT = '1:100';
const BUILDING_WIDTH_LOG = 1000;

function esc(s) {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sqftToSqm(sqft) {
  return (sqft * 0.092903).toFixed(1);
}

function dimensionLine(x1, y1, x2, y2, valueMm, isHorizontal, vb, s, svg) {
  const tickLen = s(24);
  const textOffset = s(36);
  if (isHorizontal) {
    const wallY = y1;
    const y = wallY === 0 ? vb(0, wallY - 80).y : vb(0, wallY + 80).y;
    const xMin = Math.min(vb(x1, 0).x, vb(x2, 0).x);
    const xMax = Math.max(vb(x1, 0).x, vb(x2, 0).x);
    svg.push(`<line x1="${xMin}" y1="${y}" x2="${xMax}" y2="${y}" stroke="#000" stroke-width="${DIM_STROKE}"/>`);
    const tickDir = y < vb(0, wallY).y ? 1 : -1;
    svg.push(`<line x1="${xMin}" y1="${y}" x2="${xMin}" y2="${y + tickLen * tickDir}" stroke="#000" stroke-width="${DIM_STROKE}"/>`);
    svg.push(`<line x1="${xMax}" y1="${y}" x2="${xMax}" y2="${y + tickLen * tickDir}" stroke="#000" stroke-width="${DIM_STROKE}"/>`);
    svg.push(`<text x="${(xMin + xMax) / 2}" y="${y - textOffset * tickDir}" text-anchor="middle" font-size="${FONT_SIZE_DIM}" font-family="${FONT_FAMILY}" fill="#000">${valueMm} mm</text>`);
  } else {
    const wallX = x1;
    const x = wallX === 0 ? vb(wallX - 80, 0).x : vb(wallX + 80, 0).x;
    const yMin = Math.min(vb(0, y1).y, vb(0, y2).y);
    const yMax = Math.max(vb(0, y1).y, vb(0, y2).y);
    const tickDir = x < vb(wallX, 0).x ? 1 : -1;
    svg.push(`<line x1="${x}" y1="${yMin}" x2="${x}" y2="${yMax}" stroke="#000" stroke-width="${DIM_STROKE}"/>`);
    svg.push(`<line x1="${x}" y1="${yMin}" x2="${x + tickLen * tickDir}" y2="${yMin}" stroke="#000" stroke-width="${DIM_STROKE}"/>`);
    svg.push(`<line x1="${x}" y1="${yMax}" x2="${x + tickLen * tickDir}" y2="${yMax}" stroke="#000" stroke-width="${DIM_STROKE}"/>`);
    const tx = x + textOffset * tickDir;
    const ty = (yMin + yMax) / 2;
    svg.push(`<text x="${tx}" y="${ty}" text-anchor="middle" font-size="${FONT_SIZE_DIM}" font-family="${FONT_FAMILY}" fill="#000" transform="rotate(-90, ${tx}, ${ty})">${valueMm} mm</text>`);
  }
}

function segmentDim(x1, x2, y, valueMm, above, vb, s, svg) {
  const tickLen = s(16);
  const textOffset = s(26);
  const dir = above ? -1 : 1;
  const x1v = vb(x1, 0).x;
  const x2v = vb(x2, 0).x;
  const yv = vb(0, y).y;
  svg.push(`<line x1="${x1v}" y1="${yv}" x2="${x2v}" y2="${yv}" stroke="#000" stroke-width="${DIM_STROKE}"/>`);
  svg.push(`<line x1="${x1v}" y1="${yv}" x2="${x1v}" y2="${yv + tickLen * dir}" stroke="#000" stroke-width="${DIM_STROKE}"/>`);
  svg.push(`<line x1="${x2v}" y1="${yv}" x2="${x2v}" y2="${yv + tickLen * dir}" stroke="#000" stroke-width="${DIM_STROKE}"/>`);
  svg.push(`<text x="${(x1v + x2v) / 2}" y="${yv + (textOffset + tickLen) * dir}" text-anchor="middle" font-size="${FONT_SIZE_DIM}" font-family="${FONT_FAMILY}" fill="#000">${valueMm} mm</text>`);
}

function doorSymbol(cx, cy, orientation, rLog, strokeW, vb, s, svg) {
  const r = s(rLog);
  const c = vb(cx, cy);
  let path;
  if (orientation === 'S') path = `M ${c.x - r} ${c.y} A ${r} ${r} 0 0 1 ${c.x + r} ${c.y}`;
  else if (orientation === 'N') path = `M ${c.x + r} ${c.y} A ${r} ${r} 0 0 1 ${c.x - r} ${c.y}`;
  else if (orientation === 'E') path = `M ${c.x} ${c.y + r} A ${r} ${r} 0 0 1 ${c.x} ${c.y - r}`;
  else path = `M ${c.x} ${c.y - r} A ${r} ${r} 0 0 1 ${c.x} ${c.y + r}`;
  svg.push(`<path d="${path}" fill="none" stroke="#000" stroke-width="${strokeW}"/>`);
  const leafDx = orientation === 'E' ? r : orientation === 'W' ? -r : 0;
  const leafDy = orientation === 'S' ? r : orientation === 'N' ? -r : 0;
  svg.push(`<line x1="${c.x}" y1="${c.y}" x2="${c.x + leafDx}" y2="${c.y + leafDy}" stroke="#000" stroke-width="${strokeW}"/>`);
}

function windowSymbol(x1, y1, x2, y2, strokeW, vb, s, svg) {
  const p1 = vb(x1, y1);
  const p2 = vb(x2, y2);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const off = s(8);
  const nx = (-dy / len) * off;
  const ny = (dx / len) * off;
  svg.push(`<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" stroke="#000" stroke-width="${strokeW}"/>`);
  svg.push(`<line x1="${p1.x + nx}" y1="${p1.y + ny}" x2="${p2.x + nx}" y2="${p2.y + ny}" stroke="#000" stroke-width="${strokeW * 0.8}"/>`);
  svg.push(`<line x1="${p1.x + nx * 2}" y1="${p1.y + ny * 2}" x2="${p2.x + nx * 2}" y2="${p2.y + ny * 2}" stroke="#000" stroke-width="${strokeW * 0.8}"/>`);
}

function getWalls(rooms, building) {
  const W = building.width;
  const H = building.height;
  const tol = 0.5;
  const onBoundary = (x1, y1, x2, y2) =>
    (Math.abs(x1) < tol && Math.abs(x2) < tol) ||
    (Math.abs(y1) < tol && Math.abs(y2) < tol) ||
    (Math.abs(x1 - W) < tol && Math.abs(x2 - W) < tol) ||
    (Math.abs(y1 - H) < tol && Math.abs(y2 - H) < tol);
  const key = (a, b, c, d) => [a, b, c, d].map(v => Math.round(v)).join(',');
  const seen = new Set();
  const internal = [];
  for (const r of rooms) {
    const { x, y, width, height } = r;
    const edges = [
      [x, y, x + width, y],
      [x + width, y, x + width, y + height],
      [x + width, y + height, x, y + height],
      [x, y + height, x, y],
    ];
    for (const [x1, y1, x2, y2] of edges) {
      const k = key(x1, y1, x2, y2);
      if (seen.has(k)) continue;
      seen.add(k);
      if (!onBoundary(x1, y1, x2, y2)) internal.push({ x1, y1, x2, y2 });
    }
  }
  return internal;
}

export function generateBlueprintSVG(layout) {
  const { building, rooms, city } = layout;
  const W = building.width;
  const H = building.height;
  const S = BUILDING_WIDTH_LOG / W;
  const HLog = H * S;
  const ox = MARGIN_LOG;
  const oy = MARGIN_LOG;
  const contentW = ox + BUILDING_WIDTH_LOG + 30 + LEGEND_WIDTH_LOG;
  const contentH = oy + HLog + TITLE_BLOCK_OFFSET_LOG + TITLE_BLOCK_HEIGHT_LOG;
  const scale = Math.min(CANVAS_W / contentW, CANVAS_H / contentH);

  const vb = (x, y) => ({ x: (ox + x) * scale, y: (oy + y) * scale });
  const s = (l) => l * scale;

  const svg = [];
  svg.push('<?xml version="1.0" encoding="UTF-8"?>');
  svg.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CANVAS_W} ${CANVAS_H}" width="${CANVAS_W}" height="${CANVAS_H}">`);
  svg.push(`<defs><style>line,path,rect{stroke:#000;fill:none}rect.wallFill{fill:#fff}text{fill:#000;font-family:${FONT_FAMILY};stroke:none}</style></defs>`);

  const wLog = BUILDING_WIDTH_LOG;
  const hLog = HLog;

  dimensionLine(0, 0, wLog, 0, W, true, vb, s, svg);
  dimensionLine(0, hLog, wLog, hLog, W, true, vb, s, svg);
  dimensionLine(0, 0, 0, hLog, H, false, vb, s, svg);
  dimensionLine(wLog, 0, wLog, hLog, H, false, vb, s, svg);

  const bottomRooms = rooms.filter(r => r.y + r.height >= H - 0.5).sort((a, b) => a.x - b.x);
  const bottomY = hLog + DIM_OFFSET_LOG;
  let segX = 0;
  for (const r of bottomRooms) {
    if (r.width > 0) {
      const x1 = segX;
      const x2 = segX + r.width * S;
      segmentDim(x1, x2, bottomY, r.width, false, vb, s, svg);
      segX = x2;
    }
  }

  const r0 = vb(0, 0);
  const rw = s(wLog);
  const rh = s(hLog);
  svg.push(`<rect x="${r0.x}" y="${r0.y}" width="${rw}" height="${rh}" stroke="#000" stroke-width="${OUTER_WALL_STROKE}" fill="none"/>`);

  const internalWalls = getWalls(rooms, building);
  for (const seg of internalWalls) {
    const x1Log = (seg.x1 / W) * wLog;
    const y1Log = (seg.y1 / H) * hLog;
    const x2Log = (seg.x2 / W) * wLog;
    const y2Log = (seg.y2 / H) * hLog;
    const a = vb(x1Log, y1Log);
    const b = vb(x2Log, y2Log);
    svg.push(`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#000" stroke-width="${INNER_WALL_STROKE}"/>`);
  }

  const winWmm = Math.min(1200, W / 4, H / 4);
  const winWLog = winWmm * S;
  const winStep = (winWmm + 800) * S;
  for (let x = winWLog; x < wLog - winWLog; x += winStep) {
    windowSymbol(x, 0, x + winWLog, 0, INNER_WALL_STROKE, vb, s, svg);
  }
  for (let x = winWLog; x < wLog - winWLog; x += winStep) {
    windowSymbol(x, hLog, x + winWLog, hLog, INNER_WALL_STROKE, vb, s, svg);
  }
  for (let y = winWLog; y < hLog - winWLog; y += winStep) {
    windowSymbol(0, y, 0, y + winWLog, INNER_WALL_STROKE, vb, s, svg);
  }
  for (let y = winWLog; y < hLog - winWLog; y += winStep) {
    windowSymbol(wLog, y, wLog, y + winWLog, INNER_WALL_STROKE, vb, s, svg);
  }

  const doorRLog = (DOOR_OPENING_MM / 2) * S;
  for (const seg of internalWalls) {
    const mx = (seg.x1 + seg.x2) / 2;
    const my = (seg.y1 + seg.y2) / 2;
    const mxLog = (mx / W) * wLog;
    const myLog = (my / H) * hLog;
    const dx = seg.x2 - seg.x1;
    const dy = seg.y2 - seg.y1;
    let ori = 'S';
    if (Math.abs(dx) > Math.abs(dy)) ori = dy >= 0 ? 'S' : 'N';
    else ori = dx >= 0 ? 'E' : 'W';
    doorSymbol(mxLog, myLog, ori, doorRLog, INNER_WALL_STROKE, vb, s, svg);
  }

  for (const r of rooms) {
    const cx = (r.x + r.width / 2) * S;
    const cy = (r.y + r.height / 2) * S;
    const veryShallow = r.height < 3000; // single line to avoid wall clip
    const tight = r.height < 3600 && !veryShallow;
    const c = vb(cx, cy);
    if (veryShallow) {
      // Single line to avoid any wall overlap: "KITCHEN 3800×2900 mm"
      svg.push(`<text x="${c.x}" y="${c.y}" text-anchor="middle" dominant-baseline="middle" font-size="${FONT_SIZE_SINGLE_LINE}" font-family="${FONT_FAMILY}" fill="#000" font-weight="700">${esc(r.label)} ${r.width}×${r.height} mm</text>`);
    } else if (tight) {
      // Shallow but two lines: shift block up so dim text clears bottom wall
      const shiftUp = r.height * S * 0.22; // 22% of room height
      const textCenterY = cy - shiftUp;
      const ct = vb(cx, textCenterY);
      const labelOffset = s(0);
      const dimOffset = s(5);
      svg.push(`<text x="${ct.x}" y="${ct.y - labelOffset}" text-anchor="middle" dominant-baseline="middle" font-size="${FONT_SIZE_LABEL_TIGHT}" font-family="${FONT_FAMILY}" fill="#000" font-weight="700">${esc(r.label)}</text>`);
      svg.push(`<text x="${ct.x}" y="${ct.y + dimOffset}" text-anchor="middle" dominant-baseline="middle" font-size="${FONT_SIZE_DIM_TIGHT}" font-family="${FONT_FAMILY}" fill="#000">${r.width}×${r.height} mm</text>`);
    } else {
      const labelOffset = s(8);
      const dimOffset = s(14);
      svg.push(`<text x="${c.x}" y="${c.y - labelOffset}" text-anchor="middle" dominant-baseline="middle" font-size="${FONT_SIZE_LABEL}" font-family="${FONT_FAMILY}" fill="#000" font-weight="700">${esc(r.label)}</text>`);
      svg.push(`<text x="${c.x}" y="${c.y + dimOffset}" text-anchor="middle" dominant-baseline="middle" font-size="${FONT_SIZE_DIM}" font-family="${FONT_FAMILY}" fill="#000">${r.width}×${r.height} mm</text>`);
    }
  }

  const tx = vb(wLog - TITLE_BLOCK_WIDTH_LOG, hLog + TITLE_BLOCK_OFFSET_LOG);
  const tw = s(TITLE_BLOCK_WIDTH_LOG);
  const th = s(TITLE_BLOCK_HEIGHT_LOG);
  svg.push(`<rect x="${tx.x}" y="${tx.y}" width="${tw}" height="${th}" fill="#fff" stroke="#000" stroke-width="3"/>`);
  const rowH = 22;
  const titleValueX = 78; // space for "Project:" / "Location:" etc. so values don't overlap
  svg.push(`<text x="${tx.x + 10}" y="${tx.y + 16}" font-size="${FONT_SIZE_TITLE}" font-family="${FONT_FAMILY}" fill="#000" font-weight="700">Project:</text><text x="${tx.x + titleValueX}" y="${tx.y + 16}" font-size="${FONT_SIZE_TITLE}" font-family="${FONT_FAMILY}" fill="#000">Single Floor Apartment</text>`);
  svg.push(`<text x="${tx.x + 10}" y="${tx.y + 16 + rowH}" font-size="${FONT_SIZE_TITLE}" font-family="${FONT_FAMILY}" fill="#000" font-weight="700">Location:</text><text x="${tx.x + titleValueX}" y="${tx.y + 16 + rowH}" font-size="${FONT_SIZE_TITLE}" font-family="${FONT_FAMILY}" fill="#000">${esc(city)}</text>`);
  svg.push(`<text x="${tx.x + 10}" y="${tx.y + 16 + rowH*2}" font-size="${FONT_SIZE_TITLE}" font-family="${FONT_FAMILY}" fill="#000" font-weight="700">Total:</text><text x="${tx.x + titleValueX}" y="${tx.y + 16 + rowH*2}" font-size="${FONT_SIZE_TITLE}" font-family="${FONT_FAMILY}" fill="#000">${layout.total_area_sqft} sq. ft. / ${sqftToSqm(layout.total_area_sqft)} sq. m.</text>`);
  svg.push(`<text x="${tx.x + 10}" y="${tx.y + 16 + rowH*3}" font-size="${FONT_SIZE_TITLE}" font-family="${FONT_FAMILY}" fill="#000" font-weight="700">Scale:</text><text x="${tx.x + titleValueX}" y="${tx.y + 16 + rowH*3}" font-size="${FONT_SIZE_TITLE}" font-family="${FONT_FAMILY}" fill="#000">${SCALE_TEXT}</text>`);

  const lx = vb(wLog + 30, 20);
  const lw = s(LEGEND_WIDTH_LOG);
  const lh = s(LEGEND_HEIGHT_LOG);
  const ly0 = 20;
  const symH = 22; // gap from symbol to label text
  svg.push(`<rect x="${lx.x}" y="${lx.y}" width="${lw}" height="${lh}" fill="#fff" stroke="#000" stroke-width="3"/>`);
  svg.push(`<text x="${lx.x + lw/2}" y="${lx.y + 16}" text-anchor="middle" font-size="${FONT_SIZE_TITLE}" font-family="${FONT_FAMILY}" fill="#000" font-weight="700">LEGEND</text>`);
  doorSymbol(wLog + 30 + LEGEND_WIDTH_LOG/2, ly0 + LEGEND_ROW, 'E', 20, INNER_WALL_STROKE, vb, s, svg);
  svg.push(`<text x="${lx.x + lw/2}" y="${lx.y + 16 + LEGEND_ROW + symH}" text-anchor="middle" font-size="${FONT_SIZE_TITLE}" font-family="${FONT_FAMILY}" fill="#000">Door</text>`);
  const row2 = ly0 + LEGEND_ROW * 2 + symH;
  windowSymbol(wLog + 30 + 25, row2, wLog + 30 + 75, row2, INNER_WALL_STROKE, vb, s, svg);
  svg.push(`<text x="${lx.x + lw/2}" y="${lx.y + 16 + LEGEND_ROW * 2 + symH * 2}" text-anchor="middle" font-size="${FONT_SIZE_TITLE}" font-family="${FONT_FAMILY}" fill="#000">Window</text>`);
  const row3 = ly0 + LEGEND_ROW * 3 + symH * 2;
  const w1 = vb(wLog + 30 + 25, row3);
  const w2 = vb(wLog + 30 + 75, row3);
  svg.push(`<line x1="${w1.x}" y1="${w1.y}" x2="${w2.x}" y2="${w2.y}" stroke="#000" stroke-width="${OUTER_WALL_STROKE}"/>`);
  svg.push(`<text x="${lx.x + lw/2}" y="${lx.y + 16 + LEGEND_ROW * 3 + symH * 3}" text-anchor="middle" font-size="${FONT_SIZE_TITLE}" font-family="${FONT_FAMILY}" fill="#000">Wall</text>`);

  svg.push('</svg>');
  return svg.join('\n');
}
