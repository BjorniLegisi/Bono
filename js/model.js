/* Writing pad — The note format, and turning the page into saved data (and back). */

/* ---------- the document model ----------
   n.d = list of paragraphs; a paragraph is a list of text strings and photos {id,w,a,f}
   (w = width in %, f = text wraps around it, a = which side)                          */
function norm(n) {
  if (Array.isArray(n.d)) return;
  var lines = [],
    cur = [];
  function text(s) {
    s.split("\n").forEach(function (t, i) {
      if (i) {
        lines.push(cur);
        cur = [];
      }
      if (t) cur.push(t);
    });
  }
  if (Array.isArray(n.k) && n.k.length) {
    n.k.forEach(function (b) {
      if (b.x === "t") text(b.v || "");
      else {
        var w = b.w || (b.s === "s" ? 36 : b.s === "m" ? 62 : 100),
          a = b.a || "l";
        cur.push({ id: b.id, w: w, a: a, f: w < 99 && a !== "c" ? 1 : 0 });
      }
    });
  } else {
    (n.p || []).forEach(function (id) {
      cur.push({ id: id, w: 100, a: "l", f: 0 });
    });
    if (cur.length) {
      lines.push(cur);
      cur = [];
    }
    text(n.b || "");
  }
  lines.push(cur);
  n.d = lines;
  delete n.k;
  if (typeof n.b !== "string") n.b = "";
  if (!Array.isArray(n.p)) n.p = [];
}
function ser() {
  var lines = [],
    cur = [];
  function brk() {
    lines.push(cur);
    cur = [];
  }
  function run(t, m) {
    var last = cur[cur.length - 1];
    if (!(m.b || m.i || m.u)) {
      if (typeof last === "string") cur[cur.length - 1] += t;
      else cur.push(t);
      return;
    }
    if (
      last &&
      typeof last === "object" &&
      last.t !== undefined &&
      !!last.b === !!m.b &&
      !!last.i === !!m.i &&
      !!last.u === !!m.u
    ) {
      last.t += t;
      return;
    }
    var o = { t: t };
    if (m.b) o.b = 1;
    if (m.i) o.i = 1;
    if (m.u) o.u = 1;
    cur.push(o);
  }
  function text(t, m) {
    t.split(/\r?\n/).forEach(function (x, i) {
      if (i) brk();
      if (x) run(x, m);
    });
  }
  function marks(c, m) {
    var n = c.nodeName,
      st = c.style || {},
      fw = st.fontWeight,
      td = st.textDecoration || st.textDecorationLine || "";
    return {
      b: m.b || n === "B" || n === "STRONG" || fw === "bold" || +fw >= 600,
      i: m.i || n === "I" || n === "EM" || st.fontStyle === "italic",
      u: m.u || n === "U" || td.indexOf("underline") > -1,
    };
  }
  (function walk(nd, m) {
    nd.childNodes.forEach(function (c) {
      if (c.nodeType === 3) text(c.nodeValue.replace(/\u200b/g, ""), m);
      else if (c.nodeName === "IMG") {
        if (c.dataset.id) {
          var o = {
            id: c.dataset.id,
            w: Math.round((+c.dataset.w || 100) * 10) / 10,
            a: c.dataset.a || "l",
            f: c.classList.contains("fl") ? 1 : 0,
          };
          if (c.dataset.r) o.r = +c.dataset.r;
          cur.push(o);
        }
      } else if (c.nodeName === "BR") {
        if (!(nd !== ed && !c.nextSibling)) brk();
      } else if (c.nodeType === 1 && c.classList.contains("cap")) {
        var lp = cur[cur.length - 1];
        if (lp && lp.id) lp.cap = c.textContent;
        else text(c.textContent, m);
      } else if (c.nodeType === 1) {
        if (BLK.test(c.nodeName)) {
          if (cur.length) brk();
          if (nd === ed && c.dataset && c.dataset.p) {
            var mk = { p: c.dataset.p };
            if (c.dataset.c) mk.c = 1;
            cur.push(mk);
          }
          walk(c, m);
          brk();
        } else walk(c, marks(c, m));
      }
    });
  })(ed, { b: 0, i: 0, u: 0 });
  if (cur.length || !lines.length) lines.push(cur);
  return lines;
}
function derive(n) {
  var t = [],
    ps = [];
  n.d.forEach(function (l) {
    var x = "";
    l.forEach(function (it) {
      if (typeof it === "string") x += it;
      else if (it.id) {
        ps.push(it.id);
        if (it.cap) x += (x ? " " : "") + it.cap;
      } else if (it.t) x += it.t;
    });
    t.push(x);
  });
  n.b = t.join("\n");
  n.p = ps;
}
function sync(n) {
  n.d = ser();
  derive(n);
}
