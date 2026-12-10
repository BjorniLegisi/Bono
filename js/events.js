/* Writing pad — Editor and page event wiring (typing, paste, selection, resize, photo picker). */

/* ---------- editor behaviour ---------- */
ed.addEventListener("input", function (e) {
  if (e.inputType === "insertParagraph") fixNewBlock();
  else if (
    e.inputType === "insertText" &&
    (e.data === " " || e.data === "\u00a0")
  )
    mdShortcut();
  edit();
});
ed.addEventListener("focusin", function () {
  choose(null);
});
ed.addEventListener("beforeinput", function (e) {
  if (
    /^format/.test(e.inputType) &&
    !/^format(Bold|Italic|Underline)$/.test(e.inputType)
  )
    e.preventDefault();
  else if (e.inputType === "historyUndo") {
    e.preventDefault();
    undo();
  } else if (e.inputType === "historyRedo") {
    e.preventDefault();
    redo();
  }
});
ed.addEventListener("paste", function (e) {
  e.preventDefault();
  document.execCommand(
    "insertText",
    false,
    (
      (e.clipboardData || window.clipboardData).getData("text/plain") || ""
    ).replace(/\r/g, ""),
  );
});
ed.addEventListener("dragstart", function (e) {
  if (e.target.nodeName === "IMG") e.preventDefault();
});
ed.addEventListener("drop", function (e) {
  if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length)
    e.preventDefault();
});
document.addEventListener("selectionchange", function () {
  var s = getSelection();
  if (s && s.rangeCount && ed.contains(s.anchorNode)) {
    lastR = s.getRangeAt(0).cloneRange();
    fmtState();
  }
});
title.addEventListener("input", edit);
$("#new").onclick = add;
$("#back").onclick = back;
view.onclick = function () {
  view.hidden = true;
};
$("#q").addEventListener("input", function (e) {
  q = e.target.value.toLowerCase();
  renderList();
});
window.addEventListener("resize", place);
document.addEventListener("visibilitychange", function () {
  if (document.hidden) flush();
});
window.addEventListener("pagehide", flush);
if (window.ResizeObserver) new ResizeObserver(place).observe(ed);
pic.addEventListener("change", function () {
  var files = Array.prototype.slice.call(pic.files || []),
    out = [],
    snap = cur;
  pic.value = "";
  (function next(i) {
    if (i >= files.length) {
      if (cur === snap) insertPhotos(out);
      return;
    }
    shrink(files[i], function (d) {
      if (d) out.push(d);
      next(i + 1);
    });
  })(0);
});
