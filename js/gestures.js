/* Writing pad — Touch, mouse and trackpad on photos: tap, press, pinch, resize handles, delete chip. */

/* ---------- direct manipulation: tap, drag, pinch ---------- */
function ids() {
  return G ? Object.keys(G.pts).length : 0;
}
function two() {
  var a = Object.keys(G.pts).map(function (k) {
    return G.pts[k];
  });
  return a.length < 2 ? 0 : Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
}
function tap(im) {
  var now = Date.now();
  if (lastTapIm === im && now - lastTap < 320) {
    lastTap = 0;
    choose(im);
    openView(im);
    return;
  }
  lastTap = now;
  lastTapIm = im;
  choose(selIm === im ? null : im);
}
function lift(x, y) {
  clearTimeout(G.press && G.press.tm);
  G.press = null;
  G.mode = "drag";
  dragStart(G.im, x, y);
}
doc.addEventListener("pointerdown", function (e) {
  var im = e.target.closest && e.target.closest("img.ph");
  if (!im || (e.pointerType === "mouse" && e.button !== 0)) return;
  e.preventDefault();
  if (!G || G.im !== im) {
    G = { im: im, pts: {}, mode: null, press: null };
  }
  G.pts[e.pointerId] = { x: e.clientX, y: e.clientY };
  try {
    im.setPointerCapture(e.pointerId);
  } catch (x) {}
  var n = ids();
  if (n === 2) {
    clearTimeout(G.press && G.press.tm);
    G.press = null;
    if (G.mode === "drag") dragEnd(false);
    G.mode = "pinch";
    G.p0 = two();
    G.k0 = im._k || 1;
    choose(im);
    sel.classList.add("act");
    return;
  }
  if (n > 1 || G.mode) return;
  var pr = (G.press = {
    x: e.clientX,
    y: e.clientY,
    touch: e.pointerType !== "mouse",
    id: e.pointerId,
  });
  if (pr.touch && !im.classList.contains("sel"))
    pr.tm = setTimeout(function () {
      var q = G && G.pts[pr.id];
      if (G && G.press === pr && q) lift(q.x, q.y);
    }, 260);
});
doc.addEventListener("pointermove", function (e) {
  if (!G || !G.pts[e.pointerId]) return;
  G.pts[e.pointerId] = { x: e.clientX, y: e.clientY };
  if (G.mode === "pinch") {
    var d = two();
    if (d && G.p0) liveScale(G.im, (G.k0 * d) / G.p0);
    return;
  }
  if (G.mode === "drag") {
    D.x = e.clientX;
    D.y = e.clientY;
    return;
  }
  var pr = G.press;
  if (!pr || G.mode) return;
  var dd = Math.hypot(e.clientX - pr.x, e.clientY - pr.y);
  if (pr.touch && !G.im.classList.contains("sel")) {
    if (dd > 10) {
      clearTimeout(pr.tm);
      G.press = null;
    }
  } else if (dd > 6) lift(e.clientX, e.clientY);
});
function gEnd(e, cancel) {
  if (!G || !G.pts[e.pointerId]) return;
  delete G.pts[e.pointerId];
  var g = G;
  clearTimeout(g.press && g.press.tm);
  if (g.mode === "pinch") {
    commitScale(g.im);
    sel.classList.remove("act");
    g.mode = ids() ? "lock" : null;
  } else if (g.mode === "drag") {
    dragEnd(!cancel);
    g.mode = ids() ? "lock" : null;
  } else if (g.mode === "lock") {
    if (!ids()) g.mode = null;
  } else {
    var was = g.press;
    g.press = null;
    if (was && !cancel) tap(g.im);
  }
  if (!ids()) G = null;
}
doc.addEventListener("pointerup", function (e) {
  gEnd(e, false);
});
doc.addEventListener("pointercancel", function (e) {
  gEnd(e, true);
});

/* corner handles: proportional resize */
sel.addEventListener("pointerdown", function (e) {
  var h = e.target.closest && e.target.closest(".hd");
  if (!h || !selIm) return;
  e.preventDefault();
  e.stopPropagation();
  h.setPointerCapture(e.pointerId);
  var im = selIm,
    x0 = e.clientX,
    bw = im.getBoundingClientRect().width || 1,
    k0 = im._k || 1,
    sx = h.dataset.c.indexOf("w") > -1 ? -1 : 1;
  sel.classList.add("act");
  h.onpointermove = function (ev) {
    liveScale(im, (k0 * (bw + sx * (ev.clientX - x0))) / bw);
  };
  h.onpointerup = h.onpointercancel = function () {
    h.onpointermove = h.onpointerup = h.onpointercancel = null;
    sel.classList.remove("act");
    commitScale(im);
  };
});
dl.addEventListener("click", function (e) {
  e.stopPropagation();
  if (!selIm) return;
  if (!sure) {
    sure = true;
    dl.classList.add("arm");
    dl.append(" Remove?");
    clearTimeout(timer);
    timer = setTimeout(function () {
      sure = false;
      dl.classList.remove("arm");
      dl.innerHTML = svg(TRASH);
    }, 3000);
    return;
  }
  removePhoto(selIm);
});
document.addEventListener("keydown", function (e) {
  if ((e.key !== "Delete" && e.key !== "Backspace") || !selIm) return;
  var a = document.activeElement;
  if (a && (a.isContentEditable || a.tagName === "INPUT")) return;
  e.preventDefault();
  removePhoto(selIm);
});
