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
  docs: "docs/ · 文档",
  ".agents": ".agents/ · 代理笔记与 skill",
  packages: "packages/ · 包",
  scripts: "scripts/ · 脚本",
  vendor: "vendor/ · 第三方源码",
  website: "website/ · 文档网站适配",
  ".github": ".github/ · 持续集成",
  benchmarks: "benchmarks/ · 性能门禁",
  snapshots: "snapshots/ · 会话快照",
  native: "native/ · 原生模块",
  apps: "apps/ · 应用",
  notes: "notes/ · Agent Notes",
  skills: "skills/ · 开发 skill",
  "core-guidelines": "core-guidelines/ · 核心编码规则",
  "defensive-patterns": "defensive-patterns/ · 防御性规则",
  subsystems: "subsystems/ · 子系统参考",
  cookbook: "cookbook/ · 操作手册",
  i18n: "i18n/ · 双语合同",
  proposed: "proposed/ · 提案",
  implemented: "implemented/ · 已落地",
  rejected: "rejected/ · 已拒绝",
  archived: "archived/ · 已归档",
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
  return i === -1 ? "仓库根目录" : path.slice(0, i) + "/";
}

function folderTree(paths) {
  const root = { name: "", path: "", children: new Map(), files: [] };
  for (const path of paths) {
    const parts = path.split("/");
    let node = root;
    let acc = "";
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      acc = acc ? `${acc}/${part}` : part;
      if (!node.children.has(part)) {
        node.children.set(part, { name: part, path: acc, children: new Map(), files: [] });
      }
      node = node.children.get(part);
    }
    node.files.push(path);
  }
  return root;
}

function pairSortKey(path) {
  if (path.endsWith(".zh.md")) return path.slice(0, -6) + ".md.1";
  if (path.endsWith(".md")) return path + ".0";
  return path;
}

function matchesQuery(doc, q) {
  if (!q) return true;
  const hay = `${doc.path} ${doc.title} ${doc.kind}`.toLowerCase();
  return hay.includes(q);
}

function fileGroups(files, q) {
  const docs = files.map((p) => state.byPath.get(p)).filter(Boolean);
  const visible = new Set();
  for (const doc of docs) {
    if (matchesQuery(doc, q) || (doc.pairOf && matchesQuery(state.byPath.get(doc.pairOf) || {}, q))) {
      visible.add(doc.path);
      if (doc.pairOf) visible.add(doc.pairOf);
    }
  }
  const ordered = docs
    .filter((d) => visible.has(d.path))
    .sort((a, b) => pairSortKey(a.path).localeCompare(pairSortKey(b.path)));
  const groups = [];
  const used = new Set();
  for (const doc of ordered) {
    if (used.has(doc.path)) continue;
    const pair = doc.pairOf ? ordered.find((d) => d.path === doc.pairOf) : null;
    if (pair) {
      const english = doc.lang === "zh" ? pair : doc;
      const chinese = doc.lang === "zh" ? doc : pair;
      groups.push([english, chinese]);
      used.add(english.path);
      used.add(chinese.path);
    } else {
      groups.push([doc]);
      used.add(doc.path);
    }
  }
  return groups;
}

function makeFileButton(doc) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = doc.kind === "alias" ? "alias-link" : doc.lang === "zh" ? "doc-link zh-link" : "doc-link";
  btn.dataset.path = doc.path;
  const tag = document.createElement("span");
  tag.className = "lang-tag";
  tag.textContent = doc.kind === "alias" ? "别名" : doc.lang === "zh" ? "中文" : "英文";
  btn.append(tag);
  btn.append(doc.path.split("/").pop());
  if (doc.bodyNote === "archived-excerpt") {
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = "摘要正文";
    btn.append(badge);
  }
  btn.addEventListener("click", () => openDoc(doc.kind === "alias" ? doc.aliasOf : doc.path, doc.path));
  return btn;
}

function renderTreeNode(node, q) {
  const wrap = document.createElement("div");
  const childFolders = [...node.children.values()].sort((a, b) => a.name.localeCompare(b.name));

  for (const child of childFolders) {
    const rendered = renderTreeNode(child, q);
    if (!rendered) continue;
    const details = document.createElement("details");
    details.className = "folder";
    details.dataset.folder = child.path;
    details.open = Boolean(q);
    const summary = document.createElement("summary");
    summary.textContent = FOLDER_LABEL[child.name] || `${child.name}/`;
    details.append(summary);
    const kids = document.createElement("div");
    kids.className = "children";
    kids.append(rendered);
    details.append(kids);
    wrap.append(details);
  }

  for (const group of fileGroups(node.files, q)) {
    if (group.length === 2) {
      const box = document.createElement("div");
      box.className = "pair-group";
      box.dataset.pair = group[0].path;
      box.append(makeFileButton(group[0]), makeFileButton(group[1]));
      wrap.append(box);
    } else {
      wrap.append(makeFileButton(group[0]));
    }
  }

  if (!wrap.childNodes.length) return null;
  return wrap;
}

function renderTree() {
  const q = $("tree-search").value.trim().toLowerCase();
  const paths = state.catalog.docs.map((d) => d.path);
  const tree = folderTree(paths);
  const nav = $("tree");
  nav.replaceChildren();
  const rendered = renderTreeNode(tree, q);
  if (rendered) nav.append(rendered);
  if (state.current) revealCurrent(state.current);
}

function revealCurrent(path) {
  const parts = path.split("/");
  let acc = "";
  for (let i = 0; i < parts.length - 1; i++) {
    acc = acc ? `${acc}/${parts[i]}` : parts[i];
    const folder = document.querySelector(`details.folder[data-folder="${CSS.escape(acc)}"]`);
    if (folder) folder.open = true;
  }
  markActive(path);
  const current = document.querySelector(`.doc-link[data-path="${CSS.escape(path)}"], .alias-link[data-path="${CSS.escape(path)}"]`);
  if (current) current.scrollIntoView({ block: "nearest" });
}

function markActive(path) {
  for (const el of document.querySelectorAll(".doc-link, .alias-link")) {
    el.classList.toggle("active", el.dataset.path === path);
  }
  for (const box of document.querySelectorAll(".pair-group")) {
    const paths = [...box.querySelectorAll("[data-path]")].map((el) => el.dataset.path);
    box.classList.toggle("current-pair", paths.includes(path));
  }
}

function resolveTarget(fromPath, href) {
  if (!href || href.startsWith("#")) return { type: "anchor", href };
  if (/^(https?:|mailto:)/.test(href)) return { type: "external", href };
  const clean = href.split("#")[0];
  const doc = state.byPath.get(fromPath);
  const hit = (doc?.outbound || []).find((item) => item.href === href || item.href.split("#")[0] === clean);
  if (hit) {
    if (hit.inMap) return { type: "map", path: hit.target, relation: hit.relation || "reference" };
    return { type: "offmap", path: hit.target, href, relation: hit.relation || "reference" };
  }
  return { type: "offmap", path: clean, href, relation: "reference" };
}

function stripOrFenceFrontmatter(text) {
  if (!text.startsWith("---\n")) return text;
  const end = text.indexOf("\n---\n", 4);
  if (end === -1) return text;
  const fm = text.slice(4, end);
  const rest = text.slice(end + 5);
  return "```yaml\n" + fm + "\n```\n\n" + rest;
}

function renderMarkdown(path, text) {
  const html = marked.parse(stripOrFenceFrontmatter(text), { mangle: false, headerIds: true });
  const box = $("doc-content");
  box.innerHTML = html;
  for (const a of box.querySelectorAll("a")) {
    const href = a.getAttribute("href") || "";
    const resolved = resolveTarget(path, href);
    if (resolved.type === "map") {
      a.classList.add(`cite-${resolved.relation || "reference"}`);
      a.title = `${REL_LABEL[resolved.relation] || "普通引用"} · ${folderOf(resolved.path)} · ${resolved.path}`;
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
      a.addEventListener("click", (ev) => {
        ev.preventDefault();
      });
    }
  }
}

function relationBadge(relation) {
  const span = document.createElement("span");
  span.className = `rel rel-${relation || "reference"}`;
  span.textContent = REL_LABEL[relation] || REL_LABEL.reference;
  return span;
}

function fillCiteList(list, items, direction) {
  list.replaceChildren();
  const seen = new Set();
  for (const item of items) {
    const key = direction === "out" ? `${item.target}|${item.label}` : item.from;
    if (seen.has(key)) continue;
    seen.add(key);
    const li = document.createElement("li");
    const targetPath = direction === "out" ? item.target : item.from;
    const inMap = direction === "out" ? item.inMap : true;
    if (inMap) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.append(relationBadge(item.relation));
      btn.append(direction === "out" ? `${item.label} → ${item.target}` : item.from);
      const meta = document.createElement("span");
      meta.className = "cite-meta";
      meta.textContent = `文件夹：${folderOf(targetPath)}`;
      btn.append(meta);
      btn.addEventListener("click", () => openDoc(targetPath));
      li.append(btn);
    } else {
      const span = document.createElement("span");
      span.className = "plain";
      span.append(relationBadge(item.relation));
      span.append(`${item.label} → ${item.target}（地图外）`);
      const meta = document.createElement("span");
      meta.className = "cite-meta";
      meta.textContent = `文件夹：${folderOf(item.target)}`;
      span.append(meta);
      li.append(span);
    }
    list.append(li);
  }
  if (!list.childNodes.length) {
    const li = document.createElement("li");
    li.className = "plain";
    li.textContent = direction === "out" ? "没有解析到出站文档链接。" : "地图内暂无入站链接。";
    list.append(li);
  }
}

function renderRefs(doc) {
  fillCiteList($("outbound"), doc.outbound || [], "out");
  fillCiteList($("inbound"), doc.inbound || [], "in");
  fillCiteList($("outbound-main"), doc.outbound || [], "out");
  fillCiteList($("inbound-main"), doc.inbound || [], "in");
}

async function openDoc(path, highlightPath) {
  const doc = state.byPath.get(path);
  if (!doc) return;
  const canonical = doc.kind === "alias" ? state.byPath.get(doc.aliasOf) : doc;
  if (!canonical) return;
  state.current = highlightPath || canonical.path;
  $("empty-state").hidden = true;
  $("doc-view").hidden = false;
  $("doc-path").textContent = canonical.path + (doc.kind === "alias" ? `（由 ${doc.path} 打开）` : "");
  $("doc-title").textContent = canonical.title;
  const kindLabel = KIND_LABEL[canonical.kind] || canonical.kind;
  $("doc-kind").textContent = `${kindLabel} · 所在文件夹：${folderOf(canonical.path)}` + (canonical.lang === "zh" ? " · 中文原文" : " · 英文原文");
  const pair = $("pair-switch");
  if (canonical.pairOf && state.byPath.has(canonical.pairOf)) {
    pair.hidden = false;
    pair.replaceChildren();
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = canonical.lang === "zh" ? `打开英文页 ${canonical.pairOf}` : `打开中文页 ${canonical.pairOf}`;
    btn.addEventListener("click", () => openDoc(canonical.pairOf));
    pair.append(btn);
  } else {
    pair.hidden = true;
    pair.replaceChildren();
  }
  const note = $("doc-body-note");
  if (canonical.bodyNote === "archived-excerpt") {
    note.hidden = false;
    note.textContent = "归档正文未全文收录。此处显示从该文件摘出的标题、状态和问题摘要。被地图内文档引用的归档笔记会打开全文。";
  } else if (canonical.bodyNote === "archived-cited-full") {
    note.hidden = false;
    note.textContent = "这是被地图内文档引用的归档笔记，因此收录全文。归档文本仍是冻结历史，不是现行权威。";
  } else {
    note.hidden = true;
    note.textContent = "";
  }
  $("doc-summary").textContent = canonical.summary;
  renderRefs(canonical);
  history.replaceState(null, "", `#${encodeURIComponent(canonical.path)}`);
  revealCurrent(state.current);

  if (canonical.contentFile) {
    const res = await fetch(`data/content/${canonical.contentFile}`);
    const text = await res.text();
    renderMarkdown(canonical.path, text);
  } else {
    $("doc-content").textContent = "";
  }
}

function renderMeta() {
  const s = state.catalog.specimen;
  const c = state.catalog.counts;
  $("specimen-meta").innerHTML = `
    <div><dt>仓库</dt><dd><a href="${s.repo}" target="_blank" rel="noreferrer">${s.repo.replace("https://github.com/", "")}</a></dd></div>
    <div><dt>提交</dt><dd>${s.commit}</dd></div>
    <div><dt>时间</dt><dd>${s.commitTime}</dd></div>
    <div><dt>文档</dt><dd>${c.documents} 份，其中中文 ${c.chineseDocuments || 0}，归档英文 ${c.archivedTotal}（全文 ${c.archivedFull} / 摘录 ${c.archivedExcerpt}）</dd></div>
  `;
  $("scope-note").textContent =
    `归档策略：展示完整归档树（英文 ${c.archivedTotal} 篇及其中文对照）。被地图内文档引用的归档笔记打开全文；其余打开时只显示从该文件摘出的标题、状态和问题摘要。未纳入：snapshots/session/ 下的夹具 AGENTS.md；产品用户手册、生成目录、upgrade guide、persistence catalog；其余大多数包 README。没有中文对照的指令文件保持英文。`;
}

async function boot() {
  const res = await fetch("data/catalog.json");
  state.catalog = await res.json();
  for (const doc of state.catalog.docs) state.byPath.set(doc.path, doc);
  renderMeta();
  $("tree-search").addEventListener("input", renderTree);
  $("expand-current").addEventListener("click", () => {
    if (state.current) revealCurrent(state.current);
  });
  $("collapse-all").addEventListener("click", () => {
    for (const folder of document.querySelectorAll("details.folder")) folder.open = false;
  });
  renderTree();
  const hash = decodeURIComponent(location.hash.replace(/^#/, ""));
  if (hash && state.byPath.has(hash)) openDoc(hash);
  else openDoc("AGENTS.md");
}

boot().catch((err) => {
  $("empty-state").hidden = false;
  $("empty-state").textContent = "无法加载文档地图：" + err;
});
