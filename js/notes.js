/* Writing pad — Opening, creating, deleting (bin) and saving notes. */

function live() {
  return notes
    .filter(function (n) {
      return !n.x;
    })
    .sort(function (a, b) {
      return b.u - a.u;
    });
}

function select(id, go) {
  flush();
  cur = id;
  var n = noteById(id);
  if (n) norm(n);
  if (n && !H[id]) H[id] = { u: [], r: [], cur: stateOf(n), k: "", t: 0 };
  title.value = n ? n.t : "";
  if (go) app.classList.add("editing");
  menu.hidden = true;
  upd();
  renderDoc();
  doc.scrollTop = 0;
  renderList();
  tools();
  renderTags();
}
function add() {
  flush();
  var n = {
    id: Date.now().toString(36),
    t: "",
    b: "",
    p: [],
    d: [[]],
    u: Date.now(),
  };
  if (tagFilter)
    n.tags = [
      tagFilter,
    ]; /* a new note starts with the tag you are looking at */
  notes.unshift(n);
  save();
  select(n.id, true);
  title.focus();
}
function back() {
  flush();
  var n = noteById(cur);
  if (n && !n.t && !n.b && !(n.p && n.p.length)) {
    notes = notes.filter(function (x) {
      return x !== n;
    });
    save();
    cur = null;
  }
  app.classList.remove("editing");
  var l = live();
  if (!l.length) {
    add();
    app.classList.remove("editing");
    return;
  }
  var c = noteById(cur);
  select(c && !c.x ? cur : l[0].id, false);
}
function toBin() {
  flush();
  var n = noteById(cur);
  if (!n) return;
  n.x = Date.now();
  save();
  app.classList.remove("editing");
  var l = live();
  if (l.length) select(l[0].id, false);
  else {
    add();
    app.classList.remove("editing");
  }
  renderList();
  toast("Moved to Recently deleted", "Undo", function () {
    var m = noteById(n.id);
    if (m) {
      delete m.x;
      save();
      select(m.id, false);
    }
  });
}
function commit(kind) {
  var n = noteById(cur);
  if (!n) return;
  n.t = title.value;
  sync(n);
  n.u = Date.now();
  save();
  upd();
  renderList();
  ed.classList.toggle("empty", !n.b && !n.p.length);
  place();
  record(n, kind);
}
/* typing: just update the placeholder now, do the heavy saving a moment after you pause */
function edit() {
  ed.classList.toggle("empty", !ed.textContent && !ed.querySelector("img"));
  clearTimeout(et);
  et = setTimeout(function () {
    et = 0;
    commit("type");
  }, 300);
}
function flush() {
  if (et) {
    clearTimeout(et);
    et = 0;
    commit("type");
  }
}
