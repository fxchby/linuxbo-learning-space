(function () {
  // 1. Theme toggle
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const initialTheme = savedTheme || (prefersDark ? 'dark' : 'light');
  root.setAttribute('data-theme', initialTheme);

  const themeBtn = document.getElementById('theme-toggle');
  function updateThemeIcon() {
    if (!themeBtn) return;
    const isDark = root.getAttribute('data-theme') === 'dark';
    themeBtn.textContent = isDark ? '☀️' : '🌙';
    themeBtn.setAttribute('aria-label', isDark ? '切换亮色模式' : '切换暗黑模式');
  }
  updateThemeIcon();

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
      updateThemeIcon();
    });
  }

  // 2. Mobile menu
  const menuBtn = document.getElementById('mobile-menu-btn');
  const navLinks = document.getElementById('nav-links');
  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', () => {
      navLinks.classList.toggle('open');
    });
  }

  // 3. Copy code buttons
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const block = btn.closest('.code-block');
      const code = block ? block.querySelector('pre code')?.innerText || '' : '';
      try {
        await navigator.clipboard.writeText(code);
        const orig = btn.textContent;
        btn.textContent = '已复制 ✓';
        setTimeout(() => (btn.textContent = orig), 1600);
      } catch {
        btn.textContent = '复制失败';
      }
    });
  });

  // 4. TOC Scroll-spy
  const tocLinks = Array.from(document.querySelectorAll('.toc-list a'));
  if (tocLinks.length > 0) {
    const headings = tocLinks
      .map((a) => document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))))
      .filter(Boolean);

    const onScroll = () => {
      const scrollPos = window.scrollY + 110;
      let activeId = headings[0]?.id;
      for (const h of headings) {
        if (h.offsetTop <= scrollPos) activeId = h.id;
      }
      tocLinks.forEach((a) => {
        const id = decodeURIComponent(a.getAttribute('href').slice(1));
        a.classList.toggle('active', id === activeId);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // 5. Instant Search Modal
  const searchModal = document.getElementById('search-modal');
  const searchOpenBtn = document.getElementById('search-open-btn');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');
  let searchData = null;

  async function loadSearchIndex() {
    if (searchData) return searchData;
    try {
      const res = await fetch('/search-index.json');
      searchData = await res.json();
    } catch {
      searchData = [];
    }
    return searchData;
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }

  function renderResults(query) {
    if (!searchResults) return;
    const q = query.trim().toLowerCase();
    if (!q) {
      searchResults.innerHTML = '<div class="search-empty">输入关键词搜索文章标题、标签、分类或正文内容…</div>';
      return;
    }
    const matches = (searchData || []).filter((item) => {
      const haystack = `${item.title} ${item.category} ${(item.tags || []).join(' ')} ${item.summary} ${item.content}`.toLowerCase();
      return haystack.includes(q);
    });
    if (matches.length === 0) {
      searchResults.innerHTML = `<div class="search-empty">未找到包含 “${escapeHtml(query)}” 的学习笔记</div>`;
      return;
    }
    searchResults.innerHTML = matches.slice(0, 12).map((item) => `
      <a class="search-result-item" href="${item.url}">
        <div class="search-result-title">${escapeHtml(item.title)}</div>
        <div class="search-result-meta">${escapeHtml(item.category)} · ${escapeHtml(item.date)} · ${escapeHtml(item.summary)}</div>
      </a>
    `).join('');
  }

  async function openSearch() {
    if (!searchModal) return;
    searchModal.classList.add('open');
    await loadSearchIndex();
    if (searchInput) {
      searchInput.focus();
      renderResults(searchInput.value);
    }
  }

  function closeSearch() {
    if (searchModal) searchModal.classList.remove('open');
  }

  if (searchOpenBtn) searchOpenBtn.addEventListener('click', openSearch);
  if (searchModal) {
    searchModal.addEventListener('click', (e) => {
      if (e.target === searchModal) closeSearch();
    });
  }
  if (searchInput) {
    searchInput.addEventListener('input', () => renderResults(searchInput.value));
  }

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    } else if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
      e.preventDefault();
      openSearch();
    } else if (e.key === 'Escape') {
      closeSearch();
    }
  });
})();
