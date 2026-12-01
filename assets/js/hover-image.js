document.addEventListener("DOMContentLoaded", function () {
  const popup = document.createElement("img");
  popup.className = "hover-popup";
  popup.style.position = "absolute";
  popup.style.display = "none";
  popup.style.pointerEvents = "none";
  popup.style.boxSizing = "border-box";
  document.body.appendChild(popup);

  const margin = 20;        // 上下の余白
  const sideMargin = 12;    // 中央カラムの左右の余白
  const offset = 15;        // リンク(マウス)との間隔
  const maxWidthPC = 500;   // PC での画像の最大幅

  // マウスで hover できる環境かどうか(タッチ対応 PC でも、主入力がマウスなら true)
  const hoverMq = window.matchMedia("(hover: hover) and (pointer: fine)");
  const isHoverMode = () => hoverMq.matches;

  let currentTarget = null;
  let lastEvent = null;

  // 画像を出してよい範囲(中央カラム。サイドバーにはかぶせない)
  function getColumn() {
    const col = document.querySelector(".main-content") || document.querySelector("main");
    let left = 0;
    let right = window.innerWidth;
    if (col) {
      const r = col.getBoundingClientRect();
      left = Math.max(left, r.left);
      right = Math.min(right, r.right);
    }
    if (right - left < 100) {   // 異常な値のときは画面全体を使う
      left = 0;
      right = window.innerWidth;
    }
    return { left: left, right: right };
  }

  // 固定ヘッダーの下端(画像がヘッダーにかぶらないようにする)
  function getTopLimit() {
    const header = document.querySelector(".site-header");
    const bottom = header ? header.getBoundingClientRect().bottom : 0;
    return Math.max(0, bottom) + 8;
  }

  // タップしたリンクの矩形(リンクが折り返していても、タップした行を使う)
  function getAnchorRect(item, e) {
    const rects = Array.from(item.getClientRects());
    if (!rects.length) return item.getBoundingClientRect();
    if (e && typeof e.clientY === "number") {
      for (let i = 0; i < rects.length; i++) {
        if (e.clientY >= rects[i].top - 2 && e.clientY <= rects[i].bottom + 2) return rects[i];
      }
    }
    return rects[0];
  }

  function layout() {
    if (popup.style.display !== "block" || !currentTarget) return;
    if (!popup.naturalWidth) return;

    const col = getColumn();
    const availWidth = col.right - col.left - sideMargin * 2;
    const hover = isHoverMode();
    const topLimit = getTopLimit();
    const bottomLimit = window.innerHeight - margin;
    const maxHeight = bottomLimit - topLimit;

    // --- サイズ: 中央カラムの幅と、画面の高さに収める ---
    let width = hover ? Math.min(maxWidthPC, availWidth) : availWidth;
    popup.style.width = width + "px";
    popup.style.height = "auto";
    let height = popup.offsetHeight;
    if (height > maxHeight) {
      width = Math.floor(width * maxHeight / height);
      popup.style.width = width + "px";
      height = popup.offsetHeight;
    }

    // --- 位置 ---
    const minLeft = col.left + sideMargin;
    const maxLeft = col.right - sideMargin - width;
    let left;
    let top;

    if (hover && lastEvent) {
      // PC: マウスの右下。下に入らなければ上に出す
      left = lastEvent.clientX + offset;
      top = lastEvent.clientY + offset;
      if (top + height > bottomLimit) {
        top = lastEvent.clientY - offset - height;
      }
    } else {
      // スマホ: タップしたリンクの下。下に入らなければ上に出す
      const a = getAnchorRect(currentTarget, lastEvent);
      left = a.left;
      top = a.bottom + offset;
      if (top + height > bottomLimit) {
        const above = a.top - offset - height;
        if (above >= topLimit) top = above;
      }
    }

    // 中央カラムの左右の範囲、ヘッダーの下、画面の下に収める
    left = Math.min(Math.max(left, minLeft), Math.max(minLeft, maxLeft));
    top = Math.min(Math.max(top, topLimit), Math.max(topLimit, bottomLimit - height));

    popup.style.left = (left + window.scrollX) + "px";
    popup.style.top = (top + window.scrollY) + "px";
    popup.style.visibility = "visible";
  }

  function show(item, e) {
    currentTarget = item;
    lastEvent = e || null;
    popup.style.display = "block";
    const src = item.dataset.img;
    if (popup.getAttribute("src") !== src) {
      popup.style.visibility = "hidden";   // 読み込み中に古い位置で見えないようにする
      popup.setAttribute("src", src);
    } else if (popup.complete) {
      layout();
    }
  }

  function hide() {
    popup.style.display = "none";
    currentTarget = null;
  }

  popup.addEventListener("load", layout);
  popup.addEventListener("error", hide);
  window.addEventListener("resize", layout);

  document.querySelectorAll(".hover-img").forEach(function (item) {

    // ===== PC(マウス)=====
    item.addEventListener("mouseenter", function (e) {
      if (!isHoverMode()) return;
      show(item, e);
    });

    item.addEventListener("mousemove", function (e) {
      if (!isHoverMode() || currentTarget !== item) return;
      lastEvent = e;
      layout();
    });

    item.addEventListener("mouseleave", function () {
      if (!isHoverMode()) return;
      hide();
    });

    // ===== スマホ(タッチ)=====
    item.addEventListener("click", function (e) {
      if (isHoverMode()) return;
      e.preventDefault();

      if (popup.style.display === "block" && currentTarget === item) {
        hide();
        return;
      }
      show(item, e);
    });
  });

  // 画像やリンク以外をタップしたら閉じる(スマホ)
  document.addEventListener("click", function (e) {
    if (isHoverMode()) return;
    if (!e.target.closest(".hover-img")) hide();
  });
});
