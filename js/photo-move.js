/* Writing pad — Dragging a photo to a new place (ghost, drop marker, landing animation). */

/* ---------- moving a photo ----------
   the full-size photo follows the pointer; a caret shows where it will land;
   on release it glides into place while the text slides to make room */
var mk = document.createElement("div");
mk.className = "mark";
document.body.append(mk);
function cfp(x, y) {
  if (document.caretPositionFromPoint) {
    var p = document.caretPositionFromPoint(x, y);
    return p && { n: p.offsetNode, o: p.offset };
  }
  if (document.caretRangeFromPoint) {
    var r = document.caretRangeFromPoint(x, y);
    return r && { n: r.startContainer, o: r.startOffset };
  }
  return null;
}
function dragStart(im, x, y) {
  var r = im.getBoundingClientRect(),
    g = document.createElement("div"),
    gi = new Image(),
    bd = document.createElement("span");
  var k = Math.min(1, (innerHeight * 0.6) / (r.height || 1));
  g.className = "ghost";
  gi.src = im.src;
  g.append(gi, bd);
  g.style.width = r.width + "px";
  document.body.append(g);
  im.classList.add("lift");
  choose(null);
  D = {
    im: im,
    g: g,
    bd: bd,
    x: x,
    y: y,
    gx: (x - r.left) * k,
    gy: (y - r.top) * k,
    k: k,
    w0: r.width,
    rc: doc.getBoundingClientRect(),
    key: "",
    t: 0,
    range: null,
    side: null,
    raf: 0,
  };
  D.g.style.transform =
    "translate3d(" + (x - D.gx) + "px," + (y - D.gy) + "px,0) scale(" + k + ")";
  if (navigator.vibrate) navigator.vibrate(12);
  D.raf = requestAnimationFrame(dragFrame);
}
function dragFrame(now) {
  if (!D) return;
  var rc = D.rc,
    v = 0;
  if (D.y < rc.top + 70) v = -Math.min(26, Math.ceil((rc.top + 70 - D.y) / 3));
  else if (D.y > rc.bottom - 70)
    v = Math.min(26, Math.ceil((D.y - (rc.bottom - 70)) / 3));
  if (v) doc.scrollTop += v;
  D.g.style.transform =
    "translate3d(" +
    (D.x - D.gx) +
    "px," +
    (D.y - D.gy) +
    "px,0) scale(" +
    D.k +
    ")";
  var key = D.x + "," + D.y + "," + doc.scrollTop;
  if (key !== D.key && now - D.t > 40) {
    D.key = key;
    D.t = now;
    aim(rc);
  }
  D.raf = requestAnimationFrame(dragFrame);
}
function aim(rc) {
  var x = clamp(D.x, rc.left + 2, rc.right - 2),
    y = clamp(D.y, rc.top + 2, rc.bottom - 2),
    c = cfp(x, y),
    r = null;
  if (c && c.n && ed.contains(c.n)) {
    try {
      r = document.createRange();
      r.setStart(c.n, c.o);
      r.collapse(true);
    } catch (e) {
      r = null;
    }
  }
  if (r && r.startContainer === ed) {
    var o = r.startOffset,
      cnt = ed.children.length,
      kid = ed.children[Math.min(o, cnt - 1)];
    if (kid) {
      r.selectNodeContents(kid);
      r.collapse(o < cnt);
    } else r = null;
  }
  if (!r) {
    var best = 1e9,
      pick = null;
    [].forEach.call(ed.children, function (k) {
      var b = k.getBoundingClientRect(),
        dy = y < b.top ? b.top - y : y > b.bottom ? y - b.bottom : 0;
      if (dy < best) {
        best = dy;
        pick = k;
      }
    });
    if (!pick) return;
    r = document.createRange();
    r.selectNodeContents(pick);
    r.collapse(y < pick.getBoundingClientRect().top);
  }
  var rr = r.getClientRects()[0],
    ok = rr && rr.height > 0,
    bb = (blockOf(r.startContainer) || ed).getBoundingClientRect();
  if (mk.style.display !== "block") {
    mk.classList.add("snap");
    mk.style.display = "block";
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        mk.classList.remove("snap");
      });
    });
  }
  mk.style.transform =
    "translate3d(" +
    (ok ? rr.left : bb.left) +
    "px," +
    (ok ? rr.top : bb.top) +
    "px,0)";
  mk.style.height = (ok ? rr.height : 30) + "px";
  var rel = (D.x - rc.left) / rc.width;
  D.side = +D.im.dataset.w >= 99 ? null : rel < 0.5 ? "l" : "r";
  D.bd.textContent = D.side
    ? "Text wraps · photo on " + (D.side === "l" ? "left" : "right")
    : "Full width";
  D.range = r;
}
function dragEnd(ok) {
  var d = D;
  if (!d) return;
  D = null;
  cancelAnimationFrame(d.raf);
  mk.style.display = "none";
  var im = d.im;
  im.classList.remove("lift");
  var cp = null;
  function done() {
    d.g.remove();
    im.style.visibility = "";
    if (cp) cp.style.visibility = "";
    choose(im);
  }
  if (!ok || !d.range) {
    if (d.g.animate && !REDUCED)
      d.g.animate([{ opacity: 0.82 }, { opacity: 0 }], {
        duration: 160,
      }).onfinish = function () {
        d.g.remove();
      };
    else d.g.remove();
    return;
  }
  var from = d.g.style.transform,
    fin = null,
    op = im.parentNode;
  flip(function () {
    cp = capOf(im);
    var pack = document.createDocumentFragment();
    pack.append(im);
    if (cp) pack.append(cp);
    try {
      d.range.insertNode(pack);
    } catch (e) {
      (op && op.isConnected ? op : ed).append(pack);
    }
    if (op && op !== ed && op.isConnected && !op.childNodes.length) op.remove();
    ed.normalize();
    setFloat(im, d.side);
    im.style.visibility = "hidden";
    if (cp) cp.style.visibility = "hidden";
    fin = im.getBoundingClientRect(); /* where it will end up */
  });
  if (d.g.animate && !REDUCED) {
    d.g.animate(
      [
        { transform: from },
        {
          transform:
            "translate3d(" +
            fin.left +
            "px," +
            fin.top +
            "px,0) scale(" +
            (fin.width / d.w0 || 1) +
            ")",
        },
      ],
      { duration: 240, easing: EASE, fill: "forwards" },
    ).onfinish = done;
  } else done();
  commit();
}
