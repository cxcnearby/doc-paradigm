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

let mapWidthSettle = false;

function renderMapTree(doc) {
  const box = $("map-tree");
  box.replaceChildren();
  const root = buildMapTree();
  const boxW = Math.max(640, (box.clientWidth || 1200) - 8);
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
      x: 0,
      y: 0,
      w: Math.max(28, Math.ceil(measure.measureText(label).width) + 8),
      h: nodeH,
    };
    placed.push(placedNode);
    nodesByPath.set(node.path, placedNode);
    return placedNode;
  }
  const rootNode = collect(root, 0);
  let siblingGap = 8;
  const levelGap = 64;
  function rowWidth(nodes) {
    if (!nodes.length) return 0;
    return nodes.reduce((sum, node) => sum + node.w, 0) + siblingGap * (nodes.length - 1);
  }
  function placeRow(nodes, left, top) {
    let cursor = left;
    for (const node of nodes) {
      node.x = cursor;
      node.y = top;
      cursor += node.w + siblingGap;
    }
  }
  function measureTree(node) {
    for (const kid of node.kids) measureTree(kid);
    if (!node.kids.length) {
      node.treeW = node.w;
      return;
    }
    const kidsW = node.kids.reduce((sum, kid) => sum + kid.treeW, 0) + siblingGap * (node.kids.length - 1);
    node.treeW = Math.max(node.w, kidsW);
  }
  function placeTree(node, left, top) {
    node.y = top;
    if (!node.kids.length) {
      node.x = left + (node.treeW - node.w) / 2;
      return;
    }
    let cursor = left;
    const childTop = top + node.h + levelGap;
    for (const kid of node.kids) {
      placeTree(kid, cursor, childTop);
      cursor += kid.treeW + siblingGap;
    }
    const first = node.kids[0];
    const last = node.kids[node.kids.length - 1];
    node.x = (first.x + last.x + last.w) / 2 - node.w / 2;
  }
  function placeFittedTree(root, top) {
    root.x = boxW / 2 - root.w / 2;
    root.y = top;
    const childTop = top + root.h + levelGap;
    const branch = root.kids.find((kid) => kid.kids.length);
    if (!branch) {
      placeRow(root.kids, (boxW - rowWidth(root.kids)) / 2, childTop);
      return;
    }
    const branchKidsW = rowWidth(branch.kids);
    const branchLeft = (boxW - branchKidsW) / 2;
    placeRow(branch.kids, branchLeft, childTop + root.h + levelGap);
    branch.x = branchLeft + branchKidsW / 2 - branch.w / 2;
    branch.y = childTop;
    const before = root.kids.slice(0, root.kids.indexOf(branch));
    const after = root.kids.slice(root.kids.indexOf(branch) + 1);
    const leftWidth = rowWidth(before);
    placeRow(before, branch.x - siblingGap - leftWidth, childTop);
    placeRow(after, branch.x + branch.w + siblingGap, childTop);
    for (const kid of branch.kids) {
      if (kid.kids.length) placeTree(kid, kid.x, kid.y + kid.h + levelGap);
    }
  }

  padX = 16;
  const viewW = box.clientWidth || boxW;
  const usable = Math.max(320, viewW - 12);
  const rowSpan = () => Math.max(
    rowWidth(rootNode.kids),
    ...rootNode.kids.map((kid) => rowWidth(kid.kids)),
  );
  const layoutTree = () => {
    measureTree(rootNode);
    if (rootNode.treeW <= usable) {
      placeTree(rootNode, (viewW - rootNode.treeW) / 2, padY);
    } else {
      placeFittedTree(rootNode, padY);
    }
  };
  while (siblingGap > 2 && rowSpan() > usable) siblingGap -= 1;
  layoutTree();
  let minX = Math.min(...placed.map((node) => node.x));
  let maxX = Math.max(...placed.map((node) => node.x + node.w));
  while (siblingGap > 2 && maxX - minX > usable) {
    siblingGap -= 1;
    layoutTree();
    minX = Math.min(...placed.map((node) => node.x));
    maxX = Math.max(...placed.map((node) => node.x + node.w));
  }
  const span = maxX - minX;
  const shiftX = (viewW - span) / 2 - minX;
  for (const node of placed) node.x += shiftX;

  const contentRight = Math.max(...placed.map((node) => node.x + node.w)) + 8;
  let width = contentRight <= viewW ? viewW : contentRight;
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
  const height = Math.max(420, nodeBottom + 56 + Math.max(1, citationPairs.length) * 14);
  const svg = svgEl("svg", {
    width: String(width),
    height: String(height),
    role: "img",
  });

  function citationCurve(from, to, index) {
    const laneY = nodeBottom + 28 + index * 14;
    const sameLevel = Math.abs(from.y - to.y) < 2;
    if (sameLevel) {
      const start = { x: from.x + from.w / 2, y: from.y + from.h };
      const end = { x: to.x + to.w / 2, y: to.y + to.h };
      return {
        d: `M ${start.x} ${start.y} C ${start.x} ${laneY}, ${end.x} ${laneY}, ${end.x} ${end.y}`,
        end,
      };
    }
    const upper = from.y < to.y ? from : to;
    const lower = from.y < to.y ? to : from;
    const nodeLeft = Math.min(...placed.map((node) => node.x));
    const nodeRight = Math.max(...placed.map((node) => node.x + node.w));
    const side = (upper.x + upper.w / 2) < (nodeLeft + nodeRight) / 2 ? -1 : 1;
    const laneShift = (index % 4) * 3;
    const leftRoom = Math.max(6, nodeLeft - 6);
    const rightRoom = Math.max(6, width - nodeRight - 6);
    const laneX = side < 0
      ? Math.max(6, nodeLeft - Math.min(leftRoom, 14 + laneShift))
      : Math.min(width - 6, nodeRight + Math.min(rightRoom, 14 + laneShift));
    const aboveY = Math.max(12, upper.y - 18 - (index % 3) * 3);
    const lowerEnd = { x: lower.x + lower.w / 2, y: lower.y + lower.h };
    const upperTop = { x: upper.x + upper.w / 2, y: upper.y };
    const midDrop = (aboveY + laneY) / 2;
    if (from.y > to.y) {
      return {
        d: `M ${lowerEnd.x} ${lowerEnd.y} C ${lowerEnd.x} ${laneY}, ${laneX} ${laneY}, ${laneX} ${laneY} C ${laneX} ${midDrop}, ${laneX} ${aboveY}, ${laneX} ${aboveY} C ${laneX} ${aboveY}, ${upperTop.x} ${aboveY}, ${upperTop.x} ${upperTop.y}`,
        end: upperTop,
      };
    }
    return {
      d: `M ${upperTop.x} ${upperTop.y} C ${upperTop.x} ${aboveY}, ${laneX} ${aboveY}, ${laneX} ${aboveY} C ${laneX} ${midDrop}, ${laneX} ${laneY}, ${laneX} ${laneY} C ${laneX} ${laneY}, ${lowerEnd.x} ${laneY}, ${lowerEnd.x} ${lowerEnd.y}`,
      end: lowerEnd,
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
    if (!node.kids.length) continue;
    const x1 = node.x + node.w / 2;
    const y1 = node.y + node.h;
    node.kids.forEach((child) => {
      const x2 = child.x + child.w / 2;
      const y2 = child.y;
      const midY = (y1 + y2) / 2;
      svg.append(svgEl("path", {
        d: `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`,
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
  const fitSvgWidth = () => {
    const nodeLeft = Math.min(...placed.map((node) => node.x));
    const nodeRight = Math.max(...placed.map((node) => node.x + node.w));
    if (nodeLeft >= 4 && nodeRight <= box.clientWidth - 4) {
      width = box.clientWidth;
      svg.setAttribute("width", String(width));
      box.scrollLeft = 0;
    }
  };
  fitSvgWidth();
  requestAnimationFrame(() => {
    if (!mapWidthSettle && Math.abs((box.clientWidth || viewW) - viewW) > 1) {
      mapWidthSettle = true;
      renderMapTree(doc);
      mapWidthSettle = false;
    } else {
      fitSvgWidth();
    }
  });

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
  window.addEventListener("resize", () => {
    const doc = state.current ? state.byPath.get(state.current) : null;
    renderMapTree(doc);
  });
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
