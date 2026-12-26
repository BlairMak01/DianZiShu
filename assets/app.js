/* 拆书网页公共脚本：Markdown 渲染、Mermaid 图表、目录、滚动动画 */
(function () {
  'use strict';

  var body = document.body;
  var page = body.getAttribute('data-page') || 'home';

  // 顶部阅读进度条 & 回到顶部按钮
  var progressBar = document.querySelector('.progress-bar span');
  var toTop = document.querySelector('.to-top');

  function onScroll() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    if (progressBar) progressBar.style.width = (ratio * 100).toFixed(1) + '%';
    if (toTop) toTop.classList.toggle('show', window.scrollY > 420);
    spyToc();
  }

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ================= Markdown =================
  function renderMarkdown(container, md) {
    if (!window.marked) {
      container.textContent = md;
      return;
    }
    marked.setOptions({ gfm: true, breaks: false });
    container.innerHTML = marked.parse(md);

    // 表格包一层，手机上可以横向滑动
    container.querySelectorAll('table').forEach(function (table) {
      if (table.parentElement && table.parentElement.classList.contains('table-wrap')) return;
      var wrap = document.createElement('div');
      wrap.className = 'table-wrap';
      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
    });

    // ```mermaid 代码块 -> 图表容器
    container.querySelectorAll('pre code.language-mermaid').forEach(function (code) {
      var pre = code.parentElement;
      var wrap = document.createElement('div');
      wrap.className = 'mermaid-wrap';
      var div = document.createElement('div');
      div.className = 'mermaid';
      div.textContent = code.textContent;
      wrap.appendChild(div);
      pre.replaceWith(wrap);
    });
  }

  // ================= Mermaid =================
  function initMermaid() {
    if (!window.mermaid) return;
    var css = getComputedStyle(body);
    var theme = (css.getPropertyValue('--theme') || '#6366f1').trim();
    var themeSoft = (css.getPropertyValue('--theme-soft') || '#eef2ff').trim();
    var themeDeep = (css.getPropertyValue('--theme-deep') || '#3730a3').trim();
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'loose',
      theme: 'base',
      fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
      themeVariables: {
        primaryColor: themeSoft,
        primaryTextColor: '#1e293b',
        primaryBorderColor: theme,
        lineColor: theme,
        secondaryColor: '#fff7ed',
        tertiaryColor: '#eef2ff',
        clusterBkg: '#f8faff',
        clusterBorder: theme,
        fontSize: '15px'
      },
      flowchart: { curve: 'basis', htmlLabels: true, padding: 14 },
      mindmap: { padding: 14 }
    });
  }

  async function renderMermaidDiagrams(container) {
    if (!window.mermaid) return;
    var nodes = Array.prototype.slice.call(container.querySelectorAll('.mermaid'));
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (node.getAttribute('data-done')) continue;
      node.setAttribute('data-done', '1');
      try {
        await mermaid.run({ nodes: [node], suppressErrors: true });
        var svg = node.querySelector('svg');
        var text = svg ? svg.textContent : '';
        if (!svg || /Syntax error/i.test(text)) {
          throw new Error('图表语法有误');
        }
      } catch (err) {
        var fallback = document.createElement('div');
        fallback.className = 'mermaid-error';
        fallback.textContent = '😥 这张图没能画出来：' + (err && err.message ? err.message : err);
        if (node.parentNode) node.parentNode.replaceChild(fallback, node);
      }
    }
  }

  // ================= 单元页：按 h2 拆成课程卡片 + 目录 =================
  var tocLinks = [];
  var lessonSections = [];

  function wrapLessons(container) {
    var h2s = Array.prototype.slice.call(container.children).filter(function (el) {
      return el.tagName === 'H2';
    });
    h2s.forEach(function (h2, idx) {
      var section = document.createElement('section');
      section.className = 'lesson-block reveal';
      section.id = 'sec-' + (idx + 1);
      var numMatch = h2.textContent.trim().match(/^第(\d+)课/);
      if (numMatch) {
        section.classList.add('has-num');
        section.style.setProperty('--lesson-num', '"' + numMatch[1] + '"');
      } else {
        section.classList.add('no-badge');
      }
      h2.parentNode.insertBefore(section, h2);

      var node = h2;
      while (node) {
        var next = node.nextSibling;
        section.appendChild(node);
        if (next && next.nodeType === 1 && next.tagName === 'H2') break;
        node = next;
      }
      lessonSections.push(section);
    });
  }

  function buildToc(container) {
    var toc = document.getElementById('toc');
    if (!toc) return;
    var title = document.createElement('div');
    title.className = 'toc-title';
    title.textContent = '📑 本单元目录';
    toc.appendChild(title);

    lessonSections.forEach(function (section, idx) {
      var h2 = section.querySelector('h2');
      if (!h2) return;
      var a = document.createElement('a');
      var text = h2.textContent.trim().replace(/^第(\d+)课\s*/, '第$1课 ');
      a.textContent = text;
      a.href = '#sec-' + (idx + 1);
      toc.appendChild(a);
      tocLinks.push({ link: a, target: section });
    });
  }

  function spyToc() {
    if (!tocLinks.length) return;
    var current = null;
    var offset = 130;
    for (var i = 0; i < tocLinks.length; i++) {
      var t = tocLinks[i].target;
      if (t && t.getBoundingClientRect().top <= offset) current = i;
    }
    if (current === null) current = 0;
    tocLinks.forEach(function (item, idx) {
      item.link.classList.toggle('active', idx === current);
    });
  }

  function observeReveal(sections) {
    function revealVisible() {
      var vh = window.innerHeight || document.documentElement.clientHeight || 800;
      sections.forEach(function (s) {
        if (!s.classList.contains('in') && s.getBoundingClientRect().top < vh - 30) {
          s.classList.add('in');
        }
      });
    }

    if (!('IntersectionObserver' in window)) {
      sections.forEach(function (s) { s.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    sections.forEach(function (s) { io.observe(s); });

    // 兜底：滚动时检查一次，防止某些内嵌浏览器里观察器不触发
    window.addEventListener('scroll', revealVisible, { passive: true });
    revealVisible();
    // 再兜底：如果 2.5 秒后一张卡片都没显示出来，就直接全部显示
    setTimeout(function () {
      if (!document.querySelector('.lesson-block.in')) {
        sections.forEach(function (s) { s.classList.add('in'); });
      }
    }, 2500);
  }

  // ================= 加载页面 =================
  function showError(container, err) {
    container.innerHTML =
      '<div class="lesson-block in" style="text-align:center">' +
      '<h2 style="justify-content:center">😥 内容没有加载出来</h2>' +
      '<p>如果你是在电脑上直接双击打开的网页，浏览器会拦住本地文件读取。</p>' +
      '<p>请在仓库文件夹里运行 <code>python -m http.server 8000</code>，再访问 <code>http://localhost:8000/</code>；' +
      '或者直接打开在线网页。</p>' +
      '<p style="color:#94a3b8;font-size:0.85rem">错误信息：' + (err && err.message ? err.message : err) + '</p>' +
      '</div>';
  }

  async function loadPage() {
    var mdPath = body.getAttribute('data-md');
    if (!mdPath) return;
    var container = document.getElementById(page === 'home' ? 'overview-md' : 'md-content');
    if (!container) return;

    try {
      var res = await fetch(encodeURI(mdPath));
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var md = await res.text();

      renderMarkdown(container, md);
      initMermaid();

      if (page === 'home') {
        // README 里的 Markdown 链接换成网页里的 HTML 页面
        var map = {
          '拆书/第一单元-天气.md': 'unit1.html',
          '拆书/第二单元-水.md': 'unit2.html',
          '拆书/第三单元-物体的运动.md': 'unit3.html'
        };
        container.querySelectorAll('a[href]').forEach(function (a) {
          var href = a.getAttribute('href');
          var decoded = href;
          try { decoded = decodeURIComponent(href); } catch (e) {}
          if (map[decoded]) a.setAttribute('href', map[decoded]);
          if (href === 'index.html' || href === './index.html') a.setAttribute('href', '#top');
          if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
        });
        await renderMermaidDiagrams(container);
      } else {
        wrapLessons(container);
        buildToc(container);
        observeReveal(lessonSections);
        await renderMermaidDiagrams(container);
        // 渲染完后重新算一次位置（图片/图表撑开高度后）
        requestAnimationFrame(onScroll);
      }
    } catch (err) {
      showError(container, err);
    }
  }

  // 启动
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
  loadPage();
})();
