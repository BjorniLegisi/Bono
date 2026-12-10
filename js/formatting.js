/* Writing pad — Bold / italic / underline, headings, lists, checklists and their keyboard behaviour. */

/* ---------- formatting: bold / italic / underline, headings, lists, checklists ---------- */
function wrapStray() {
  /* make sure every line lives in its own block */
  var cur = null;
  [].slice.call(ed.childNodes).forEach(function (k) {
    if (k.nodeType === 1 && BLK.test(k.nodeName)) {
      cur = null;
      return;
    }
    if (!cur) {
      cur = document.createElement("div");
      ed.insertBefore(cur, k);
    }
    cur.appendChild(k);
  });
  if (!ed.firstChild) {
    var d = document.createElement("div");
    d.append(document.createElement("br"));
    ed.append(d);
  }
}
function blocksIn(r) {
  var kids = ed.children,
    a =
      blockOf(r.startContainer) ||
      kids[Math.min(r.startOffset, kids.length - 1)],
    z =
      blockOf(r.endContainer) ||
      kids[Math.max(0, Math.min(r.endOffset, kids.length) - 1)],
    out = [],
    on = false;
  [].forEach.call(kids, function (k) {
    if (k === a) on = true;
    if (on) out.push(k);
    if (k === z) on = false;
  });
  return out;
}
function setBlock(t) {
  wrapStray();
  var s = getSelection();
  if (!s.rangeCount) return;
  var bs = blocksIn(s.getRangeAt(0));
  if (!bs.length) return;
  var all = bs.every(function (b) {
    return b.dataset.p === t;
  });
  bs.forEach(function (b) {
    if (all) {
      delete b.dataset.p;
      delete b.dataset.c;
    } else {
      b.dataset.p = t;
      if (t !== "todo") delete b.dataset.c;
    }
  });
}
function restoreSel() {
  var s = getSelection(),
    need = !s.rangeCount || !ed.contains(s.anchorNode);
  try {
    ed.focus({ preventScroll: true });
  } catch (e) {} /* focus first, then put the cursor back */
  if (need) {
    var r =
      lastR && ed.contains(lastR.startContainer) ? lastR.cloneRange() : null;
    if (!r) {
      r = document.createRange();
      var k = ed.lastChild || ed;
      r.selectNodeContents(k);
      r.collapse(false);
    }
    s.removeAllRanges();
    s.addRange(r);
  }
}
function fmtState() {
  var s = getSelection();
  if (!s || !s.rangeCount || !ed.contains(s.anchorNode)) return;
  var b = blockOf(s.anchorNode),
    p = b && b.dataset ? b.dataset.p || "" : "";
  fbar.querySelectorAll("button").forEach(function (x) {
    var on = false;
    if (x.dataset.b) on = p === x.dataset.b;
    else {
      try {
        on = !!document.queryCommandState(x.dataset.f);
      } catch (e) {}
    }
    x.classList.toggle("on", on);
  });
}
fbar.addEventListener("pointerdown", function (e) {
  if (e.target.closest("button")) e.preventDefault();
}); /* keep the cursor in the text */
fbar.addEventListener("click", function (e) {
  var b = e.target.closest("button");
  if (!b) return;
  if (b.id === "aiBtn") {
    toggleAI();
    return;
  }
  flush();
  restoreSel();
  if (b.dataset.f) {
    try {
      document.execCommand("styleWithCSS", false, false);
    } catch (x) {}
    document.execCommand(b.dataset.f);
  } else setBlock(b.dataset.b);
  commit();
  fmtState();
});
function isEmpty(b) {
  return !b.textContent.replace(/\u200b/g, "") && !b.querySelector("img");
}
function atStart(b) {
  var s = getSelection(),
    r = document.createRange();
  r.selectNodeContents(b);
  r.setEnd(s.anchorNode, s.anchorOffset);
  var f = r.cloneContents();
  return !f.textContent && !f.querySelector("img");
}
/* Enter on an empty list item ends the list; Backspace at the start of a list item or heading turns it back into plain text */
ed.addEventListener("keydown", function (e) {
  var s = getSelection();
  if (!s.rangeCount || !s.isCollapsed) return;
  var b = blockOf(s.anchorNode);
  if (!b || !b.dataset || !b.dataset.p) return;
  if (
    (e.key === "Enter" && !e.shiftKey && isEmpty(b)) ||
    (e.key === "Backspace" && atStart(b))
  ) {
    e.preventDefault();
    flush();
    delete b.dataset.p;
    delete b.dataset.c;
    commit();
    fmtState();
  }
});
/* after Enter: a new line after a heading is plain text, after a list item it is another list item */
function fixNewBlock() {
  var s = getSelection();
  if (!s.rangeCount) return;
  var b = blockOf(s.anchorNode);
  if (!b || !b.dataset) return;
  var pv = b.previousElementSibling,
    pp = pv && pv.dataset ? pv.dataset.p || "" : "";
  if (/^h[12]$/.test(b.dataset.p || "") && isEmpty(b)) delete b.dataset.p;
  else if (pp === "ul" || pp === "ol" || pp === "todo") b.dataset.p = pp;
  delete b.dataset.c;
}
/* typing "- ", "1. ", "# ", "## " or "[] " at the start of a line starts a list or heading */
function mdShortcut() {
  var s = getSelection();
  if (!s.rangeCount || !s.isCollapsed) return;
  var b = blockOf(s.anchorNode);
  if (!b || !b.dataset || b.dataset.p || b.querySelector("img")) return;
  var m = {
    "- ": "ul",
    "* ": "ul",
    "• ": "ul",
    "1. ": "ol",
    "# ": "h1",
    "## ": "h2",
    "[] ": "todo",
    "[ ] ": "todo",
  }[b.textContent.replace(/\u00a0/g, " ")];
  if (!m) return;
  b.innerHTML = "";
  b.append(document.createElement("br"));
  b.dataset.p = m;
  var r = document.createRange();
  r.setStart(b, 0);
  r.collapse(true);
  s.removeAllRanges();
  s.addRange(r);
}
/* tick / untick a checklist item by tapping its box */
ed.addEventListener("click", function (e) {
  var b = e.target;
  if (!b || b.parentNode !== ed || !b.dataset || b.dataset.p !== "todo") return;
  if (
    e.clientX - b.getBoundingClientRect().left >
    (parseFloat(getComputedStyle(b).paddingLeft) || 30)
  )
    return;
  flush();
  if (b.dataset.c) delete b.dataset.c;
  else b.dataset.c = "1";
  commit();
});
