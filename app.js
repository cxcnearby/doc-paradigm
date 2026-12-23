const KIND_LABEL = {
  "human-entry": "人类入口",
  agents: "standing orders",
  alias: "CLAUDE.md 别名",
  docs: "项目文档",
  guideline: "Core Guidelines",
  defensive: "Defensive patterns",
  cookbook: "Cookbook",
  subsystem: "Subsystem 参考",
  "notes-index": "Agent Notes 规则",
  note: "Agent Note",
  skill: "开发 skill",
  "skill-ref": "Skill 参考",
  "package-contract": "包 README 合同",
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

function folderTree(paths) {
  const root = { name: "", children: new Map(), files: [] };
  for (const path of paths) {
    const parts = path.split("/");
    let node = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!node.children.has(part)) {
        node.children.set(part, { name: part, children: new Map(), files: [] });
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

function renderTreeNode(node, q, parentPath) {
  const wrap = document.createElement("div");
  const childFolders = [...node.children.values()].sort((a, b) => a.name.localeCompare(b.name));
  const files = node.files
    .map((p) => state.byPath.get(p))
    .filter((d) => matchesQuery(d, q))
    .sort((a, b) => pairSortKey(a.path).localeCompare(pairSortKey(b.path)));

  for (const child of childFolders) {
    const childPath = parentPath ? `${parentPath}/${child.name}` : child.name;
    const rendered = renderTreeNode(child, q, childPath);
    if (!rendered) continue;
    const details = document.createElement("details");
    details.className = "folder";
    details.open = Boolean(q) || ["docs", ".agents", "packages"].includes(child.name) || parentPath === "";
    if (parentPath === "" && child.name.startsWith(".")) details.open = true;
    const summary = document.createElement("summary");
    summary.textContent = child.name + "/";
    details.append(summary);
    const kids = document.createElement("div");
    kids.className = "children";
    kids.append(rendered);
    details.append(kids);
    wrap.append(details);
  }

  for (const doc of files) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = doc.kind === "alias" ? "alias-link" : doc.lang === "zh" ? "doc-link zh-link" : "doc-link";
    btn.dataset.path = doc.path;
    const name = doc.path.split("/").pop();
    btn.textContent = name;
    if (doc.bodyNote === "archived-excerpt") {
      const badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = "摘要正文";
      btn.append(badge);
    }
    btn.addEventListener("click", () => openDoc(doc.kind === "alias" ? doc.aliasOf : doc.path, doc.path));
    wrap.append(btn);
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
  const rendered = renderTreeNode(tree, q, "");
  if (rendered) nav.append(rendered);
}

function markActive(path) {
  for (const el of document.querySelectorAll(".doc-link, .alias-link, .zh-link")) {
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
    if (hit.inMap) return { type: "map", path: hit.target };
    return { type: "offmap", path: hit.target, href };
  }
  return { type: "offmap", path: clean, href };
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

function renderRefs(doc) {
  const out = $("outbound");
  const inn = $("inbound");
  out.replaceChildren();
  inn.replaceChildren();

  const seenOut = new Set();
  for (const item of doc.outbound || []) {
    const key = item.target + "|" + item.label;
    if (seenOut.has(key)) continue;
    seenOut.add(key);
    const li = document.createElement("li");
    if (item.inMap) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = `${item.label} → ${item.target}`;
      btn.addEventListener("click", () => openDoc(item.target));
      li.append(btn);
    } else {
      const span = document.createElement("span");
      span.className = "plain";
      span.textContent = `${item.label} → ${item.target}（地图外）`;
      li.append(span);
    }
    out.append(li);
  }
  if (!out.childNodes.length) {
    const li = document.createElement("li");
    li.className = "plain";
    li.textContent = "没有解析到出站文档链接。";
    out.append(li);
  }

  const seenIn = new Set();
  for (const item of doc.inbound || []) {
    if (seenIn.has(item.from)) continue;
    seenIn.add(item.from);
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.innerHTML = `${escapeHtml(item.from)}<span class="from">${escapeHtml(item.label)}</span>`;
    btn.addEventListener("click", () => openDoc(item.from));
    li.append(btn);
    inn.append(li);
  }
  if (!inn.childNodes.length) {
    const li = document.createElement("li");
    li.className = "plain";
    li.textContent = "地图内暂无入站链接。";
    inn.append(li);
  }
}

async function openDoc(path, highlightPath) {
  const doc = state.byPath.get(path);
  if (!doc) return;
  const canonical = doc.kind === "alias" ? state.byPath.get(doc.aliasOf) : doc;
  if (!canonical) return;
  state.current = canonical.path;
  $("empty-state").hidden = true;
  $("doc-view").hidden = false;
  $("doc-path").textContent = canonical.path + (doc.kind === "alias" ? `（由 ${doc.path} 打开）` : "");
  $("doc-title").textContent = canonical.title;
  const kindLabel = KIND_LABEL[canonical.kind] || canonical.kind;
  $("doc-kind").textContent = canonical.lang === "zh" ? `${kindLabel} · 中文` : kindLabel;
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
    note.textContent = "归档正文未全文收录。此处显示从该文件摘出的标题、状态和 Problem 摘要。被 standing documents 引用的归档笔记会打开全文。";
  } else if (canonical.bodyNote === "archived-cited-full") {
    note.hidden = false;
    note.textContent = "这是被地图内文档引用的归档笔记，因此收录全文。归档文本仍是冻结历史，不是现行权威。";
  } else {
    note.hidden = true;
    note.textContent = "";
  }
  $("doc-summary").textContent = canonical.summary;
  renderRefs(canonical);
  markActive(highlightPath || canonical.path);
  history.replaceState(null, "", `#${encodeURIComponent(canonical.path)}`);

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
  $("scope-note").textContent = state.catalog.scope.archivedPolicy + " 未纳入：" + state.catalog.scope.omitted.join("；") + "。";
}

async function boot() {
  const res = await fetch("data/catalog.json");
  state.catalog = await res.json();
  for (const doc of state.catalog.docs) state.byPath.set(doc.path, doc);
  renderMeta();
  renderTree();
  $("tree-search").addEventListener("input", renderTree);
  const hash = decodeURIComponent(location.hash.replace(/^#/, ""));
  if (hash && state.byPath.has(hash)) openDoc(hash);
  else openDoc("AGENTS.md");
}

boot().catch((err) => {
  $("empty-state").hidden = false;
  $("empty-state").textContent = "无法加载文档地图：" + err;
});
