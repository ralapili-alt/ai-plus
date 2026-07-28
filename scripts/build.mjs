import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const contentDir = path.join(root, "content");
const publicDir = path.join(root, "public");
const assetVersion = "20260728-product-art-v2";

const esc = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

function frontmatter(source) {
  if (!source.startsWith("---\n")) return [{}, source.trim()];
  const end = source.indexOf("\n---\n", 4);
  if (end < 0) return [{}, source.trim()];

  const data = {};
  let activeList = null;
  for (const line of source.slice(4, end).split("\n")) {
    const item = line.match(/^\s*-\s+(.+)$/);
    if (item && activeList) {
      data[activeList].push(item[1].trim());
      continue;
    }

    const pair = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!pair) continue;
    const [, key, raw] = pair;
    data[key] = raw ? raw.replace(/^["']|["']$/g, "") : [];
    activeList = raw ? null : key;
  }

  return [data, source.slice(end + 5).trim()];
}

function inline(text) {
  const saved = [];
  const keep = (html) => {
    const token = `__AI_PLUS_INLINE_${saved.length}__`;
    saved.push(html);
    return token;
  };

  return esc(text)
    .replace(/`([^`]+)`/g, (_, code) => keep(`<code>${code}</code>`))
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) =>
      keep(`<a href="${href.replace(/\.md(?=($|#))/i, ".html")}">${label}</a>`),
    )
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, (_, href, label) =>
      keep(`<a href="${encodeURI(href.trim())}.html">${label.trim()}</a>`),
    )
    .replace(/\[\[([^\]]+)\]\]/g, (_, href) =>
      keep(`<a href="${encodeURI(href.trim())}.html">${href.trim()}</a>`),
    )
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/__AI_PLUS_INLINE_(\d+)__/g, (_, index) => saved[Number(index)]);
}

function markdown(source) {
  const out = [];
  let paragraph = [];
  let list = null;

  const flushParagraph = () => {
    if (!paragraph.length) return;
    out.push(`<p>${inline(paragraph.join(" "))}</p>`);
    paragraph = [];
  };
  const closeList = () => {
    if (!list) return;
    out.push(`</${list}>`);
    list = null;
  };

  for (const line of source.replaceAll("\r\n", "\n").split("\n")) {
    if (!line.trim()) {
      flushParagraph();
      closeList();
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      closeList();
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      continue;
    }

    const unordered = line.match(/^\s*[-*]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+\.\s+(.+)$/);
    if (unordered || ordered) {
      flushParagraph();
      const next = unordered ? "ul" : "ol";
      if (list !== next) {
        closeList();
        list = next;
        out.push(`<${list}>`);
      }
      out.push(`<li>${inline((unordered || ordered)[1])}</li>`);
      continue;
    }

    paragraph.push(line.trim());
  }

  flushParagraph();
  closeList();
  return out.join("\n");
}

function page({ title, description, body, prefix = "" }) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${esc(description || "AI、设计与创业知识站")}">
  <title>${esc(title)} · AI +1</title>
  <link rel="stylesheet" href="${prefix}assets/style.css?v=${assetVersion}">
</head>
<body>
  <header class="site-header shell">
    <a class="brand" href="${prefix}index.html">AI +1</a>
    <span class="tagline">AI · Design · Startup</span>
  </header>
  <main class="shell">${body}</main>
  <footer class="site-footer shell">Built from Obsidian · Updated by GitHub Actions</footer>
</body>
</html>`;
}

function fdHomePage({ title, description }) {
  const feedData = {
    ai: [
      {
        type: "飞翔7号",
        title: "正在读取飞翔7号最新日报",
        summary: "页面会从飞翔7号首页发现并汇总最近多期日报。",
        time: "",
        href: "https://yehloolau-afk.github.io/ai-news-station/",
      },
    ],
    video: [
      {
        type: "飞翔7号",
        title: "正在筛选视频相关内容",
        summary: "视频 Tab 会从最近多期日报中筛选视频、影像和多模态相关条目。",
        time: "",
        href: "https://yehloolau-afk.github.io/ai-news-station/",
      },
    ],
    design: [
      {
        type: "飞翔7号",
        title: "正在筛选设计相关内容",
        summary: "设计 Tab 会从最近多期日报中筛选产品、体验、设计和视觉相关条目。",
        time: "",
        href: "https://yehloolau-afk.github.io/ai-news-station/",
      },
    ],
  };

  const products = [
    {
      id: "miao",
      name: "秒创",
      title: "AI 自动生图工具",
      summary: "个性化用户设计，活动主图、资源位、传播图、批量生成多版本，适配司乘两端。",
      keywords: ["秒", "创"],
      href: "http://miao.intra.xiaojukeji.com/",
      kicker: "MIAO CREATE / IMAGE SYSTEM",
      ornament: `assets/reference-shopify/1.png?v=${assetVersion}`,
      tone: "color",
    },
    {
      id: "ying",
      name: "影创",
      title: "AI 自动化视频创作",
      summary: "有好的想法，合规审查约束条件已写入，在这些缝隙中找到创意和营销爆点的突破口。",
      keywords: ["影", "创"],
      href: "http://10.190.43.171:8090/clip-studio-prototype/index.html",
      kicker: "YING CREATE / MOTION SYSTEM",
      ornament: `assets/reference-shopify/2.png?v=${assetVersion}`,
      tone: "mono",
    },
    {
      id: "yuan",
      name: "元创",
      title: "UX for Products",
      summary: "把产品体验的设计、协作和迭代放进同一个工作台。",
      keywords: ["元", "创"],
      href: "http://10.190.33.81:5173/",
      kicker: "YUAN CREATE / PRODUCT EXPERIENCE",
      ornament: `assets/reference-shopify/3.png?v=${assetVersion}`,
      tone: "signal",
    },
  ];

  const dockLinks = [
    {
      name: "秒创",
      enName: "AI Image Studio",
      href: "http://miao.intra.xiaojukeji.com/",
    },
    {
      name: "影创",
      enName: "AI Video Studio",
      href: "http://10.190.43.171:8090/clip-studio-prototype/index.html",
    },
    {
      name: "元创",
      enName: "UX for Products",
      href: "http://10.190.33.81:5173/",
    },
    {
      name: "万相门工具大全",
      enName: "Tool Directory",
      href: "http://ying.intra.xiaojukeji.com/",
    },
    {
      name: "FD+AI 放大器",
      enName: "FD+ AI Amplifier",
      href: "https://cooper.didichuxing.com/knowledge/2202213537030/2207046830798",
    },
    {
      name: "coding入门",
      enName: "Coding Starter",
      href: "https://lmqinsydney-lab.github.io/coding-learning/#/",
    },
  ];

  const feedSources = {
    ai: "https://yehloolau-afk.github.io/ai-news-station/",
    video: "https://yehloolau-afk.github.io/ai-news-station/",
    design: "https://yehloolau-afk.github.io/ai-news-station/",
  };

  const feedSourceLinks = {
    ai: "https://yehloolau-afk.github.io/ai-news-station/",
    video: "https://yehloolau-afk.github.io/ai-news-station/",
    design: "https://yehloolau-afk.github.io/ai-news-station/",
  };

  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${esc(description)}">
  <title>${esc(title)} · FD+</title>
  <link rel="icon" href="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==">
  <link rel="stylesheet" href="assets/style.css?v=${assetVersion}">
</head>
<body class="fd-site">
  <canvas id="canvas" class="fluid-grid-canvas" aria-hidden="true"></canvas>
  <main class="fd-shell">
    <header class="fd-header" aria-label="FD+ header">
      <a class="fd-brand" href="index.html" aria-label="FD+ Design Team 首页">
        <span class="fd-mark" aria-hidden="true">
          <img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==" data-b64-src="assets/fd-logo.b64" data-mime="image/png" width="424" height="116" alt="">
        </span>
        <span class="fd-script">FD+ Design Team</span>
      </a>
    </header>

    <section class="fd-layout" aria-label="FD+ minisite framework">
      <section class="product-stage" aria-labelledby="fd-title">
        <h1 class="visually-hidden" id="fd-title">FD+ 工具推荐</h1>

        <div class="product-stage-deck tone-${products[0].tone}" data-product-stage aria-live="polite">
          <div class="stage-ornament" aria-hidden="true">
            <span class="stage-orbit"></span>
            <img class="stage-ornament-media" data-stage-ornament src="${products[0].ornament}" alt="">
            <span class="stage-particles"></span>
          </div>

          <div class="stage-copy-wrap">
            <p class="stage-kicker" data-product-kicker>${products[0].kicker}</p>
            <a class="stage-copy" data-product-link href="${products[0].href}" target="_blank" rel="noreferrer" aria-label="打开${products[0].name}">
              <h2 class="stage-product-name" data-product-name aria-label="${products[0].name}">
                <span class="stage-name-primary" data-product-name-primary data-word="${products[0].keywords[0]}">${products[0].keywords[0]}</span>
                <span class="stage-name-secondary" data-product-name-secondary>${products[0].keywords[1]}</span>
              </h2>
              <p class="stage-product-title" data-product-title>${products[0].title}</p>
              <p class="stage-product-summary" data-product-summary>${products[0].summary}</p>
            </a>
          </div>

          <div class="stage-control-row" aria-label="产品切换">
            <button class="stage-arrow" type="button" data-stage-prev aria-label="上一个产品"><span aria-hidden="true">←</span></button>
            <button class="stage-arrow" type="button" data-stage-next aria-label="下一个产品"><span aria-hidden="true">→</span></button>
          </div>
        </div>
      </section>

      <aside class="feed-panel" aria-label="AI、视频、设计资讯 Feed">
        <div class="feed-date">
          <span data-feed-date>Loading</span>
          <div class="feed-actions">
            <button class="feed-refresh" type="button">刷新</button>
            <a data-feed-source-link href="${feedSourceLinks.ai}" target="_blank" rel="noreferrer">浏览器查看</a>
          </div>
        </div>
        <div class="feed-tabs" role="tablist" aria-label="资讯分类">
          <button class="feed-tab is-active" type="button" role="tab" aria-selected="true" data-tab="ai"><span>AI</span></button>
          <button class="feed-tab" type="button" role="tab" aria-selected="false" data-tab="video"><span>视频</span></button>
          <button class="feed-tab" type="button" role="tab" aria-selected="false" data-tab="design"><span>设计</span></button>
        </div>
        <div class="feed-list" aria-live="polite"></div>
      </aside>
    </section>

    <nav class="tool-dock" aria-label="FD+ content shortcuts">
      ${dockLinks
        .map(
          (link) => `<a href="${link.href}"${link.href.startsWith("#") ? "" : ' target="_blank" rel="noreferrer"'}>
        <strong>${link.name}</strong>
        <span>${link.enName}</span>
      </a>`,
        )
        .join("")}
    </nav>
  </main>

  <script type="module">
    const feedData = ${JSON.stringify(feedData)};
    const feedSources = ${JSON.stringify(feedSources)};
    const feedSourceLinks = ${JSON.stringify(feedSourceLinks)};
    const products = ${JSON.stringify(products)};
    const feedList = document.querySelector(".feed-list");
    const tabButtons = Array.from(document.querySelectorAll(".feed-tab"));
    const feedDate = document.querySelector("[data-feed-date]");
    const feedSourceLink = document.querySelector("[data-feed-source-link]");
    const refreshButton = document.querySelector(".feed-refresh");
    const productName = document.querySelector("[data-product-name]");
    const productNamePrimary = document.querySelector("[data-product-name-primary]");
    const productNameSecondary = document.querySelector("[data-product-name-secondary]");
    const productTitle = document.querySelector("[data-product-title]");
    const productSummary = document.querySelector("[data-product-summary]");
    const productLink = document.querySelector("[data-product-link]");
    const productStage = document.querySelector("[data-product-stage]");
    const productKicker = document.querySelector("[data-product-kicker]");
    const stageOrnament = document.querySelector("[data-stage-ornament]");
    const stagePrev = document.querySelector("[data-stage-prev]");
    const stageNext = document.querySelector("[data-stage-next]");
    const fluidCanvas = document.querySelector(".fluid-grid-canvas");
    let productIndex = 0;
    let productTimer = 0;
    let stageSwapTimer = 0;
    let activeFeedTab = "ai";

    function hydrateImageAssets() {
      document.querySelectorAll('[data-b64-src]').forEach(async (img) => {
        try {
          const response = await fetch(img.dataset.b64Src, { cache: 'force-cache' });
          if (!response.ok) return;
          const content = (await response.text()).trim();
          img.src = 'data:' + img.dataset.mime + ';base64,' + content;
        } catch (error) {}
      });
    }

    function stripHtml(value) {
      return String(value || "").replace(/<[^>]*>/g, " ").replace(/\\s+/g, " ").trim();
    }

    const liveFeedBase = "https://yehloolau-afk.github.io/ai-news-station/";
    const defaultArchiveBase = new URL("daily/", liveFeedBase).href;
    const dailyPageLimit = 8;
    const minimumCategoryItems = 8;
    let liveFeedCache = null;

    function shortDate(value) {
      const match = String(value || "").match(/(20\\d{2})[-.](\\d{2})[-.](\\d{2})/);
      if (!match) return "";
      return match[2] + "." + match[3];
    }

    function longDate(value) {
      const match = String(value || "").match(/(20\\d{2})[-.](\\d{2})[-.](\\d{2})/);
      if (!match) return "";
      return match[1] + "." + match[2] + "." + match[3];
    }

    function cacheToken(options) {
      if (options.manual) return String(Date.now());
      return new Date().toISOString().slice(0, 10);
    }

    function withCacheToken(url, token) {
      const parsed = new URL(url, window.location.href);
      parsed.searchParams.set("t", token);
      return parsed.href;
    }

    function findArchiveHref(doc) {
      const archiveLink = Array.from(doc.querySelectorAll("a[href]")).find((anchor) => {
        const href = new URL(anchor.getAttribute("href"), liveFeedBase).href;
        return href.includes("/daily/");
      });
      return archiveLink ? new URL(archiveLink.getAttribute("href"), liveFeedBase).href : defaultArchiveBase;
    }

    function findDailyCandidates(doc, archiveHref) {
      const seen = new Set();
      return Array.from(doc.querySelectorAll("a[href]"))
        .map((anchor) => {
          const text = stripHtml(anchor.textContent);
          const href = new URL(anchor.getAttribute("href"), archiveHref).href;
          const date = (text.match(/20\\d{2}[-.]\\d{2}[-.]\\d{2}/) || href.match(/20\\d{2}-\\d{2}-\\d{2}/) || [""])[0].replaceAll(".", "-");
          return { href, date };
        })
        .filter((item) => {
          if (!item.date || !item.href.includes("/daily/") || seen.has(item.href)) return false;
          seen.add(item.href);
          return true;
        })
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, dailyPageLimit);
    }

    function parseDailyItems(doc, pageUrl, date) {
      const nodes = Array.from(doc.body.querySelectorAll("h2, h3"));
      const items = [];
      let section = "飞翔7号";

      nodes.forEach((node) => {
        const level = node.tagName.toLowerCase();
        if (level === "h2") {
          section = stripHtml(node.textContent).replace(/^#+\\s*/, "") || section;
          return;
        }

        const title = stripHtml(node.textContent);
        if (!title || title.includes("AI 日报")) return;

        const link = node.querySelector("a[href]");
        let summary = "";
        let source = section || "飞翔7号";
        for (let item = node.nextElementSibling; item && !/^H[23]$/i.test(item.tagName); item = item.nextElementSibling) {
          const text = stripHtml(item.textContent);
          if (!text) continue;
          const sourceMatch = text.match(/^来源[:：]\\s*(.+)$/);
          if (sourceMatch) {
            source = sourceMatch[1].slice(0, 18);
            continue;
          }
          if (!summary) summary = text;
        }

        items.push({
          type: source,
          bucket: section,
          title,
          summary: summary.slice(0, 110),
          time: shortDate(date),
          href: link ? new URL(link.getAttribute("href"), pageUrl).href : pageUrl,
        });
      });

      return items.slice(0, 60);
    }

    function filterFeedItems(tab, items) {
      const textFor = (item) => [item.title, item.summary, item.type, item.bucket].join(" ");
      const patterns = {
        video: /视频|影像|短片|剪辑|影视|动作模型|多模态视频|\b(?:video|youtube|sora|veo|runway|pika|kling|muse|imagine)\b/i,
        design: /设计|视觉|图像|界面|交互|用户体验|品牌|美学|排版|原型|创意|动效|图标|\b(?:ux|ui|design|image|figma|krea|midjourney)\b/i,
      };
      if (!patterns[tab]) return items.slice(0, 30);

      const filtered = items.filter((item) => patterns[tab].test(textFor(item)));
      if (filtered.length >= minimumCategoryItems) return filtered.slice(0, 30);

      const filteredLinks = new Set(filtered.map((item) => item.href + "|" + item.title));
      const supplements = items.filter((item) => !filteredLinks.has(item.href + "|" + item.title));
      return filtered.concat(supplements).slice(0, minimumCategoryItems);
    }

    async function fetchLiveFeed(options = {}) {
      const token = cacheToken(options);
      if (liveFeedCache && liveFeedCache.token === token && !options.manual) return liveFeedCache;

      const sourceResponse = await fetch(withCacheToken(liveFeedBase, token), { cache: "no-store" });
      if (!sourceResponse.ok) throw new Error("Feed source HTTP " + sourceResponse.status);
      const sourceDoc = new DOMParser().parseFromString(await sourceResponse.text(), "text/html");
      const archiveHref = findArchiveHref(sourceDoc);

      const archiveResponse = await fetch(withCacheToken(archiveHref, token), { cache: "no-store" });
      if (!archiveResponse.ok) throw new Error("Daily index HTTP " + archiveResponse.status);
      const archiveDoc = new DOMParser().parseFromString(await archiveResponse.text(), "text/html");
      const candidates = findDailyCandidates(archiveDoc, archiveHref);
      if (!candidates.length) throw new Error("Daily pages missing");

      const dailyItems = await Promise.all(candidates.map(async (candidate) => {
        try {
          const pageResponse = await fetch(withCacheToken(candidate.href, token), { cache: "no-store" });
          if (!pageResponse.ok) return [];
          const pageDoc = new DOMParser().parseFromString(await pageResponse.text(), "text/html");
          return parseDailyItems(pageDoc, candidate.href, candidate.date);
        } catch (error) {
          return [];
        }
      }));

      const seenItems = new Set();
      const items = dailyItems.flat().filter((item) => {
        const key = item.href + "|" + item.title;
        if (seenItems.has(key)) return false;
        seenItems.add(key);
        return true;
      });
      if (!items.length) throw new Error("Daily items missing");

      liveFeedCache = {
        token,
        date: candidates[0].date,
        label: longDate(candidates[0].date),
        href: liveFeedBase,
        issueCount: candidates.length,
        items,
      };
      return liveFeedCache;
    }

    function renderFeed(tab) {
      feedList.innerHTML = feedData[tab].map((item) => {
        return '<a class="feed-item" href="' + item.href + '" target="_blank" rel="noreferrer">' +
          '<div class="feed-item-meta"><span>' + item.type + '</span>' + (item.time ? '<time>' + item.time + '</time>' : '') + '</div>' +
          '<h3>' + item.title + '</h3>' +
          '<p>' + item.summary + '</p>' +
          '<span class="feed-more">查看原文</span>' +
        '</a>';
      }).join("");
    }

    async function loadFeed(tab, options = {}) {
      activeFeedTab = tab;
      if (feedSourceLink && feedSourceLinks[tab]) feedSourceLink.href = feedSourceLinks[tab];

      if (options.manual) refreshButton.textContent = "刷新中";
      try {
        const liveFeed = await fetchLiveFeed(options);
        feedData[tab] = filterFeedItems(tab, liveFeed.items);
        feedDate.textContent = liveFeed.label ? "飞翔7号 · " + liveFeed.label + " · 近" + liveFeed.issueCount + "期" : "飞翔7号 · Live";
        if (feedSourceLink) feedSourceLink.href = feedSourceLinks[tab] || liveFeed.href;
        renderFeed(tab);
      } catch (error) {
        feedDate.textContent = "飞翔7号 · 暂无更新";
        Object.values(feedData).flat().forEach((item) => {
          item.time = "";
          item.href = feedSourceLinks[tab] || liveFeedBase;
        });
        renderFeed(tab);
      } finally {
        refreshButton.textContent = "刷新";
      }
    }

    function setProduct(index, options = {}) {
      productIndex = (index + products.length) % products.length;
      const product = products[productIndex];
      const applyProduct = () => {
        productStage.className = "product-stage-deck tone-" + product.tone;
        productStage.dataset.product = product.id;
        stageOrnament.src = product.ornament;
        productKicker.textContent = product.kicker;
        productName.setAttribute("aria-label", product.name);
        productNamePrimary.textContent = product.keywords[0];
        productNamePrimary.dataset.word = product.keywords[0];
        productNameSecondary.textContent = product.keywords[1];
        productTitle.textContent = product.title;
        productSummary.textContent = product.summary;
        productLink.href = product.href;
        productLink.setAttribute("aria-label", "打开" + product.name);
      };

      window.clearTimeout(stageSwapTimer);
      if (options.initial) {
        applyProduct();
      } else {
        productStage.classList.add("is-switching");
        stageSwapTimer = window.setTimeout(() => {
          applyProduct();
          window.requestAnimationFrame(() => productStage.classList.remove("is-switching"));
        }, 190);
      }

    }

    function stopProductTimer() {
      window.clearInterval(productTimer);
      productTimer = 0;
    }

    function startProductTimer() {
      stopProductTimer();
      productTimer = window.setInterval(() => {
        setProduct(productIndex + 1);
      }, 5000);
    }

    function changeProduct(delta) {
      setProduct(productIndex + delta);
      startProductTimer();
    }

    function setupProductStage() {
      if (!productStage) return;
      let pointerStart = null;
      let didSwipe = false;

      productStage.addEventListener("pointermove", (event) => {
        const rect = productStage.getBoundingClientRect();
        const x = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
        const y = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
        productStage.style.setProperty("--stage-x", String(Math.max(-0.5, Math.min(0.5, x))));
        productStage.style.setProperty("--stage-y", String(Math.max(-0.5, Math.min(0.5, y))));
      }, { passive: true });

      productStage.addEventListener("pointerleave", () => {
        productStage.style.setProperty("--stage-x", "0");
        productStage.style.setProperty("--stage-y", "0");
        startProductTimer();
      });

      productStage.addEventListener("pointerdown", (event) => {
        pointerStart = { x: event.clientX, y: event.clientY };
        didSwipe = false;
      }, { passive: true });

      productStage.addEventListener("pointerup", (event) => {
        if (!pointerStart) return;
        const deltaX = event.clientX - pointerStart.x;
        const deltaY = event.clientY - pointerStart.y;
        pointerStart = null;
        if (Math.abs(deltaX) < 46 || Math.abs(deltaX) < Math.abs(deltaY)) return;
        didSwipe = true;
        changeProduct(deltaX < 0 ? 1 : -1);
      }, { passive: true });

      productLink.addEventListener("click", (event) => {
        if (!didSwipe) return;
        event.preventDefault();
        didSwipe = false;
      });

      productStage.addEventListener("click", (event) => {
        if (didSwipe) {
          didSwipe = false;
          return;
        }
        if (event.target.closest(".stage-arrow, [data-product-link]")) return;
        window.open(productLink.href, "_blank", "noopener,noreferrer");
      });
    }

    stagePrev.addEventListener("click", () => changeProduct(-1));
    stageNext.addEventListener("click", () => changeProduct(1));

    async function startFluidGrid() {
      if (!fluidCanvas) return;

      try {
        const [THREE, skyModule] = await Promise.all([
          import("https://cdn.skypack.dev/three@0.136.0"),
          import("https://cdn.skypack.dev/three@0.136.0/examples/jsm/objects/Sky.js"),
        ]);
        const { Sky } = skyModule;

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
        const backgroundOffset = 200;
        const renderHeight = () => window.innerHeight + backgroundOffset;
        const renderer = new THREE.WebGLRenderer({ canvas: fluidCanvas, antialias: true, powerPreference: "high-performance" });
        renderer.setSize(window.innerWidth, renderHeight());
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.34;

        const sky = new Sky();
        sky.scale.setScalar(10000);
        scene.add(sky);

        const skyUniforms = sky.material.uniforms;
        skyUniforms.turbidity.value = 10;
        skyUniforms.rayleigh.value = 5;
        skyUniforms.mieCoefficient.value = 0.005;
        skyUniforms.mieDirectionalG.value = 0.8;

        const sunPosition = new THREE.Vector3();
        const sunLight = new THREE.DirectionalLight(0xffffff, 1.6);
        scene.add(sunLight);
        scene.add(new THREE.AmbientLight(0xffffff, 0.16));

        const waterGeo = new THREE.PlaneGeometry(500, 500, 150, 150);
        const waterMat = new THREE.MeshStandardMaterial({
          color: 0x001e0f,
          roughness: 0.1,
          metalness: 0.95,
        });
        const water = new THREE.Mesh(waterGeo, waterMat);
        water.rotation.x = -Math.PI / 2;
        water.position.y = -5;
        scene.add(water);

        camera.aspect = window.innerWidth / renderHeight();
        camera.updateProjectionMatrix();
        camera.position.set(0, 5, 50);
        camera.lookAt(0, 0, -100);

        let mouseY = -0.04;
        let frame = 0;
        const clock = new THREE.Clock();
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        function updateSun() {
          const phi = THREE.MathUtils.degToRad(90 - (mouseY * 20 + 2));
          const theta = THREE.MathUtils.degToRad(180);
          sunPosition.setFromSphericalCoords(1, phi, theta);
          sky.material.uniforms.sunPosition.value.copy(sunPosition);
          sunLight.position.copy(sunPosition).multiplyScalar(100);

          const elevation = 90 - THREE.MathUtils.radToDeg(phi);
          if (elevation > 5) {
            renderer.toneMappingExposure = 0.34;
          } else if (elevation > -5) {
            renderer.toneMappingExposure = THREE.MathUtils.lerp(0.08, 0.34, (elevation + 5) / 10);
          } else {
            renderer.toneMappingExposure = 0.08;
          }
        }

        function animate() {
          frame = window.requestAnimationFrame(animate);
          const time = reducedMotion ? 0.5 : clock.getElapsedTime();
          const positionAttribute = waterGeo.attributes.position;

          for (let i = 0; i < positionAttribute.count; i += 1) {
            const u = positionAttribute.getX(i);
            const v = positionAttribute.getY(i);
            const z =
              Math.sin(u * 0.1 + time * 1.5) * 1.2 +
              Math.cos(v * 0.1 + time * 1.5) * 1.2;
            positionAttribute.setZ(i, z);
          }

          waterGeo.computeVertexNormals();
          positionAttribute.needsUpdate = true;
          updateSun();
          renderer.render(scene, camera);
        }

        function resize() {
          camera.aspect = window.innerWidth / renderHeight();
          camera.updateProjectionMatrix();
          renderer.setSize(window.innerWidth, renderHeight());
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        }

        window.addEventListener("resize", resize);
        window.addEventListener("pointermove", (event) => {
          mouseY = THREE.MathUtils.clamp((event.clientY / Math.max(1, window.innerHeight) - 0.5) * 0.45, -0.18, 0.12);
        }, { passive: true });

        updateSun();
        animate();
        window.addEventListener("pagehide", () => {
          window.cancelAnimationFrame(frame);
          renderer.dispose();
          waterGeo.dispose();
          waterMat.dispose();
        }, { once: true });
      } catch (error) {
        console.warn("Three.js background failed to load", error);
      }
    }

    tabButtons.forEach((button) => {
      button.addEventListener("click", () => {
        tabButtons.forEach((item) => {
          item.classList.toggle("is-active", item === button);
          item.setAttribute("aria-selected", String(item === button));
        });
        loadFeed(button.dataset.tab);
      });
    });

    refreshButton.addEventListener("click", () => {
      loadFeed(activeFeedTab, { manual: true });
    });

    hydrateImageAssets();
    setProduct(0, { initial: true });
    setupProductStage();
    startProductTimer();
    loadFeed("ai");
    startFluidGrid();
  </script>
</body>
</html>`;
}

function filesByExtension(dir, extensions, base = "") {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(dir, entry.name);
    const relative = path.posix.join(base, entry.name);
    if (entry.isDirectory()) return filesByExtension(absolute, extensions, relative);
    return entry.isFile() && extensions.some((extension) => entry.name.endsWith(extension))
      ? [{ absolute, relative }]
      : [];
  });
}

function htmlTitle(source, fallback) {
  const match = source.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? match[1].replace(/\s+/g, " ").trim() : fallback;
}

function copyDirectory(source, destination) {
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (entry.isDirectory()) {
      copyDirectory(from, to);
    } else if (entry.isFile()) {
      fs.copyFileSync(from, to);
    }
  }
}

fs.rmSync(publicDir, { recursive: true, force: true });
fs.mkdirSync(path.join(publicDir, "assets"), { recursive: true });
copyDirectory(path.join(root, "static"), path.join(publicDir, "assets"));
const fdLogoPath = path.join(publicDir, "assets", "fd-logo.png");
if (fs.existsSync(fdLogoPath)) {
  fs.writeFileSync(path.join(publicDir, "assets", "fd-logo.b64"), fs.readFileSync(fdLogoPath).toString("base64"));
}

const articles = [];
for (const file of filesByExtension(contentDir, [".md"])) {
  if (file.relative === "index.md") continue;
  const [meta, body] = frontmatter(fs.readFileSync(file.absolute, "utf8"));
  const title = meta.title || body.match(/^#\s+(.+)$/m)?.[1] || path.basename(file.relative, ".md");
  const href = file.relative.replace(/\.md$/i, ".html");
  const prefix = "../".repeat(href.split("/").length - 1);
  const tags = Array.isArray(meta.tags) ? meta.tags : [];
  const tagHtml = tags.map((tag) => `<span class="tag">${esc(tag)}</span>`).join("");

  fs.mkdirSync(path.dirname(path.join(publicDir, href)), { recursive: true });
  fs.writeFileSync(
    path.join(publicDir, href),
    page({
      title,
      description: meta.description,
      prefix,
      body: `<article class="article">
        <a class="back" href="${prefix}index.html">← 返回首页</a>
        <p class="eyebrow">${esc(meta.date || "NOTE")}</p>
        <div class="content">${markdown(body)}</div>
        <div class="tags">${tagHtml}</div>
      </article>`,
    }),
  );
  articles.push({ title, href: encodeURI(href), date: meta.date || "", description: meta.description || "" });
}

for (const file of filesByExtension(contentDir, [".html", ".htm"])) {
  const source = fs.readFileSync(file.absolute, "utf8");
  const title = htmlTitle(source, path.basename(file.relative, path.extname(file.relative)));
  const target = path.join(publicDir, file.relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, source);
  articles.push({
    title,
    href: encodeURI(file.relative),
    date: "",
    description: "自定义 HTML 页面",
  });
}

articles.sort((a, b) => String(b.date).localeCompare(String(a.date), "zh-CN"));
const [homeMeta] = frontmatter(fs.readFileSync(path.join(contentDir, "index.md"), "utf8"));

fs.writeFileSync(
  path.join(publicDir, "index.html"),
  fdHomePage({
    title: homeMeta.title || "AI +1",
    description: homeMeta.description,
  }),
);
fs.writeFileSync(path.join(publicDir, ".nojekyll"), "");
console.log(`Built ${articles.length + 1} pages into public/`);
