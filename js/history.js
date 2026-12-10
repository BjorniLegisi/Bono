/* Writing pad — Undo and redo. */

/* ---------- undo / redo (text and photos together) ---------- */
function stateOf(n) {
  return JSON.stringify({ t: n.t || "", d: n.d, g: n.tags || [] });
}
function record(n, kind) {
  var h = H[n.id];
  if (!h) return;
  var st = stateOf(n);
  if (st === h.cur) return;
  kind = kind || "op";
  var now = Date.now();
  if (!(kind === "type" && h.k === "type" && now - h.t < 2000)) {
    h.u.push(h.cur);
    if (h.u.length > 100) h.u.shift();
  } /* quick typing counts as one step */
  h.r = [];
  h.cur = st;
  h.k = kind;
  h.t = now;
  tools();
}
function tools() {
  var h = H[cur];
  ub.disabled = !(h && h.u.length);
  rb.disabled = !(h && h.r.length);
}
function applyState(n, st) {
  var o = JSON.parse(st);
  n.t = o.t;
  n.d = o.d;
  if (o.g && o.g.length) n.tags = o.g;
  else delete n.tags;
  derive(n);
  n.u = Date.now();
  save();
  title.value = n.t;
  choose(null);
  renderDoc();
  renderTags();
  upd();
  renderList();
  tools();
}
function undo() {
  flush();
  var n = noteById(cur),
    h = H[cur];
  if (!n || !h || !h.u.length) return;
  h.r.push(h.cur);
  h.cur = h.u.pop();
  h.k = "";
  applyState(n, h.cur);
}
function redo() {
  flush();
  var n = noteById(cur),
    h = H[cur];
  if (!n || !h || !h.r.length) return;
  h.u.push(h.cur);
  h.cur = h.r.pop();
  h.k = "";
  applyState(n, h.cur);
}
