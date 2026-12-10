/* Writing pad — Drawing a note on the page and drawing the list of notes. */

function runNode(it) {
  var nd = document.createTextNode(it.t);
  if (it.u) {
    var u = document.createElement("u");
    u.append(nd);
    nd = u;
  }
  if (it.i) {
    var i = document.createElement("i");
    i.append(nd);
    nd = i;
  }
  if (it.b) {
    var b = document.createElement("b");
    b.append(nd);
    nd = b;
  }
  return nd;
}
function renderDoc() {
  ed.textContent = "";
  lastR = null;
  choose(null);
  var n = noteById(cur);
  if (!n) return;
  n.d.forEach(function (l) {
    var d = document.createElement("div"),
      has = false;
    l.forEach(function (it) {
      if (typeof it === "string") {
        d.append(document.createTextNode(it));
        has = true;
      } else if (it.p) {
        d.dataset.p = it.p;
        if (it.c) d.dataset.c = "1";
      } else if (it.id) {
        var im = mkImg(it);
        d.append(im);
        if (it.cap) setCaption(im, it.cap);
        has = true;
      } else if (it.t !== undefined) {
        d.append(runNode(it));
        has = true;
      }
    });
    if (!has) d.append(document.createElement("br"));
    ed.append(d);
  });
  ed.classList.toggle("empty", !n.b && !n.p.length);
}

function renderList() {
  list.textContent = "";
  renderTagbar();
  var f = notes
    .filter(function (n) {
      if (binMode ? !n.x : n.x) return false;
      if (!binMode && tagFilter && (n.tags || []).indexOf(tagFilter) < 0)
        return false;
      var tg = (n.tags || [])
        .map(function (t) {
          return "#" + t;
        })
        .join(" ");
      return (
        ((n.t || "") + " " + (n.b || "") + " " + tg).toLowerCase().indexOf(q) >
        -1
      );
    })
    .sort(function (a, b) {
      return binMode
        ? b.x - a.x
        : (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.u - a.u;
    });
  var nb = notes.filter(function (n) {
    return n.x;
  }).length;
  binBtn.textContent = binMode
    ? "← Back to notes"
    : "Recently deleted" + (nb ? " (" + nb + ")" : "");
  if (binMode) {
    var h0 = document.createElement("p");
    h0.className = "empty";
    h0.textContent = "Notes here are removed for good after 30 days.";
    list.append(h0);
  }
  if (!f.length) {
    var p = document.createElement("p");
    p.className = "empty";
    p.textContent = binMode
      ? "Nothing here."
      : live().length
        ? "Nothing matches."
        : "No notes yet.";
    list.append(p);
    return;
  }
  var sections =
      !binMode &&
      !q &&
      !tagFilter &&
      f.some(function (n) {
        return n.pin;
      }),
    lastSec = null;
  f.forEach(function (n) {
    if (sections) {
      var sec = n.pin ? "Pinned" : "Notes";
      if (sec !== lastSec) {
        var sh = document.createElement("p");
        sh.className = "sec";
        sh.textContent = sec;
        list.append(sh);
        lastSec = sec;
      }
    }
    var b = document.createElement(binMode ? "div" : "button");
    b.className =
      "item" +
      (binMode ? " bin" : "") +
      (n.id === cur && !binMode ? " on" : "");
    var h = document.createElement("strong");
    h.textContent = n.t || "Untitled";
    var s = document.createElement("span"),
      np = n.p ? n.p.length : 0;
    s.textContent =
      fmtDate(binMode ? n.x : n.u) +
      " · " +
      ((n.b || "").replace(/\s+/g, " ").slice(0, 60) ||
        (np ? np + " photo" + (np > 1 ? "s" : "") : "Empty"));
    if (n.pin && !binMode) {
      var pi = document.createElement("span");
      pi.className = "pin";
      pi.innerHTML = svg(PIN);
      h.append(pi);
    }
    b.append(h, s);
    if (n.tags && n.tags.length) {
      var tl = document.createElement("span");
      tl.className = "tl";
      tl.textContent = n.tags
        .map(function (t) {
          return "#" + t;
        })
        .join(" ");
      b.append(tl);
    }
    if (binMode) {
      var a = document.createElement("div"),
        r = document.createElement("button"),
        k = document.createElement("button"),
        sure = false;
      a.className = "acts";
      r.textContent = "Restore";
      k.textContent = "Delete forever";
      r.onclick = function () {
        delete n.x;
        save();
        renderList();
        toast("Note restored");
      };
      k.onclick = function () {
        if (!sure) {
          sure = true;
          k.textContent = "Sure?";
          setTimeout(function () {
            sure = false;
            k.textContent = "Delete forever";
          }, 3000);
          return;
        }
        notes = notes.filter(function (x) {
          return x !== n;
        });
        save();
        renderList();
      };
      a.append(r, k);
      b.append(a);
    } else
      b.onclick = function () {
        select(n.id, true);
      };
    list.append(b);
  });
}
function upd() {
  var n = noteById(cur);
  stat.textContent = wc(n ? n.b : "") + " words · saved";
}
