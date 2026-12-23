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

const FOLDER_LABEL = {
  docs: "docs 文档",
  ".agents": ".agents 笔记与 skill",
  packages: "packages 包",
  scripts: "scripts 脚本",
  vendor: "vendor 第三方源码",
  website: "website 网站适配",
  ".github": ".github 持续集成",
  benchmarks: "benchmarks 性能门禁",
  snapshots: "snapshots 会话快照",
  native: "native 原生模块",
  apps: "apps 应用",
  notes: "notes 笔记",
  skills: "skills skill",
  "core-guidelines": "核心编码规则",
  "defensive-patterns": "防御性规则",
  subsystems: "子系统参考",
  cookbook: "操作手册",
  i18n: "双语合同",
  proposed: "提案",
  implemented: "已落地",
  rejected: "已拒绝",
  archived: "已归档",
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

function renderFolderGraph() {
  const box = $("folder-graph");
  box.replaceChildren();
  const { folders, files } = childrenOf(state.folderPath);
  const items = [
    ...folders.map(([path, count]) => ({ type: "folder", path, label: FOLDER_LABEL[path.split("/").pop()] || path.split("/").pop(), count })),
    ...files.map((doc) => ({ type: "file", path: doc.path, label: doc.path, doc })),
  ];
  const cols = 4;
  const w = 168;
  const h = 46;
  const gapX = 12;
  const gapY = 12;
  const rows = Math.max(1, Math.ceil(items.length / cols));
  const svg = svgEl("svg", {
    width: String(24 + cols * (w + gapX)),
    height: String(36 + rows * (h + gapY)),
  });

  const crumb = svgEl("text", { x: "12", y: "18", class: "crumb" });
  crumb.textContent = state.folderPath ? `返回上级 · ${state.folderPath}/` : "仓库根目录";
  crumb.addEventListener("click", () => {
    if (!state.folderPath) return;
    state.folderPath = folderOf(state.folderPath);
    renderFolderGraph();
  });
  svg.append(crumb);

  items.forEach((item, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 12 + col * (w + gapX);
    const y = 28 + row * (h + gapY);
    const g = svgEl("g", { class: `node ${item.type}${state.current === item.path ? " current" : ""}` });
    g.append(svgEl("rect", { x: String(x), y: String(y), width: String(w), height: String(h), rx: "6" }));
    const title = svgEl("text", { x: String(x + 8), y: String(y + 18) });
    const shown = item.type === "file" ? item.path : item.label;
    title.textContent = shown.length > 24 ? "…" + shown.slice(-23) : shown;
    g.append(title);
    const sub = svgEl("text", { x: String(x + 8), y: String(y + 36) });
    sub.textContent = item.type === "folder" ? `${item.count} 份文档` : item.path.length > 26 ? "…" + item.path.slice(-25) : item.path;
    g.append(sub);
    const tip = svgEl("title");
    tip.textContent = item.path;
    g.append(tip);
    g.addEventListener("click", () => {
      if (item.type === "folder") {
        state.folderPath = item.path;
        renderFolderGraph();
      } else {
        openDoc(item.doc.kind === "alias" ? item.doc.aliasOf : item.doc.path, item.doc.path);
      }
    });
    svg.append(g);
  });
  box.append(svg);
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

function renderCiteGraph(doc) {
  const box = $("cite-graph");
  box.replaceChildren();
  if (!doc) {
    box.textContent = "打开一份文档后显示引用图。";
    return;
  }
  const { inbound, outbound } = uniqueNeighbors(doc);
  const left = inbound.slice(0, 12);
  const right = outbound.slice(0, 12);
  const rowH = 40;
  const nodeW = 250;
  const height = Math.max(200, 48 + Math.max(left.length, right.length, 1) * rowH);
  const width = 860;
  const svg = svgEl("svg", { width: String(width), height: String(height) });
  const leftX = 12;
  const midX = 305;
  const rightX = 598;

  function shortPath(path) {
    return path.length > 36 ? "…" + path.slice(-35) : path;
  }

  function node(x, y, path, current) {
    const g = svgEl("g", { class: `node${current ? " current" : ""}` });
    g.append(svgEl("rect", { x: String(x), y: String(y), width: String(nodeW), height: "34", rx: "4" }));
    const name = svgEl("text", { x: String(x + 6), y: String(y + 14) });
    name.textContent = path.split("/").pop();
    g.append(name);
    const full = svgEl("text", { x: String(x + 6), y: String(y + 28) });
    full.setAttribute("class", "path-label");
    full.textContent = shortPath(path);
    g.append(full);
    const tip = svgEl("title");
    tip.textContent = path;
    g.append(tip);
    if (path) g.addEventListener("click", () => openDoc(path));
    svg.append(g);
    return { x, y };
  }

  const cy = height / 2 - 17;
  node(midX, cy, doc.path, true);

  left.forEach((item, i) => {
    const y = 16 + i * rowH;
    node(leftX, y, item.from, false);
    const order = item.relation && item.relation !== "reference";
    const line = svgEl("line", {
      x1: String(leftX + nodeW),
      y1: String(y + 17),
      x2: String(midX),
      y2: String(cy + 17),
      class: order ? "edge-order" : "edge-ref",
    });
    line.addEventListener("click", () => openDoc(item.from));
    svg.append(line);
  });

  right.forEach((item, i) => {
    const y = 16 + i * rowH;
    node(rightX, y, item.target, false);
    const order = item.relation && item.relation !== "reference";
    const line = svgEl("line", {
      x1: String(midX + nodeW),
      y1: String(cy + 17),
      x2: String(rightX),
      y2: String(y + 17),
      class: order ? "edge-order" : "edge-ref",
    });
    line.addEventListener("click", () => openDoc(item.target));
    svg.append(line);
  });

  if (inbound.length > 12 || outbound.length > 12) {
    const note = svgEl("text", { x: "12", y: String(height - 8) });
    note.setAttribute("font-size", "11");
    note.textContent = `图中各显示最多 12 个邻居。入站 ${inbound.length}，出站 ${outbound.length}。`;
    svg.append(note);
  }
  box.append(svg);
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
    summary.textContent = (FOLDER_LABEL[child.name] || child.name) + "/";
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
  renderFolderGraph();
  renderCiteGraph(citationSource(canonical));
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
  renderFolderGraph();
  renderCiteGraph(null);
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
