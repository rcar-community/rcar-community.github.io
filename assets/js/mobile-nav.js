(function () {
  /* 右側リンクをまとめる項目の名前(ここだけ変えれば表示名が変わります) */
  var LINKS_TITLE = 'Links';

  /* ---------- 目次(toc.js が作る .toc)から、大項目ごとのグループを作る ---------- */
  function fromToc(toc) {
    var list = [];
    Array.prototype.forEach.call(toc.children, function (el) {
      if (!el.classList.contains('toc-h2-item')) return;
      var a = el.querySelector('a');
      var group = {
        title: a ? a.textContent.trim() : el.textContent.trim(),
        url: a ? a.getAttribute('href') : null,
        children: []
      };
      var next = el.nextElementSibling;
      if (next && next.classList.contains('toc-children')) {
        Array.prototype.forEach.call(
          next.querySelectorAll('.toc-h3-item, .toc-h4-item'),
          function (item) {
            var link = item.querySelector('a');
            if (!link) return;
            group.children.push({
              title: link.textContent.trim(),
              url: link.getAttribute('href'),
              level: item.classList.contains('toc-h4-item') ? 2 : 1
            });
          }
        );
      }
      list.push(group);
    });
    return list;
  }

  /* ---------- フラットな div の並び(left_nav / right_links)から、大項目ごとのグループを作る ---------- */
  function fromFlat(container, cls) {
    var list = [];
    var current = null;
    Array.prototype.forEach.call(container.children, function (el) {
      var c = el.classList;
      var a = el.querySelector('a');
      var isTop = cls.top.some(function (name) { return c.contains(name); });
      if (isTop) {
        current = {
          title: el.textContent.trim(),
          url: a ? a.getAttribute('href') : null,
          children: []
        };
        list.push(current);
      } else if (current && (c.contains(cls.child) || c.contains(cls.grandchild))) {
        current.children.push({
          title: el.textContent.trim(),
          url: a ? a.getAttribute('href') : null,
          level: c.contains(cls.grandchild) ? 2 : 1
        });
      }
    });
    return list;
  }

  /* 右側リンクの全項目を、「Links」1つの項目の子としてまとめる */
  function toLinksGroup(rightGroups) {
    var children = [];
    rightGroups.forEach(function (g) {
      children.push({ title: g.title, url: g.url, level: 1 });
      g.children.forEach(function (c) {
        children.push({ title: c.title, url: c.url, level: c.level + 1 });
      });
    });
    return { title: LINKS_TITLE, url: null, children: children };
  }

  var NAV_CLS = { top: ['nav-section', 'nav-item'], child: 'nav-child', grandchild: 'nav-grandchild' };
  var LINK_CLS = { top: ['link-section', 'link-item'], child: 'link-child', grandchild: 'link-grandchild' };

  function make(tag, className, text) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (text) e.textContent = text;
    return e;
  }

  function init() {
    var header = document.querySelector('.site-header');
    if (!header) return;
    if (document.querySelector('.mobile-nav')) return;   /* 二重生成を防ぐ */

    var groups = [];

    /* 1. 左側: 目次(あれば)、なければ left_nav */
    var leftContent = document.querySelector('.left-nav-content');
    if (leftContent) {
      var toc = leftContent.querySelector('.toc');
      groups = groups.concat(toc ? fromToc(toc) : fromFlat(leftContent, NAV_CLS));
    }

    /* 2. 右側: right_links があれば、「Links」1項目にまとめる */
    var rightContent = document.querySelector('.right-links-content');
    if (rightContent) {
      var rightGroups = fromFlat(rightContent, LINK_CLS);
      if (rightGroups.length) groups.push(toLinksGroup(rightGroups));
    }

    if (!groups.length) return;   /* 出す項目がないページでは何もしない */

    /* DOM を組み立てる(画面幅の判定は CSS 側で行う) */
    var nav = make('div', 'mobile-nav');
    var bar = make('div', 'mn-bar');
    nav.appendChild(bar);

    var items = [];

    groups.forEach(function (g) {
      /* 子がなければ、普通のリンク(または単なるラベル) */
      if (!g.children.length) {
        var plain;
        if (g.url) {
          plain = make('a', 'mn-item', g.title);
          plain.href = g.url;
        } else {
          plain = make('span', 'mn-item', g.title);
        }
        bar.appendChild(plain);
        return;
      }

      /* 子があれば、タップで開くボタン + ドロップダウン */
      var btn = make('button', 'mn-item has-children', g.title);
      btn.type = 'button';
      btn.setAttribute('aria-expanded', 'false');

      var panel = make('div', 'mn-panel');
      if (g.url) {   /* 大項目自身にもリンクがあれば、先頭に出す */
        var self = make('a', 'mn-link', g.title);
        self.href = g.url;
        panel.appendChild(self);
      }
      g.children.forEach(function (c) {
        var row;
        if (c.url) {
          row = make('a', 'mn-link', c.title);
          row.href = c.url;
        } else {
          row = make('span', 'mn-label', c.title);
        }
        if (c.level === 2) row.classList.add('mn-lv2');
        if (c.level === 3) row.classList.add('mn-lv3');
        panel.appendChild(row);
      });

      bar.appendChild(btn);
      nav.appendChild(panel);
      items.push({ btn: btn, panel: panel });
    });

    header.appendChild(nav);

    /* 開閉 */
    function closeAll() {
      items.forEach(function (it) {
        it.panel.classList.remove('is-open');
        it.btn.setAttribute('aria-expanded', 'false');
      });
    }

    items.forEach(function (it) {
      it.btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var willOpen = !it.panel.classList.contains('is-open');
        closeAll();
        if (willOpen) {
          it.panel.classList.add('is-open');
          it.btn.setAttribute('aria-expanded', 'true');
        }
      });
      it.panel.addEventListener('click', function (e) {
        if (e.target.closest('a')) closeAll();
      });
    });

    document.addEventListener('click', function (e) {
      if (!nav.contains(e.target)) closeAll();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAll();
    });

    /* ヘッダーが厚くなった分、header.js に本文の位置を再計算させる */
    window.dispatchEvent(new Event('resize'));
  }

  /* toc.js が目次を作り終えたあとに実行する */
  if (document.readyState === 'complete') {
    init();
  } else {
    document.addEventListener('DOMContentLoaded', init);
  }
})();
