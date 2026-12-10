/* Writing pad — Toast message, the “more” menu, undo/redo buttons and keyboard shortcuts. */

/* ---------- small message at the bottom ---------- */
function toast(msg, label, fn) {
  var b = toastEl.querySelector("button");
  toastEl.firstChild.textContent = msg;
  b.hidden = !label;
  b.textContent = label || "";
  tact = fn || null;
  toastEl.classList.add("on");
  clearTimeout(tt);
  tt = setTimeout(
    function () {
      toastEl.classList.remove("on");
    },
    label ? 6000 : 3200,
  );
}
toastEl.querySelector("button").onclick = function () {
  var f = tact;
  tact = null;
  toastEl.classList.remove("on");
  if (f) f();
};

/* ---------- the “more” menu ---------- */
more.onclick = function (e) {
  e.stopPropagation();
  var open = menu.hidden;
  menu.hidden = !open;
  if (open) {
    var cn = noteById(cur);
    menu.querySelector('[data-a="pin"]').textContent =
      cn && cn.pin ? "Unpin note" : "Pin note";
  }
  if (open)
    menu
      .querySelectorAll('[data-a="html"],[data-a="md"],[data-a="backup"]')
      .forEach(function (b) {
        b.disabled = !canSave();
        b.title = canSave() ? "" : "Saving files isn’t available here";
      });
};
menu.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("button");
  if (!b || b.disabled) return;
  menu.hidden = true;
  flush();
  var a = b.dataset.a;
  if (a === "pin") togglePin();
  else if (a === "bin") toBin();
  else if (a === "restore") rst.click();
  else if (a === "html" || a === "md") exportNote(a);
  else if (a === "backup") backup();
});
document.addEventListener("click", function (e) {
  if (!menu.hidden && !menu.contains(e.target)) menu.hidden = true;
});
ub.onclick = undo;
rb.onclick = redo;
binBtn.onclick = function () {
  binMode = !binMode;
  renderList();
};
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") {
    menu.hidden = true;
    if (!aiPanel.hidden) closeAI();
    if (!cropEl.hidden) closeCrop();
    return;
  }
  var a = document.activeElement;
  if (a && a.tagName === "INPUT")
    return; /* title and search keep their own undo */
  var k = (e.key || "").toLowerCase();
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  if (k === "z") {
    e.preventDefault();
    if (e.shiftKey) redo();
    else undo();
  } else if (k === "y") {
    e.preventDefault();
    redo();
  }
});
