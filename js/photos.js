/* Writing pad — A photo in the note: creating it, sizing it, wrapping text, adding and removing. */

function mkImg(it) {
  var im = document.createElement("img");
  im.dataset.id = it.id;
  im.dataset.w = it.w;
  im.dataset.a = it.a || "l";
  im.alt = "Photo";
  im.draggable = false;
  im.decoding = "async";
  if (it.r) {
    im.dataset.r = it.r;
    im.style.aspectRatio = "1 / " + it.r;
  } /* reserves the space so nothing jumps while photos load */
  im.className = "ph";
  im.style.width = it.w + "%";
  layout(im);
  im.onload = function () {
    if (!im.dataset.r && im.naturalWidth) {
      im.dataset.r = +(im.naturalHeight / im.naturalWidth).toFixed(3);
      im.style.aspectRatio = "1 / " + im.dataset.r;
    }
    place();
  };
  getPhoto(it.id, function (d) {
    if (d) im.src = d;
  });
  im.oncontextmenu = function (e) {
    e.preventDefault();
  };
  im.addEventListener(
    "touchmove",
    function (e) {
      if (G && (G.mode === "drag" || G.mode === "pinch")) e.preventDefault();
    },
    { passive: false },
  );
  im.addEventListener(
    "wheel",
    function (e) {
      /* trackpad pinch / ctrl+scroll */
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      liveScale(im, (im._k || 1) * Math.exp(-e.deltaY * 0.01));
      clearTimeout(wt);
      wt = setTimeout(function () {
        commitScale(im);
      }, 200);
    },
    { passive: false },
  );
  var sk = 1; /* Safari desktop pinch */
  im.addEventListener("gesturestart", function (e) {
    e.preventDefault();
    sk = im._k || 1;
  });
  im.addEventListener("gesturechange", function (e) {
    e.preventDefault();
    if (!G || G.mode !== "pinch") liveScale(im, sk * e.scale);
  });
  im.addEventListener("gestureend", function () {
    if (!G || G.mode !== "pinch") commitScale(im);
  });
  return im;
}

/* runs a change to the page, then slides every paragraph from its old spot to its new one (text "making room") */
function flip(change) {
  var kids = [].slice.call(ed.children),
    on = kids.length < 400 && !REDUCED && ed.animate,
    first = on
      ? kids.map(function (k) {
          return k.getBoundingClientRect().top;
        })
      : null;
  change();
  if (!on) return;
  var moved = [];
  kids.forEach(function (k, i) {
    if (!k.isConnected) return;
    var dy = first[i] - k.getBoundingClientRect().top;
    if (Math.abs(dy) > 1) moved.push([k, dy]);
  });
  moved.forEach(function (m) {
    m[0].animate(
      [{ transform: "translateY(" + m[1] + "px)" }, { transform: "none" }],
      { duration: 240, easing: EASE },
    );
  });
}
function setW(im, w, fin) {
  w = clamp(w, 12, 100);
  if (fin && w > 96) w = 100;
  im.dataset.w = w;
  im.style.width = w + "%";
  layout(im);
  if (im === selIm) place();
}
/* a photo narrower than the page always sits at one side so the text can flow next to it;
   a full-width photo stands on its own line */
function layout(im) {
  im.classList.remove("fl", "al", "ar");
  if (+im.dataset.w < 99)
    im.classList.add("fl", im.dataset.a === "r" ? "ar" : "al");
  var c =
    typeof capOf === "function"
      ? capOf(im)
      : null; /* the caption follows its photo's side and width */
  if (c) {
    c.className =
      "cap" +
      (im.classList.contains("fl")
        ? " fl " + (im.dataset.a === "r" ? "ar" : "al")
        : "");
    c.style.width = im.dataset.w + "%";
  }
}
function setFloat(im, side) {
  if (side) im.dataset.a = side;
  layout(im);
}
/* while pinching / resizing the photo is only scaled visually (no re-layout, so it stays smooth);
   the text re-flows once, when you let go */
function liveScale(im, k) {
  var w0 = +im.dataset.w;
  k = clamp(k, 12 / w0, 100 / w0);
  im._k = k;
  im.style.willChange = "transform";
  im.style.transformOrigin = im.classList.contains("ar") ? "100% 0" : "0 0";
  im.style.transform = "scale(" + k + ")";
  if (im === selIm) {
    pct.textContent = Math.round(w0 * k) + "%";
    placeSoon();
  }
}
function commitScale(im) {
  var k = im._k;
  if (!k) return;
  im._k = 0;
  var w = clamp(+im.dataset.w * k, 12, 100);
  flip(function () {
    im.style.transform = "";
    im.style.transformOrigin = "";
    im.style.willChange = "";
    setW(im, w, true);
  });
  commit();
}
function choose(im) {
  if (selIm && selIm !== im) selIm.classList.remove("sel");
  endCaption();
  selIm = im || null;
  sure = false;
  dl.classList.remove("arm");
  dl.textContent = "";
  if (selIm) {
    selIm.classList.add("sel");
    if (document.activeElement === ed) ed.blur();
    dl.innerHTML = svg(TRASH);
  }
  place();
}
function place() {
  if (!selIm || !ed.contains(selIm)) {
    sel.style.display = "none";
    return;
  }
  var r = selIm.getBoundingClientRect(),
    dr = doc.getBoundingClientRect();
  if (!r.width) {
    sel.style.display = "none";
    return;
  }
  sel.style.cssText =
    "display:block;left:" +
    (r.left - dr.left + doc.scrollLeft) +
    "px;top:" +
    (r.top - dr.top + doc.scrollTop) +
    "px;width:" +
    r.width +
    "px;height:" +
    r.height +
    "px";
  pct.textContent = Math.round(+selIm.dataset.w * (selIm._k || 1)) + "%";
  var pw = ppill.offsetWidth || 160,
    fl =
      r.left -
      dr.left +
      doc.scrollLeft; /* keep the small toolbar inside the page */
  ppill.style.left =
    clamp((r.width - pw) / 2, -fl, doc.clientWidth - fl - pw) + "px";
}
function placeSoon() {
  if (!pq)
    pq = requestAnimationFrame(function () {
      pq = 0;
      place();
    });
}
function openView(im) {
  var v = view.querySelector("img"),
    tok = ++vt;
  if (!im.src) return;
  v.src = im.src;
  view.hidden = false;
  getFull(im.dataset.id, function (d) {
    if (d && vt === tok && !view.hidden) v.src = d;
  }); /* swap in the full-quality copy */
}
function removePhoto(im) {
  var op = im.parentNode;
  flip(function () {
    var cp = capOf(im);
    if (cp) cp.remove();
    im.remove();
    if (op && op !== ed && !op.childNodes.length) op.remove();
    if (!ed.childNodes.length) {
      var d = document.createElement("div");
      d.append(document.createElement("br"));
      ed.append(d);
    }
    ed.normalize();
  });
  selIm = null;
  place();
  commit();
}
function insertPhotos(items) {
  var n = noteById(cur);
  if (!n || !items.length) return;
  var r =
    lastR && ed.contains(lastR.startContainer) ? lastR.cloneRange() : null;
  if (r) r.collapse(false);
  else {
    r = document.createRange();
    var l = ed.lastChild || ed;
    r.selectNodeContents(l);
    r.collapse(false);
  }
  var im = null;
  flip(function () {
    var b = blockOf(r.startContainer);
    if (b && b.childNodes.length === 1 && b.firstChild.nodeName === "BR") {
      b.textContent = "";
      r.selectNodeContents(b);
      r.collapse(true);
    }
    items.forEach(function (d) {
      var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      putPhoto(id, d.t);
      putPhoto(id + ":f", d.f, true);
      im = mkImg({ id: id, w: 50, a: "l", f: 1, r: d.r });
      r.insertNode(im);
      r.setStartAfter(im);
      r.collapse(true);
    });
    ed.normalize();
  });
  if (ed.animate && !REDUCED)
    im.animate(
      [
        { opacity: 0, transform: "scale(.97)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 220, easing: EASE },
    );
  commit();
  choose(im);
  im.scrollIntoView({ block: "nearest" });
}
