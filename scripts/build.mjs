import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { Marked } from 'marked';
import hljs from 'highlight.js';
import katex from 'katex';

const ROOT = process.cwd();
const POSTS_DIR = path.join(ROOT, 'content', 'posts');
const ASSETS_DIR = path.join(ROOT, 'src', 'assets');
const DIST_DIR = path.join(ROOT, 'dist');

const SITE = {
  title: 'Linuxbo学习空间',
  subtitle: '记录编程、AI、网络与 LaTeX 的持续学习与实践成果',
  author: 'Linuxbo',
  repoUrl: 'https://github.com/fxchby/linuxbo-learning-space',
};

const CATEGORIES = [
  {
    name: '编程',
    slug: 'programming',
    css: 'cat-programming',
    icon: '</>',
    desc: '语言基础、脚本工具、开发工作流与工程实践',
  },
  {
    name: 'AI',
    slug: 'ai',
    css: 'cat-ai',
    icon: '✦',
    desc: '大语言模型、Prompt 工程、Agent 与效率工具',
  },
  {
    name: '网络',
    slug: 'network',
    css: 'cat-network',
    icon: '⇄',
    desc: '家庭网络、VLAN、DNS、Docker 与自托管服务',
  },
  {
    name: 'LaTeX',
    slug: 'latex',
    css: 'cat-latex',
    icon: '∑',
    desc: '数学公式排版、学术文档模板与实用宏包',
  },
];

const CAT_BY_NAME = new Map(CATEGORIES.map((c) => [c.name, c]));

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyDir(src, dest) {
  ensureDir(dest);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[m]));
}

function slugifyHeading(text) {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-') || 'section';
}

function estimateReadingMinutes(text) {
  const cnChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
  const enWords = (text.replace(/[\u4e00-\u9fa5]/g, ' ').match(/[A-Za-z0-9_]+/g) || []).length;
  return Math.max(1, Math.ceil(cnChars / 320 + enWords / 180));
}

function stripMarkdown(md) {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]+\$/g, ' ')
    .replace(/[#>*_~\-\[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Protect fenced code blocks and inline code, render LaTeX math via KaTeX,
 * then restore placeholders after Markdown parsing.
 */
function renderMarkdownWithKatex(rawMd) {
  const mathPlaceholders = [];
  const codePlaceholders = [];

  // 1. Temporarily mask fenced code blocks and inline code so $ inside code is untouched
  let text = rawMd.replace(/```[\s\S]*?```/g, (match) => {
    const idx = codePlaceholders.push(match) - 1;
    return `@@CODE_BLOCK_${idx}@@`;
  });

  text = text.replace(/`[^`\n]+`/g, (match) => {
    const idx = codePlaceholders.push(match) - 1;
    return `@@CODE_INLINE_${idx}@@`;
  });

  // 2. Extract and render display math $$...$$
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) => {
    const rendered = katex.renderToString(expr.trim(), {
      displayMode: true,
      throwOnError: false,
    });
    const idx = mathPlaceholders.push(`<div class="math-display">${rendered}</div>`) - 1;
    return `\n\n@@MATH_${idx}@@\n\n`;
  });

  // 3. Extract and render inline math $...$
  text = text.replace(/(^|[^\\$])\$(?!\s)([^$\n]+?)(?<!\s)\$/g, (_, prefix, expr) => {
    const rendered = katex.renderToString(expr.trim(), {
      displayMode: false,
      throwOnError: false,
    });
    const idx = mathPlaceholders.push(rendered) - 1;
    return `${prefix}@@MATH_${idx}@@`;
  });

  // 4. Restore code before marked parses it
  text = text.replace(/@@CODE_(?:BLOCK|INLINE)_(\d+)@@/g, (_, i) => codePlaceholders[Number(i)]);

  // 5. Parse Markdown with custom renderer (TOC + code copy header + hljs)
  const toc = [];
  const usedIds = new Map();
  const markedInstance = new Marked({
    gfm: true,
    breaks: false,
  });

  markedInstance.use({
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        const plain = html.replace(/<[^>]+>/g, '');
        const baseId = slugifyHeading(plain);
        const count = usedIds.get(baseId) || 0;
        usedIds.set(baseId, count + 1);
        const id = count === 0 ? baseId : `${baseId}-${count}`;
        if (depth === 2 || depth === 3) {
          toc.push({ id, text: plain, level: depth });
        }
        return `<h${depth} id="${escapeHtml(id)}">${html}</h${depth}>\n`;
      },
      code({ text: codeText, lang }) {
        const language = (lang || '').trim().split(/\s+/)[0];
        let highlighted;
        if (language && hljs.getLanguage(language)) {
          highlighted = hljs.highlight(codeText, { language }).value;
        } else {
          highlighted = hljs.highlightAuto(codeText).value;
        }
        const label = language || 'text';
        return `<div class="code-block">
  <div class="code-header">
    <span>${escapeHtml(label)}</span>
    <button class="copy-btn" type="button">复制</button>
  </div>
  <pre><code class="hljs language-${escapeHtml(label)}">${highlighted}</code></pre>
</div>\n`;
      },
    },
  });

  let html = markedInstance.parse(text);

  // 6. Restore KaTeX HTML (unwrap <p> around block math placeholders)
  html = html.replace(/<p>@@MATH_(\d+)@@<\/p>/g, (_, i) => mathPlaceholders[Number(i)]);
  html = html.replace(/@@MATH_(\d+)@@/g, (_, i) => mathPlaceholders[Number(i)]);

  return { html, toc };
}

function renderLayout({ title, description, activeNav, content }) {
  const fullTitle = title ? `${title} · ${SITE.title}` : SITE.title;
  const navItems = [
    { label: '首页', href: '/', key: 'home' },
    ...CATEGORIES.map((c) => ({ label: c.name, href: `/categories/${c.slug}/`, key: c.slug })),
    { label: '归档', href: '/archive/', key: 'archive' },
  ];

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(description || SITE.subtitle)}" />
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg" />
  <link rel="stylesheet" href="/assets/katex/katex.min.css" />
  <link rel="stylesheet" href="/assets/style.css" />
  <script>
    (function(){
      var t = localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      document.documentElement.setAttribute('data-theme', t);
    })();
  </script>
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/">
        <img class="brand-icon" src="/assets/favicon.svg" alt="${escapeHtml(SITE.title)}" />
        <span>${escapeHtml(SITE.title)}</span>
      </a>
      <nav class="nav-links" id="nav-links" aria-label="主导航">
        ${navItems.map((n) => `<a href="${n.href}" class="${activeNav === n.key ? 'active' : ''}">${escapeHtml(n.label)}</a>`).join('\n        ')}
      </nav>
      <div class="header-actions">
        <button class="icon-btn" id="search-open-btn" type="button" aria-label="搜索文章">
          <span>🔍 搜索</span>
          <span class="kbd-hint">Ctrl K</span>
        </button>
        <button class="icon-btn square" id="theme-toggle" type="button" aria-label="切换主题">🌙</button>
        <button class="icon-btn square mobile-menu-btn" id="mobile-menu-btn" type="button" aria-label="打开菜单">☰</button>
      </div>
    </div>
  </header>

  <main>
    <div class="container">
      ${content}
    </div>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <div>© ${new Date().getFullYear()} ${escapeHtml(SITE.title)} · 本地飞牛 NAS 自托管知识库</div>
      <div><a href="${SITE.repoUrl}" target="_blank" rel="noopener">GitHub 仓库</a> · <a href="/archive/">文章归档</a></div>
    </div>
  </footer>

  <div class="search-modal" id="search-modal" role="dialog" aria-modal="true" aria-label="站内搜索">
    <div class="search-dialog">
      <div class="search-input-wrap">
        <span>🔍</span>
        <input class="search-input" id="search-input" type="search" placeholder="搜索编程、AI、网络、LaTeX 笔记…" autocomplete="off" />
        <span class="kbd-hint">ESC</span>
      </div>
      <div class="search-results" id="search-results"></div>
    </div>
  </div>

  <script src="/assets/app.js"></script>
</body>
</html>
`;
}

function renderPostCard(post) {
  const cat = CAT_BY_NAME.get(post.category) || CATEGORIES[0];
  return `<article class="post-card">
  <div class="post-meta">
    <a class="cat-pill ${cat.css}" href="/categories/${cat.slug}/">${escapeHtml(cat.name)}</a>
    <span>${escapeHtml(post.date)}</span>
    <span>·</span>
    <span>约 ${post.readingMinutes} 分钟</span>
  </div>
  <h3><a href="${post.url}">${escapeHtml(post.title)}</a></h3>
  <p class="post-summary">${escapeHtml(post.summary)}</p>
  <div class="tag-row">
    ${(post.tags || []).map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}
  </div>
</article>`;
}

function loadPosts() {
  if (!fs.existsSync(POSTS_DIR)) return [];
  const files = fs.readdirSync(POSTS_DIR).filter((f) => f.endsWith('.md'));
  const posts = [];

  for (const file of files) {
    const raw = fs.readFileSync(path.join(POSTS_DIR, file), 'utf-8');
    const { data, content } = matter(raw);
    if (data.draft) continue;

    const slug = data.slug || file.replace(/\.md$/, '');
    const dateStr = data.date instanceof Date
      ? data.date.toISOString().slice(0, 10)
      : String(data.date || '2026-12-26').slice(0, 10);
    const category = CAT_BY_NAME.has(data.category) ? data.category : '编程';
    const { html, toc } = renderMarkdownWithKatex(content);

    posts.push({
      slug,
      url: `/posts/${slug}/`,
      title: data.title || slug,
      date: dateStr,
      category,
      tags: Array.isArray(data.tags) ? data.tags : [],
      summary: data.summary || stripMarkdown(content).slice(0, 110) + '…',
      readingMinutes: estimateReadingMinutes(content),
      html,
      toc,
      plainContent: stripMarkdown(content).slice(0, 2000),
    });
  }

  posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug.localeCompare(b.slug)));
  return posts;
}

function build() {
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  ensureDir(DIST_DIR);

  // Copy local assets
  copyDir(ASSETS_DIR, path.join(DIST_DIR, 'assets'));

  // Bundle KaTeX CSS & fonts locally for 100% offline/LAN reliability on fnOS
  const katexDist = path.join(ROOT, 'node_modules', 'katex', 'dist');
  const katexDest = path.join(DIST_DIR, 'assets', 'katex');
  ensureDir(katexDest);
  fs.copyFileSync(path.join(katexDist, 'katex.min.css'), path.join(katexDest, 'katex.min.css'));
  copyDir(path.join(katexDist, 'fonts'), path.join(katexDest, 'fonts'));

  const posts = loadPosts();
  const latestDate = posts[0]?.date || '—';

  // 1. Home page
  const categoryCardsHtml = CATEGORIES.map((cat) => {
    const count = posts.filter((p) => p.category === cat.name).length;
    return `<a class="category-card ${cat.css}" href="/categories/${cat.slug}/">
  <div class="cat-top">
    <span class="cat-icon">${escapeHtml(cat.icon)}</span>
    <span class="cat-count">${count} 篇</span>
  </div>
  <h3>${escapeHtml(cat.name)}</h3>
  <p>${escapeHtml(cat.desc)}</p>
</a>`;
  }).join('\n');

  const homeContent = `
<section class="hero">
  <div class="hero-badge">📚 个人知识库 · 持续迭代</div>
  <h1>欢迎来到 ${escapeHtml(SITE.title)}</h1>
  <p>${escapeHtml(SITE.subtitle)}。所有笔记以 Markdown 沉淀，支持代码高亮、LaTeX 数学公式渲染与全站即时检索。</p>
  <div class="hero-stats">
    <span>已沉淀 <strong>${posts.length}</strong> 篇学习笔记</span>
    <span>覆盖 <strong>${CATEGORIES.length}</strong> 个核心领域</span>
    <span>最近更新：<strong>${escapeHtml(latestDate)}</strong></span>
  </div>
</section>

<div class="section-header">
  <h2>学习专区</h2>
</div>
<section class="category-grid">
  ${categoryCardsHtml}
</section>

<div class="section-header">
  <h2>最新学习成果</h2>
  <a href="/archive/">查看全部归档 →</a>
</div>
<section class="post-list">
  ${posts.map(renderPostCard).join('\n')}
</section>
`;

  fs.writeFileSync(
    path.join(DIST_DIR, 'index.html'),
    renderLayout({ title: '', description: SITE.subtitle, activeNav: 'home', content: homeContent })
  );

  // 2. Category pages
  for (const cat of CATEGORIES) {
    const catPosts = posts.filter((p) => p.category === cat.name);
    const catDir = path.join(DIST_DIR, 'categories', cat.slug);
    ensureDir(catDir);

    const catContent = `
<div class="breadcrumb"><a href="/">首页</a><span>/</span><span>${escapeHtml(cat.name)}</span></div>
<section class="hero">
  <div class="hero-badge">${escapeHtml(cat.icon)} 专栏 · ${catPosts.length} 篇文章</div>
  <h1>${escapeHtml(cat.name)}</h1>
  <p>${escapeHtml(cat.desc)}</p>
</section>
${
  catPosts.length > 0
    ? `<section class="post-list">${catPosts.map(renderPostCard).join('\n')}</section>`
    : `<p style="color:var(--text-muted)">该专区还没有文章，快把你的学习成果发给我来发布第一篇吧！</p>`
}
`;
    fs.writeFileSync(
      path.join(catDir, 'index.html'),
      renderLayout({ title: cat.name, description: cat.desc, activeNav: cat.slug, content: catContent })
    );
  }

  // 3. Archive page
  const byYear = new Map();
  for (const post of posts) {
    const year = post.date.slice(0, 4);
    if (!byYear.has(year)) byYear.set(year, []);
    byYear.get(year).push(post);
  }

  const archiveSections = Array.from(byYear.entries())
    .map(([year, list]) => `
<h2 class="archive-year">${escapeHtml(year)} 年（${list.length} 篇）</h2>
<ul class="archive-list">
  ${list
    .map((p) => {
      const cat = CAT_BY_NAME.get(p.category) || CATEGORIES[0];
      return `<li class="archive-item">
    <div class="archive-item-left">
      <a class="cat-pill ${cat.css}" href="/categories/${cat.slug}/">${escapeHtml(cat.name)}</a>
      <a href="${p.url}">${escapeHtml(p.title)}</a>
    </div>
    <span class="archive-date">${escapeHtml(p.date)}</span>
  </li>`;
    })
    .join('\n  ')}
</ul>`)
    .join('\n');

  const archiveDir = path.join(DIST_DIR, 'archive');
  ensureDir(archiveDir);
  fs.writeFileSync(
    path.join(archiveDir, 'index.html'),
    renderLayout({
      title: '文章归档',
      description: `${SITE.title} 全部学习笔记时间线归档`,
      activeNav: 'archive',
      content: `
<div class="breadcrumb"><a href="/">首页</a><span>/</span><span>归档</span></div>
<h1 style="margin:0 0 8px">文章归档</h1>
<p style="margin:0 0 24px;color:var(--text-secondary)">按时间线记录每一次学习与实践，共 ${posts.length} 篇。</p>
${archiveSections}
`,
    })
  );

  // 4. Individual post pages
  posts.forEach((post, i) => {
    const cat = CAT_BY_NAME.get(post.category) || CATEGORIES[0];
    const prev = posts[i + 1] || null;
    const next = posts[i - 1] || null;

    const tocHtml =
      post.toc.length > 0
        ? `<aside class="toc-sidebar" aria-label="文章目录">
  <div class="toc-title">本页目录</div>
  <ul class="toc-list">
    ${post.toc.map((h) => `<li class="level-${h.level}"><a href="#${encodeURIComponent(h.id)}">${escapeHtml(h.text)}</a></li>`).join('\n    ')}
  </ul>
</aside>`
        : `<aside class="toc-sidebar"><div class="toc-title">学习卡片</div><p style="margin:0;font-size:0.85rem;color:var(--text-muted)">分类：${escapeHtml(cat.name)}<br>阅读时长：约 ${post.readingMinutes} 分钟</p></aside>`;

    const navHtml = `
<nav class="post-nav" aria-label="相邻文章">
  ${prev ? `<a class="post-nav-card prev" href="${prev.url}"><span>← 上一篇</span><strong>${escapeHtml(prev.title)}</strong></a>` : '<div></div>'}
  ${next ? `<a class="post-nav-card next" href="${next.url}"><span>下一篇 →</span><strong>${escapeHtml(next.title)}</strong></a>` : '<div></div>'}
</nav>`;

    const postContent = `
<div class="breadcrumb">
  <a href="/">首页</a><span>/</span>
  <a href="/categories/${cat.slug}/">${escapeHtml(cat.name)}</a><span>/</span>
  <span>${escapeHtml(post.title)}</span>
</div>
<div class="article-layout">
  <article>
    <header class="article-header">
      <div class="post-meta">
        <a class="cat-pill ${cat.css}" href="/categories/${cat.slug}/">${escapeHtml(cat.name)}</a>
        <span>发布于 ${escapeHtml(post.date)}</span>
        <span>·</span>
        <span>约 ${post.readingMinutes} 分钟阅读</span>
      </div>
      <h1>${escapeHtml(post.title)}</h1>
      <div class="tag-row">
        ${(post.tags || []).map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}
      </div>
    </header>
    <div class="prose">
      ${post.html}
    </div>
    ${navHtml}
  </article>
  ${tocHtml}
</div>
`;

    const postDir = path.join(DIST_DIR, 'posts', post.slug);
    ensureDir(postDir);
    fs.writeFileSync(
      path.join(postDir, 'index.html'),
      renderLayout({
        title: post.title,
        description: post.summary,
        activeNav: cat.slug,
        content: postContent,
      })
    );
  });

  // 5. 404 Page
  fs.writeFileSync(
    path.join(DIST_DIR, '404.html'),
    renderLayout({
      title: '页面未找到',
      description: '404',
      activeNav: '',
      content: `
<div style="text-align:center;padding:72px 16px;">
  <div style="font-size:3.5rem;font-weight:800;color:var(--accent);line-height:1;">404</div>
  <h1 style="margin:14px 0 10px;">没有找到这个页面</h1>
  <p style="color:var(--text-secondary);margin:0 0 24px;">可能是链接已更改，或者笔记正在整理中。</p>
  <a class="icon-btn" href="/" style="display:inline-flex;">← 返回 ${escapeHtml(SITE.title)} 首页</a>
</div>`,
    })
  );

  // 6. Search index
  const searchIndex = posts.map((p) => ({
    title: p.title,
    url: p.url,
    category: p.category,
    date: p.date,
    tags: p.tags,
    summary: p.summary,
    content: p.plainContent,
  }));
  fs.writeFileSync(path.join(DIST_DIR, 'search-index.json'), JSON.stringify(searchIndex));

  console.log(`✅ Built ${posts.length} posts into ${DIST_DIR}`);
}

build();
