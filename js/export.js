/* Writing pad — Export a note, back up everything, restore from a backup. */

/* ---------- export, backup, restore ---------- */
try {
  if (window.claude && window.claude.use)
    window.claude
      .use("downloads")
      .then(function (x) {
        DL = x;
      })
      .catch(function () {});
} catch (e) {}

/* inside Claude the page asks for permission to save a file; in a normal browser it is a plain download */
function canSave() {
  return !!DL || !window.claude;
}
function saveFile(name, blob) {
  if (DL) {
    DL.save({ filename: name, data: blob })
      .then(function () {
        toast("Saved “" + name + "”");
      })
      .catch(function (e) {
        if (!e || e.code !== "declined") toast("Couldn’t save the file");
      });
    return;
  }
  if (window.claude) {
    toast("Saving files isn’t available here");
    return;
  }
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(function () {
    URL.revokeObjectURL(a.href);
  }, 4000);
  toast("Saved “" + name + "”");
}
function loadPics(ids, full, cb) {
  var out = {},
    i = 0;
  (function next() {
    if (i >= ids.length) return cb(out);
    var id = ids[i++];
    function got(d) {
      if (d) out[id] = d;
      next();
    }
    if (full)
      getFull(id, function (f) {
        if (f) got(f);
        else getPhoto(id, got);
      });
    else getPhoto(id, got);
  })();
}
function noteHTML(n, pics) {
  var out = [],
    open = "";
  function close() {
    if (open) {
      out.push("</" + open + ">");
      open = "";
    }
  }
  n.d.forEach(function (l) {
    var mk = l[0] && l[0].p ? l[0] : null,
      p = mk ? mk.p : "";
    var body = l
      .map(function (it) {
        if (typeof it === "string") return esc(it);
        if (it.p) return "";
        if (it.id) {
          var src = pics[it.id];
          if (!src) return "";
          var w = +it.w || 100,
            mg =
              w < 99
                ? it.a === "r"
                  ? "float:right;margin:4px 0 8px 16px;"
                  : "float:left;margin:4px 16px 8px 0;"
                : "display:block;margin:8px 0;";
          if (it.cap)
            return (
              '<span style="display:block;width:' +
              w +
              "%;" +
              mg +
              '"><img src="' +
              src +
              '" style="display:block;width:100%;height:auto;border-radius:8px" alt="Photo"><span style="display:block;margin-top:4px;font:italic 14px/1.4 Georgia,serif;color:#7a746b;text-align:center">' +
              esc(it.cap) +
              "</span></span>"
            );
          return (
            '<img src="' +
            src +
            '" style="width:' +
            w +
            "%;height:auto;border-radius:8px;" +
            mg +
            '" alt="Photo">'
          );
        }
        var h = esc(it.t || "");
        if (it.u) h = "<u>" + h + "</u>";
        if (it.i) h = "<i>" + h + "</i>";
        if (it.b) h = "<b>" + h + "</b>";
        return h;
      })
      .join("");
    if (p === "ul" || p === "ol") {
      if (open !== p) {
        close();
        open = p;
        out.push("<" + p + ">");
      }
      out.push("<li>" + (body || "&nbsp;") + "</li>");
      return;
    }
    close();
    if (p === "h1") out.push("<h2>" + body + "</h2>");
    else if (p === "h2") out.push("<h3>" + body + "</h3>");
    else if (p === "todo")
      out.push("<p>" + (mk.c ? "☑ " : "☐ ") + body + "</p>");
    else out.push("<p>" + (body || "&nbsp;") + "</p>");
  });
  close();
  return (
    '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
    esc(n.t || "Untitled") +
    '</title><style>body{max-width:720px;margin:40px auto;padding:0 20px;font:18px/1.7 Georgia,"Iowan Old Style",serif;color:#1f1d1a}h1{font-size:30px;line-height:1.3}h2{font-size:24px;line-height:1.3;margin:1em 0 .3em}h3{font-size:20px;line-height:1.35;margin:.9em 0 .25em}p{margin:0 0 .6em;white-space:pre-wrap;overflow-wrap:break-word}ul,ol{margin:0 0 .6em;padding-left:1.4em}p.tags{color:#7a746b;font-size:15px}@media print{body{margin:0;max-width:none}}</style></head><body>' +
    (n.t ? "<h1>" + esc(n.t) + "</h1>" : "") +
    (n.tags && n.tags.length
      ? '<p class="tags">' +
        n.tags
          .map(function (t) {
            return "#" + esc(t);
          })
          .join(" ") +
        "</p>"
      : "") +
    out.join("\n") +
    "</body></html>"
  );
}
function noteMD(n) {
  var out = [],
    prev = "",
    num = 0;
  n.d.forEach(function (l) {
    var mk = l[0] && l[0].p ? l[0] : null,
      p = mk ? mk.p : "";
    var t = l
      .map(function (it) {
        if (typeof it === "string") return it;
        if (it.p) return "";
        if (it.id) return it.cap ? "*(photo: " + it.cap + ")*" : "*(photo)*";
        var x = it.t || "";
        if (!x.trim()) return x;
        if (it.b) x = "**" + x + "**";
        if (it.i) x = "*" + x + "*";
        if (it.u) x = "<u>" + x + "</u>";
        return x;
      })
      .join("");
    var line;
    if (p === "h1") line = "## " + t;
    else if (p === "h2") line = "### " + t;
    else if (p === "ul") line = "- " + t;
    else if (p === "ol") {
      num = prev === "ol" ? num + 1 : 1;
      line = num + ". " + t;
    } else if (p === "todo") line = (mk.c ? "- [x] " : "- [ ] ") + t;
    else line = t;
    if (out.length)
      out.push(
        (p === "ul" || p === "ol" || p === "todo") && prev === p
          ? "\n"
          : "\n\n",
      );
    out.push(line);
    prev = p;
  });
  return (
    (n.t ? "# " + n.t + "\n\n" : "") +
    (n.tags && n.tags.length
      ? "Tags: " +
        n.tags
          .map(function (t) {
            return "#" + t;
          })
          .join(" ") +
        "\n\n"
      : "") +
    out.join("")
  );
}
function exportNote(kind) {
  var n = noteById(cur);
  if (!n) return;
  var name = slug(n.t) + "-" + day();
  if (kind === "md") {
    saveFile(name + ".md", new Blob([noteMD(n)], { type: "text/markdown" }));
    return;
  }
  loadPics(photoIds(n), true, function (pics) {
    saveFile(
      name + ".html",
      new Blob([noteHTML(n, pics)], { type: "text/html" }),
    );
  });
}
function backup() {
  toast("Preparing your backup…");
  var ids = {};
  notes.forEach(function (n) {
    photoIds(n).forEach(function (i) {
      ids[i] = 1;
    });
  });
  var all = Object.keys(ids),
    photos = {},
    i = 0;
  (function next() {
    if (i >= all.length) {
      var data = {
        app: "writing-pad",
        v: 1,
        saved: new Date().toISOString(),
        notes: notes,
        photos: photos,
      };
      saveFile(
        "writing-pad-backup-" + day() + ".json",
        new Blob([JSON.stringify(data)], { type: "application/json" }),
      );
      return;
    }
    var id = all[i++];
    getPhoto(id, function (t) {
      getFull(id, function (f) {
        if (t) photos[id] = { t: t, f: f || null };
        next();
      });
    });
  })();
}
rst.addEventListener("change", function () {
  var f = rst.files && rst.files[0];
  rst.value = "";
  if (!f) return;
  var fr = new FileReader();
  fr.onload = function () {
    var o;
    try {
      o = JSON.parse(fr.result);
    } catch (e) {
      o = null;
    }
    if (!o || o.app !== "writing-pad" || !Array.isArray(o.notes)) {
      toast("That doesn’t look like a Writing pad backup");
      return;
    }
    flush();
    Object.keys(o.photos || {}).forEach(function (id) {
      var p = o.photos[id];
      if (p && p.t) {
        putPhoto(id, p.t);
        if (p.f) putPhoto(id + ":f", p.f, true);
      }
    });
    var added = 0;
    o.notes.forEach(function (b) {
      if (!b || !b.id) return;
      var ex = noteById(b.id);
      if (!ex) {
        notes.push(b);
        added++;
      } else if ((b.u || 0) > (ex.u || 0)) {
        notes[notes.indexOf(ex)] = b;
        delete H[b.id];
        added++;
      }
    });
    save();
    var l = live(),
      c = noteById(cur);
    if (l.length) select(c && !c.x ? cur : l[0].id, false);
    else renderList();
    toast(
      added
        ? "Restored " + added + " note" + (added > 1 ? "s" : "")
        : "Nothing new in that backup",
    );
  };
  fr.readAsText(f);
});
