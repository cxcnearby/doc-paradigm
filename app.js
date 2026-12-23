const KIND_LABEL = {
  "human-entry": "人类入口",
  agents: "常驻指令",
  alias: "CLAUDE.md 别名",
  docs: "项目文档",
  guideline: "核心编码规则",
  defensive: "防御性评审规则",
  cookbook: "操作手册",
  subsystem: "子系统参考",
  "notes-index": "Agent Note 规则",
  note: "Agent Note",
  skill: "开发 skill",
  "skill-ref": "Skill 参考",
  "package-contract": "包 README 合同",
};

const REL_LABEL = {
  read: "阅读指令",
  follow: "遵循指令",
  "read-follow": "阅读并遵循",
  reference: "普通引用",
};

const state = {
  catalog: null,
  byPath: new Map(),
  current: null,
  folderPath: "",
  view: "translation",
  expanded: new Set([""]),
};

function $(id) {
  return document.getElementById(id);
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function folderOf(path) {
  const i = path.lastIndexOf("/");
  return i === -1 ? "" : path.slice(0, i);
}

function isChinesePath(path) {
  return Boolean(path && path.endsWith(".zh.md"));
}

function englishPath(path) {
  if (!isChinesePath(path)) return path;
  const doc = state.byPath.get(path);
  if (doc?.pairOf && state.byPath.has(doc.pairOf)) return doc.pairOf;
  const english = path.slice(0, -6) + ".md";
  return state.byPath.has(english) ? english : path;
}

function listedDocs() {
  return state.catalog.docs.filter((doc) => !isChinesePath(doc.path));
}

function childrenOf(folderPath) {
  const prefix = folderPath ? folderPath + "/" : "";
  const folders = new Map();
  const files = [];
  for (const doc of listedDocs()) {
    if (folderPath && !doc.path.startsWith(prefix)) continue;
    const rest = folderPath ? doc.path.slice(prefix.length) : doc.path;
    if (!rest) continue;
    const slash = rest.indexOf("/");
    if (slash === -1) files.push(doc);
    else {
      const name = rest.slice(0, slash);
      const child = prefix + name;
      folders.set(child, (folders.get(child) || 0) + 1);
    }
  }
  return {
    folders: [...folders.entries()].sort((a, b) => a[0].localeCompare(b[0])),
    files: files.sort((a, b) => a.path.localeCompare(b.path)),
  };
}

function svgEl(name, attrs = {}) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

function buildMapTree() {
  const root = { type: "folder", name: "", path: "", children: [] };
  const folders = new Map([["", root]]);
  function folderNode(path) {
    if (folders.has(path)) return folders.get(path);
    const parentPath = folderOf(path);
    const parent = folderNode(parentPath);
    const node = { type: "folder", name: path.split("/").pop(), path, children: [] };
    parent.children.push(node);
    folders.set(path, node);
    return node;
  }
  for (const doc of listedDocs()) {
    const parent = folderNode(folderOf(doc.path));
    parent.children.push({ type: doc.kind === "alias" ? "alias" : "file", name: doc.path.split("/").pop(), path: doc.path, doc, children: [] });
  }
  function sortNode(node) {
    node.children.sort((a, b) => {
      if (a.type === "folder" && b.type !== "folder") return -1;
      if (a.type !== "folder" && b.type === "folder") return 1;
      return a.name.localeCompare(b.name);
    });
    node.children.forEach(sortNode);
  }
  sortNode(root);
  return root;
}

function expandAncestors(path) {
  const parts = path.split("/");
  let acc = "";
  state.expanded.add("");
  for (let i = 0; i < parts.length - 1; i++) {
    acc = acc ? `${acc}/${parts[i]}` : parts[i];
    state.expanded.add(acc);
  }
}

function visibleAnchor(path, nodesByPath) {
  if (nodesByPath.has(path)) return path;
  let folder = folderOf(path);
  while (folder) {
    if (nodesByPath.has(folder)) return folder;
    folder = folderOf(folder);
  }
  return "";
}

function onCurrentPath(nodePath) {
  if (!state.current) return nodePath === "";
  if (nodePath === "" || nodePath === state.current) return true;
  return state.current.startsWith(nodePath + "/");
}

function renderMapTree(doc) {
  const box = $("map-tree");
  box.replaceChildren();
  const root = buildMapTree();
  const boxW = Math.max(640, (box.clientWidth || 1200) - 2);
  const gapX = 10;
  const gapY = 16;
  let padX = 16;
  const padY = 28;
  const nodeH = 40;
  const placed = [];
  const nodesByPath = new Map();
  const measure = document.createElement("canvas").getContext("2d");
  measure.font = '14px "Source Sans 3", "Segoe UI", sans-serif';

  function labelOf(node) {
    return node.type === "folder" ? (node.path ? node.name : "/") : node.name;
  }
  function collect(node, depth) {
    const expanded = node.type === "folder" && state.expanded.has(node.path);
    const kids = expanded ? node.children.map((child) => collect(child, depth + 1)) : [];
    const label = labelOf(node);
    const placedNode = {
      ...node,
      depth,
      kids,
      kidRows: [],
      wrapRow: 0,
      x: 0,
      y: 0,
      w: Math.max(28, Math.ceil(measure.measureText(label).width) + 10),
      h: nodeH,
    };
    placed.push(placedNode);
    nodesByPath.set(node.path, placedNode);
    return placedNode;
  }
  const rootNode = collect(root, 0);
  function boxesOverlap(a, b, pad) {
    return a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
  }
  function ringAngles(kids) {
    const angles = Array(kids.length);
    const branch = [];
    const rest = [];
    kids.forEach((kid, index) => (kid.ring ? branch : rest).push(index));
    if (branch.length === 1) angles[branch[0]] = Math.PI / 2;
    else if (branch.length > 1) {
      const span = 0.72;
      branch.forEach((index, order) => {
        angles[index] = Math.PI / 2 - span / 2 + (order / (branch.length - 1)) * span;
      });
    }
    const rightCount = Math.floor(rest.length / 2);
    const leftCount = rest.length - rightCount;
    const topGap = 0.82;
    const bottomGap = branch.length ? 0.5 : 0.34;
    const rightStart = -Math.PI / 2 + topGap;
    const rightEnd = Math.PI / 2 - bottomGap;
    const leftStart = Math.PI / 2 + bottomGap;
    const leftEnd = Math.PI * 1.5 - topGap;
    rest.forEach((index, order) => {
      if (order < rightCount) {
        const t = rightCount === 1 ? 0.5 : order / (rightCount - 1);
        angles[index] = rightStart + t * (rightEnd - rightStart);
      } else {
        const i = order - rightCount;
        const t = leftCount === 1 ? 0.5 : i / (leftCount - 1);
        angles[index] = leftStart + t * (leftEnd - leftStart);
      }
    });
    return angles;
  }
  function ringLayout(kids) {
    const angles = ringAngles(kids);
    let rx = Math.max(90, kids.length * 18);
    let ry = Math.max(70, kids.length * 14);
    const spotsFor = () => kids.map((kid, index) => ({
      x: Math.cos(angles[index]) * rx - kid.w / 2,
      y: Math.sin(angles[index]) * ry - kid.h / 2,
      w: kid.w,
      h: kid.h,
    }));
    for (let step = 0; step < 48; step++) {
      const spots = spotsFor();
      let clear = true;
      for (let i = 0; i < spots.length && clear; i++) {
        for (let j = i + 1; j < spots.length; j++) {
          if (boxesOverlap(spots[i], spots[j], 14)) clear = false;
        }
      }
      if (clear) return { rx, ry, spots };
      rx += 10;
      ry += 8;
    }
    return { rx, ry, spots: spotsFor() };
  }
  function measureRing(node) {
    node.wrapRow = 0;
    node.kidRows = node.kids.length ? [node.kids] : [];
    for (const kid of node.kids) measureRing(kid);
    if (!node.kids.length) {
      node.ring = null;
      node.treeW = node.w;
      node.treeH = node.h;
      return;
    }
    node.ring = ringLayout(node.kids);
    const childW = Math.max(...node.kids.map((kid) => kid.treeW));
    const childH = Math.max(...node.kids.map((kid) => kid.treeH));
    node.treeW = Math.max(node.w, node.ring.rx * 2 + childW + 24);
    node.treeH = node.h + 36 + node.ring.ry * 2 + childH + 24;
  }
  function placeKidsOnRing(node, cx, ringCy) {
    node.ring.cx = cx;
    node.ring.cy = ringCy;
    node.kids.forEach((kid, index) => {
      const spot = node.ring.spots[index];
      kid.x = cx + spot.x;
      kid.y = ringCy + spot.y;
    });
  }
  function ringBottom(node) {
    return Math.max(
      node.ring.cy + node.ring.ry + 18,
      ...node.kids.map((kid) => kid.y + kid.h),
    );
  }
  function placeNestedRing(node, minTop) {
    const ringTop = Math.max(minTop, node.y + node.h + 40);
    const ringCy = ringTop + node.ring.ry;
    placeKidsOnRing(node, node.x + node.w / 2, ringCy);
    let bottom = ringBottom(node);
    for (const kid of node.kids) {
      if (kid.ring) bottom = Math.max(bottom, placeNestedRing(kid, bottom + 36));
    }
    return bottom;
  }
  function placeRing(node, cx, top) {
    node.x = cx - node.w / 2;
    node.y = top;
    if (!node.ring) return node.y + node.h;
    const ringCy = node.y + node.h + 48 + node.ring.ry;
    placeKidsOnRing(node, cx, ringCy);
    let bottom = ringBottom(node);
    for (const kid of node.kids) {
      if (!kid.ring) continue;
      bottom = Math.max(bottom, placeNestedRing(kid, bottom + 36));
    }
    return bottom;
  }

  padX = 16;
  measureRing(rootNode);
  placeRing(rootNode, boxW / 2, padY);
  const minX = Math.min(...placed.map((node) => node.x));
  const maxX = Math.max(...placed.map((node) => node.x + node.w));
  let shiftX = 0;
  if (minX < padX) shiftX = padX - minX;
  else if (maxX > boxW - padX) shiftX = boxW - padX - maxX;
  const fittedWidth = maxX - minX;
  if (fittedWidth <= boxW - padX * 2) shiftX = (boxW - fittedWidth) / 2 - minX;
  if (shiftX) {
    for (const node of placed) node.x += shiftX;
    for (const node of placed) if (node.ring) node.ring.cx += shiftX;
  }
  const fittedMin = Math.min(...placed.map((node) => node.x));
  const fittedMax = Math.max(...placed.map((node) => node.x + node.w));
  if (fittedMin < 8 || fittedMax > boxW - 8) {
    const fitShift = fittedMin < 8 ? 8 - fittedMin : boxW - 8 - fittedMax;
    for (const node of placed) node.x += fitShift;
    for (const node of placed) if (node.ring) node.ring.cx += fitShift;
  }

  const contentRight = Math.max(...placed.map((node) => node.x + node.w)) + 8;
  const width = contentRight <= boxW ? boxW : contentRight;
  const lowest = Math.max(...placed.map((node) => node.y));
  const citationPairs = [];
  if (doc) {
    const { inbound, outbound } = uniqueNeighbors(citationSource(doc));
    const seen = new Set();
    const remember = (fromPath, toPath, relation) => {
      const fromKey = visibleAnchor(fromPath, nodesByPath);
      const toKey = visibleAnchor(toPath, nodesByPath);
      if (!nodesByPath.has(fromKey) || !nodesByPath.has(toKey) || fromKey === toKey) return;
      const order = Boolean(relation && relation !== "reference");
      const key = `${fromKey}|${toKey}|${order ? "order" : "ref"}`;
      if (seen.has(key)) return;
      seen.add(key);
      citationPairs.push({ fromPath, toPath, fromKey, toKey, order });
    };
    outbound.forEach((item) => remember(doc.path, item.target, item.relation));
    inbound.forEach((item) => remember(item.from, doc.path, item.relation));
  }
  const citeEnds = [];
  const nodeBottom = Math.max(...placed.map((node) => node.y + node.h));
  const height = Math.max(420, nodeBottom + 120 + citationPairs.length * 18);
  const svg = svgEl("svg", {
    width: String(width),
    height: String(height),
    role: "img",
  });

  function curveHits(x1, y1, c1x, c1y, c2x, c2y, x2, y2, ignore) {
    for (let step = 2; step < 28; step++) {
      const t = step / 30;
      const u = 1 - t;
      const x = u * u * u * x1 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x2;
      const y = u * u * u * y1 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y2;
      if (placed.some((node) => !ignore.has(node) && x > node.x - 3 && x < node.x + node.w + 3 && y > node.y - 3 && y < node.y + node.h + 3)) return true;
    }
    return false;
  }
  function curveLength(x1, y1, c1x, c1y, c2x, c2y, x2, y2) {
    let length = 0;
    let px = x1;
    let py = y1;
    for (let step = 1; step <= 16; step++) {
      const t = step / 16;
      const u = 1 - t;
      const x = u * u * u * x1 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x2;
      const y = u * u * u * y1 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y2;
      length += Math.hypot(x - px, y - py);
      px = x;
      py = y;
    }
    return length;
  }
  function pickCurve(candidates, ignore) {
    let best = null;
    for (const curve of candidates) {
      const hit = curveHits(...curve, ignore);
      const length = curveLength(...curve);
      if (!hit) return curve;
      if (!best || length < best.length) best = { curve, length };
    }
    return best.curve;
  }
  function attachPoint(node, towardX, towardY) {
    const cx = node.x + node.w / 2;
    const cy = node.y + node.h / 2;
    const dx = towardX - cx;
    const dy = towardY - cy;
    if (Math.abs(dy) >= Math.abs(dx) * 0.55) {
      return dy >= 0 ? { x: cx, y: node.y + node.h } : { x: cx, y: node.y };
    }
    return dx >= 0 ? { x: node.x + node.w, y: cy } : { x: node.x, y: cy };
  }

  const citeLaneLeft = Math.min(...placed.map((node) => node.x));
  const citeLaneRight = Math.max(...placed.map((node) => node.x + node.w));
  function citationPort(node, side, index) {
    return {
      x: side < 0 ? node.x : node.x + node.w,
      y: node.y + 10 + (index % 4) * 6,
    };
  }
  function citationCurveHits(curve) {
    const [x1, y1, c1x, c1y, c2x, c2y, x2, y2] = curve;
    for (let step = 1; step < 80; step++) {
      const t = step / 80;
      const u = 1 - t;
      const x = u * u * u * x1 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x2;
      const y = u * u * u * y1 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y2;
      if (Math.hypot(x - x1, y - y1) < 8 || Math.hypot(x - x2, y - y2) < 8) continue;
      if (placed.some((node) => x > node.x - 3 && x < node.x + node.w + 3 && y > node.y - 3 && y < node.y + node.h + 3)) return true;
    }
    return false;
  }
  function citationCurve(from, to, index) {
    const prefer = (from.x + from.w / 2 + to.x + to.w / 2) / 2 < width / 2 ? -1 : 1;
    const candidates = [];
    const startBottom = { x: from.x + from.w / 2, y: from.y + from.h };
    const endBottom = { x: to.x + to.w / 2, y: to.y + to.h };
    for (const side of [prefer, -prefer]) {
      for (const extra of [0, 14, 28, 46, 68, 92]) {
        const start = citationPort(from, side, index);
        const end = citationPort(to, side, index + 1);
        const lane = side < 0
          ? Math.max(18, citeLaneLeft - 70 - index * 14 - extra)
          : Math.min(width - 18, citeLaneRight + 70 + index * 14 + extra);
        const dy = end.y - start.y;
        candidates.push([
          start.x, start.y,
          lane, start.y + dy * 0.34,
          lane, end.y - dy * 0.34,
          end.x, end.y,
        ]);
        const sweep = nodeBottom + 36 + index * 12 + extra * 0.4;
        candidates.push([
          startBottom.x, startBottom.y,
          lane, sweep,
          lane, end.y + 24,
          end.x, end.y,
        ]);
        candidates.push([
          start.x, start.y,
          lane, start.y + 36,
          lane, sweep,
          endBottom.x, endBottom.y,
        ]);
      }
    }
    for (const curve of candidates) {
      if (!citationCurveHits(curve)) {
        return {
          d: `M ${curve[0]} ${curve[1]} C ${curve[2]} ${curve[3]}, ${curve[4]} ${curve[5]}, ${curve[6]} ${curve[7]}`,
          end: { x: curve[6], y: curve[7] },
        };
      }
    }
    for (const side of [prefer, -prefer]) {
      for (const extra of [0, 12, 28, 48]) {
        const lane = side < 0 ? 20 + index * 5 + extra : width - 20 - index * 5 - extra;
        const sweep = nodeBottom + 64 + index * 12 + extra;
        const end = citationPort(to, side, index + 1);
        const curve = [
          startBottom.x, startBottom.y,
          lane, sweep,
          lane, Math.max(end.y, sweep - 40),
          end.x, end.y,
        ];
        if (!citationCurveHits(curve)) {
          return {
            d: `M ${curve[0]} ${curve[1]} C ${curve[2]} ${curve[3]}, ${curve[4]} ${curve[5]}, ${curve[6]} ${curve[7]}`,
            end: { x: curve[6], y: curve[7] },
          };
        }
      }
    }
    const high = from.y <= to.y ? from : to;
    const side = (high.x + high.w / 2) >= width / 2 ? 1 : -1;
    const lane = side < 0 ? 30 + index * 4 : width - 30 - index * 4;
    const start = from.y <= to.y
      ? citationPort(from, side, index)
      : { x: from.x + from.w / 2, y: from.y + from.h };
    const end = to.y <= from.y
      ? citationPort(to, side, index + 1)
      : { x: to.x + to.w / 2, y: to.y + to.h };
    const sweep = nodeBottom + 64 + index * 12;
    return {
      d: `M ${start.x} ${start.y} C ${lane} ${start.y}, ${lane} ${sweep}, ${lane} ${sweep - 16} C ${lane} ${end.y}, ${end.x} ${end.y}, ${end.x} ${end.y}`,
      end,
    };
  }
  citationPairs.forEach((pair, index) => {
    const from = nodesByPath.get(pair.fromKey);
    const to = nodesByPath.get(pair.toKey);
    const route = citationCurve(from, to, index);
    const edge = svgEl("path", {
      d: route.d,
      class: pair.order ? "edge-order" : "edge-ref",
      fill: "none",
    });
    const tip = svgEl("title");
    tip.textContent = `${pair.fromPath} → ${pair.toPath}`;
    edge.append(tip);
    edge.addEventListener("click", () => openDoc(pair.toPath));
    svg.append(edge);
    citeEnds.push({ x: route.end.x, y: route.end.y, order: pair.order });
  });

  for (const node of placed) {
    if (!node.ring) continue;
    svg.append(svgEl("ellipse", {
      cx: String(node.ring.cx),
      cy: String(node.ring.cy),
      rx: String(node.ring.rx + 18),
      ry: String(node.ring.ry + 16),
      class: "cluster-ring",
      fill: "none",
    }));
    const start = { x: node.x + node.w / 2, y: node.y + node.h };
    const hub = { x: node.ring.cx, y: Math.min(node.ring.cy - node.ring.ry + 8, start.y + 28) };
    node.kids.forEach((child) => {
      const childCx = child.x + child.w / 2;
      const childCy = child.y + child.h / 2;
      const outward = childCx < node.ring.cx ? -1 : 1;
      const nearBottom = child.y > node.ring.cy + node.ring.ry * 0.35;
      const end = nearBottom
        ? { x: childCx, y: child.y }
        : { x: outward < 0 ? child.x + child.w : child.x, y: childCy };
      const ignore = new Set([node, child]);
      const innerX = childCx - outward * (child.w / 2 + 18);
      const candidates = [
        [start.x, start.y, hub.x, hub.y, innerX, childCy, end.x, end.y],
        [start.x, start.y, hub.x + outward * 12, hub.y + 18, innerX, end.y, end.x, end.y],
        [start.x, start.y, node.ring.cx + outward * 24, node.ring.cy - node.ring.ry * 0.45, innerX, childCy, end.x, end.y],
        [start.x, start.y, node.ring.cx, node.ring.cy, innerX, childCy, end.x, end.y],
      ];
      for (const bow of [16, 32, 48, 68, 90, 114]) {
        candidates.push([
          start.x, start.y,
          hub.x + outward * bow, hub.y + 12,
          innerX, childCy,
          end.x, end.y,
        ]);
      }
      const [x1, y1, c1x, c1y, c2x, c2y, x2, y2] = pickCurve(candidates, ignore);
      svg.append(svgEl("path", {
        d: `M ${x1} ${y1} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`,
        class: "tree-edge",
        fill: "none",
      }));
    });
  }

  for (const node of placed) {
    const classes = ["node", node.type];
    if (state.current === node.path) classes.push("current");
    else if (onCurrentPath(node.path)) classes.push("on-path");
    const g = svgEl("g", { class: classes.join(" ") });
    g.append(svgEl("rect", {
      x: String(node.x),
      y: String(node.y),
      width: String(node.w),
      height: String(node.h),
      rx: "12",
    }));
    const clipId = `clip-${placed.indexOf(node)}`;
    const clip = svgEl("clipPath", { id: clipId });
    clip.append(svgEl("rect", {
      x: String(node.x + 4),
      y: String(node.y + 4),
      width: String(node.w - 8),
      height: String(node.h - 8),
    }));
    svg.append(clip);
    const label = svgEl("text", {
      x: String(node.x + 5),
      y: String(node.y + 26),
      "clip-path": `url(#${clipId})`,
    });
    const title = node.type === "folder" ? (node.path ? node.name : "/") : node.name;
    label.textContent = title;
    g.append(label);
    const tip = svgEl("title");
    tip.textContent = node.path || "/";
    g.append(tip);
    g.addEventListener("click", () => {
      if (node.type === "folder") {
        if (!node.path) return;
        if (state.expanded.has(node.path)) state.expanded.delete(node.path);
        else state.expanded.add(node.path);
        renderMapTree(doc);
      } else {
        openDoc(node.doc.kind === "alias" ? node.doc.aliasOf : node.path, node.path);
      }
    });
    svg.append(g);
  }
  for (const end of citeEnds) {
    svg.append(svgEl("circle", {
      cx: String(end.x),
      cy: String(end.y),
      r: "3.5",
      class: end.order ? "edge-order-end" : "edge-ref-end",
    }));
  }
  box.append(svg);
  if (contentRight <= box.clientWidth) svg.setAttribute("width", String(box.clientWidth));

  const applyScroll = () => {
  const currentNode = state.current ? nodesByPath.get(state.current) : rootNode;
  const focus = currentNode || rootNode;
  box.scrollTop = 0;
  if (width <= box.clientWidth + 8) {
    box.scrollLeft = 0;
  } else {
    const client = box.clientWidth;
    const maxScroll = Math.max(0, Math.ceil(width - client));
    const clipsAt = (scroll) => placed.some((node) => {
      const nodeRight = node.x + node.w;
      const viewRight = scroll + client;
      return (node.x < scroll && nodeRight > scroll + 0.5) || (node.x < viewRight - 0.5 && nodeRight > viewRight);
    });
    const shows = (scroll, node) => node && node.x >= scroll - 0.5 && node.x + node.w <= scroll + client + 0.5;
    const targetNodes = citationPairs.flatMap((pair) => [nodesByPath.get(pair.fromKey), nodesByPath.get(pair.toKey)]).filter(Boolean);
    let chosen = null;
    let fallback = null;
    let cleanFallback = null;
    let bestScore = -Infinity;
    for (let scroll = 0; scroll <= maxScroll; scroll++) {
      if (clipsAt(scroll)) continue;
      if (cleanFallback == null) cleanFallback = scroll;
      if (fallback == null && shows(scroll, focus)) fallback = scroll;
      if (!shows(scroll, focus) || !shows(scroll, rootNode)) continue;
      const visibleTargets = targetNodes.filter((node) => shows(scroll, node)).length;
      const visibleSiblings = rootNode.kids.filter((node) => shows(scroll, node)).length;
      const rootCenter = rootNode.x + rootNode.w / 2 - scroll;
      const score = -Math.abs(rootCenter - client / 2) * 20 + visibleSiblings * 30 + visibleTargets * 10;
      if (score > bestScore) {
        bestScore = score;
        chosen = scroll;
      }
    }
    box.scrollLeft = chosen ?? fallback ?? cleanFallback ?? 0;
  }
};
  applyScroll();
  requestAnimationFrame(applyScroll);
}

function citationSource(doc) {
  const zh = doc.pairOf && isChinesePath(doc.pairOf) ? state.byPath.get(doc.pairOf) : null;
  if (!zh) return doc;
  return {
    ...doc,
    inbound: [...(doc.inbound || []), ...(zh.inbound || [])],
    outbound: [...(doc.outbound || []), ...(zh.outbound || [])],
  };
}

function uniqueNeighbors(doc) {
  const inbound = [];
  const seenIn = new Set();
  for (const item of doc.inbound || []) {
    const from = englishPath(item.from);
    if (seenIn.has(from)) continue;
    seenIn.add(from);
    inbound.push({ ...item, from });
  }
  const outbound = [];
  const seenOut = new Set();
  for (const item of doc.outbound || []) {
    if (!item.inMap) continue;
    const target = englishPath(item.target);
    if (seenOut.has(target)) continue;
    seenOut.add(target);
    outbound.push({ ...item, target });
  }
  return { inbound, outbound };
}

function folderTree(paths) {
  const root = { name: "", children: new Map(), files: [] };
  for (const path of paths) {
    const parts = path.split("/");
    let node = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!node.children.has(part)) node.children.set(part, { name: part, children: new Map(), files: [] });
      node = node.children.get(part);
    }
    node.files.push(path);
  }
  return root;
}

function matchesQuery(doc, q) {
  if (!q) return true;
  return `${doc.path} ${doc.title} ${doc.kind}`.toLowerCase().includes(q);
}

function renderTreeNode(node, q, parentPath) {
  const wrap = document.createElement("div");
  for (const child of [...node.children.values()].sort((a, b) => a.name.localeCompare(b.name))) {
    const childPath = parentPath ? `${parentPath}/${child.name}` : child.name;
    const rendered = renderTreeNode(child, q, childPath);
    if (!rendered) continue;
    const details = document.createElement("details");
    details.className = "folder";
    details.open = Boolean(q) || (state.current && state.current.startsWith(childPath + "/"));
    const summary = document.createElement("summary");
    summary.textContent = child.name + "/";
    details.append(summary);
    const kids = document.createElement("div");
    kids.className = "children";
    kids.append(rendered);
    details.append(kids);
    wrap.append(details);
  }
  const files = node.files.map((p) => state.byPath.get(p)).filter((d) => matchesQuery(d, q)).sort((a, b) => a.path.localeCompare(b.path));
  for (const doc of files) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = doc.kind === "alias" ? "alias-link" : "doc-link";
    btn.dataset.path = doc.path;
    btn.textContent = doc.path.split("/").pop();
    if (doc.bodyNote === "archived-excerpt") {
      const badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = "摘要正文";
      btn.append(badge);
    }
    btn.addEventListener("click", () => openDoc(doc.kind === "alias" ? doc.aliasOf : doc.path, doc.path));
    wrap.append(btn);
  }
  return wrap.childNodes.length ? wrap : null;
}

function renderTree() {
  const q = $("tree-search").value.trim().toLowerCase();
  const nav = $("tree");
  nav.replaceChildren();
  const rendered = renderTreeNode(folderTree(listedDocs().map((d) => d.path)), q, "");
  if (rendered) nav.append(rendered);
  markActive(state.current);
}

function markActive(path) {
  for (const el of document.querySelectorAll(".doc-link, .alias-link")) {
    el.classList.toggle("active", el.dataset.path === path);
  }
}

function resolveTarget(fromPath, href) {
  if (!href || href.startsWith("#")) return { type: "anchor", href };
  if (/^(https?:|mailto:)/.test(href)) return { type: "external", href };
  const clean = href.split("#")[0];
  const doc = state.byPath.get(fromPath);
  const hit = (doc?.outbound || []).find((item) => item.href === href || item.href.split("#")[0] === clean);
  if (hit) {
    if (hit.inMap) return { type: "map", path: englishPath(hit.target), relation: hit.relation || "reference" };
    return { type: "offmap", path: hit.target };
  }
  const joined = clean.startsWith("/")
    ? clean.slice(1)
    : clean.split("/").reduce((acc, part) => {
        if (part === "..") return acc.split("/").slice(0, -1).join("/");
        if (part === "." || part === "") return acc;
        return acc ? `${acc}/${part}` : part;
      }, folderOf(fromPath));
  if (state.byPath.has(joined)) return { type: "map", path: englishPath(joined), relation: "reference" };
  return { type: "offmap", path: joined || clean };
}

function stripOrFenceFrontmatter(text) {
  if (!text.startsWith("---\n")) return text;
  const end = text.indexOf("\n---\n", 4);
  if (end === -1) return text;
  return "```yaml\n" + text.slice(4, end) + "\n```\n\n" + text.slice(end + 5);
}

function renderMarkdown(path, text) {
  const box = $("doc-content");
  box.innerHTML = marked.parse(stripOrFenceFrontmatter(text), { mangle: false, headerIds: true });
  for (const a of box.querySelectorAll("a")) {
    const href = a.getAttribute("href") || "";
    const resolved = resolveTarget(path, href);
    if (resolved.type === "map") {
      a.classList.add(`cite-${resolved.relation || "reference"}`);
      a.title = `${REL_LABEL[resolved.relation] || "普通引用"} · ${resolved.path}`;
      a.addEventListener("click", (ev) => {
        ev.preventDefault();
        openDoc(resolved.path);
      });
    } else if (resolved.type === "external") {
      a.target = "_blank";
      a.rel = "noreferrer";
    } else if (resolved.type === "offmap") {
      a.classList.add("out-of-map");
      a.title = `不在本地图收录范围：${resolved.path}`;
      a.addEventListener("click", (ev) => ev.preventDefault());
    }
  }
}

async function showContent(doc) {
  const toggle = document.querySelector(".view-toggle");
  const note = $("translation-note");
  const isZhPage = doc.path.endsWith(".zh.md");
  const counterpart = doc.pairOf && doc.pairOf.endsWith(".zh.md") ? state.byPath.get(doc.pairOf) : null;
  const needsTranslation = !isZhPage && !counterpart && doc.translationFile;

  if (isZhPage) {
    toggle.hidden = true;
    note.hidden = false;
    note.textContent = `以下直接显示仓库中的中文对照文件 ${doc.path}，未经重新翻译。`;
    const res = await fetch(`data/content/${doc.contentFile}`);
    renderMarkdown(doc.path, await res.text());
    return;
  }

  if (counterpart) {
    toggle.hidden = false;
    const showEnglish = state.view === "english";
    $("show-translation").textContent = "中文对照";
    $("show-english").textContent = "英文原文";
    $("show-translation").classList.toggle("active", !showEnglish);
    $("show-english").classList.toggle("active", showEnglish);
    note.hidden = false;
    if (showEnglish) {
      note.textContent = `以下是 ${doc.path} 的英文原文。`;
      const res = await fetch(`data/content/${doc.contentFile}`);
      renderMarkdown(doc.path, await res.text());
    } else {
      note.textContent = `该文档在仓库中有中文对照。以下直接显示 ${counterpart.path}，未经重新翻译。`;
      const res = await fetch(`data/content/${counterpart.contentFile}`);
      renderMarkdown(counterpart.path, await res.text());
    }
    return;
  }

  if (needsTranslation) {
    toggle.hidden = false;
    const showEnglish = state.view === "english";
    $("show-translation").textContent = "中文译文";
    $("show-english").textContent = "英文原文";
    $("show-translation").classList.toggle("active", !showEnglish);
    $("show-english").classList.toggle("active", showEnglish);
    note.hidden = false;
    if (showEnglish) {
      note.textContent = `以下是 ${doc.path} 的英文原文。`;
      const res = await fetch(`data/content/${doc.contentFile}`);
      renderMarkdown(doc.path, await res.text());
    } else {
      note.textContent = `以下是英文文档 ${doc.path} 的中文译文，不是仓库中的源文件。`;
      const res = await fetch(`data/translations/${doc.translationFile}`);
      renderMarkdown(doc.path, await res.text());
    }
    return;
  }

  toggle.hidden = true;
  note.hidden = true;
  const res = await fetch(`data/content/${doc.contentFile}`);
  renderMarkdown(doc.path, await res.text());
}

async function openDoc(path, highlightPath) {
  const doc = state.byPath.get(path);
  if (!doc) return;
  const resolved = doc.kind === "alias" ? state.byPath.get(doc.aliasOf) : doc;
  if (!resolved) return;
  const canonical = isChinesePath(resolved.path) ? state.byPath.get(englishPath(resolved.path)) : resolved;
  if (!canonical) return;
  state.current = canonical.path;
  state.folderPath = folderOf(canonical.path);
  state.view = "translation";
  expandAncestors(canonical.path);
  $("empty-state").hidden = true;
  $("doc-view").hidden = false;
  $("doc-path").textContent = canonical.path + (doc.kind === "alias" ? `（由 ${doc.path} 打开）` : "");
  $("doc-title").textContent = canonical.title;
  $("doc-kind").textContent = `${KIND_LABEL[canonical.kind] || canonical.kind} · 文件夹：${folderOf(canonical.path) || "仓库根目录"}`;
  const pair = $("pair-switch");
  pair.hidden = true;
  pair.replaceChildren();
  const note = $("doc-body-note");
  if (canonical.bodyNote === "archived-excerpt") {
    note.hidden = false;
    note.textContent = "归档正文未全文收录。此处显示从该文件摘出的标题、状态和问题摘要。";
  } else if (canonical.bodyNote === "archived-cited-full") {
    note.hidden = false;
    note.textContent = "这是被地图内文档引用的归档笔记，因此收录全文。归档文本仍是冻结历史。";
  } else {
    note.hidden = true;
  }
  $("doc-summary").textContent = canonical.summary;
  history.replaceState(null, "", `#${encodeURIComponent(canonical.path)}`);
  markActive(state.current);
  renderMapTree(canonical);
  renderTree();
  if (canonical.contentFile) await showContent(canonical);
}

function renderMeta() {
  const s = state.catalog.specimen;
  const c = state.catalog.counts;
  $("specimen-meta").innerHTML = `
    <div><dt>仓库</dt><dd><a href="${s.repo}" target="_blank" rel="noreferrer">${s.repo.replace("https://github.com/", "")}</a></dd></div>
    <div><dt>提交</dt><dd>${s.commit}</dd></div>
    <div><dt>时间</dt><dd>${s.commitTime}</dd></div>
    <div><dt>文档</dt><dd>${listedDocs().length} 份英文文档；有中文对照 ${c.chineseDocuments || 0}，无对照译文 ${c.translations || 0}</dd></div>
  `;
  $("scope-note").textContent =
    `文件夹目录只列出英文文档。打开后默认显示仓库中文对照；没有对照时显示标明为译文的中文，并可查看英文原文。归档树展示 ${c.archivedTotal} 篇英文笔记；被引用的归档笔记打开全文，其余只显示摘录。未纳入产品用户手册、生成目录和大多数包 README。`;
}

async function boot() {
  const res = await fetch("data/catalog.json");
  state.catalog = await res.json();
  for (const doc of state.catalog.docs) state.byPath.set(doc.path, doc);
  renderMeta();
  renderMapTree(null);
  renderTree();
  $("tree-search").addEventListener("input", renderTree);
  $("show-translation").addEventListener("click", async () => {
    state.view = "translation";
    const doc = state.byPath.get(state.current);
    if (doc) await showContent(doc.kind === "alias" ? state.byPath.get(doc.aliasOf) : doc);
  });
  $("show-english").addEventListener("click", async () => {
    state.view = "english";
    const doc = state.byPath.get(state.current);
    if (doc) await showContent(doc.kind === "alias" ? state.byPath.get(doc.aliasOf) : doc);
  });
  const hash = decodeURIComponent(location.hash.replace(/^#/, ""));
  if (hash && state.byPath.has(hash)) openDoc(hash);
  else openDoc("AGENTS.md");
}

boot().catch((err) => {
  $("empty-state").hidden = false;
  $("empty-state").textContent = "无法加载文档地图：" + err;
});
