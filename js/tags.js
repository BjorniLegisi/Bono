/* Writing pad — Tags on notes, the tag filter in the sidebar, and pinning notes. */

/* "#Uni Work" -> "uni-work": lower case, no spaces, letters/digits/-/_ only, 24 characters at most */
function normTag(s) {
  return String(s || "")
    .trim()
    .replace(/^#+/, "")
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}_-]/gu, "")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
}
/* every tag in use (not counting notes in the bin) with how many notes have it */
function allTags() {
  var c = {};
  notes.forEach(function (n) {
    if (n.x) return;
    (n.tags || []).forEach(function (t) {
      c[t] = (c[t] || 0) + 1;
    });
  });
  return c;
}

/* the tags of the open note, under its title */
function renderTags() {
  var n = noteById(cur),
    mine = (n && n.tags) || [];
  chips.textContent = "";
  mine.forEach(function (t) {
    var c = document.createElement("span"),
      x = document.createElement("button");
    c.className = "chip";
    c.textContent = "#" + t;
    x.type = "button";
    x.textContent = "×";
    x.setAttribute("aria-label", "Remove tag " + t);
    x.onclick = function () {
      removeTag(t);
    };
    c.append(x);
    chips.append(c);
  });
  taglist.textContent = ""; /* suggestions: tags you already use elsewhere */
  Object.keys(allTags())
    .filter(function (t) {
      return mine.indexOf(t) < 0;
    })
    .sort()
    .forEach(function (t) {
      var o = document.createElement("option");
      o.value = t;
      taglist.append(o);
    });
}
function addTag(raw) {
  var n = noteById(cur),
    t = normTag(raw);
  if (!n || !t) return false;
  n.tags = n.tags || [];
  if (n.tags.indexOf(t) > -1 || n.tags.length >= 10) return false;
  flush();
  n.tags.push(t);
  commit();
  renderTags();
  return true;
}
function removeTag(t) {
  var n = noteById(cur);
  if (!n || !n.tags) return;
  flush();
  n.tags = n.tags.filter(function (x) {
    return x !== t;
  });
  if (!n.tags.length) delete n.tags;
  commit();
  renderTags();
}
tagin.addEventListener("keydown", function (e) {
  if (e.key === "Enter" || e.key === "," || e.key === " ") {
    e.preventDefault();
    if (tagin.value.trim()) {
      addTag(tagin.value);
      tagin.value = "";
    }
  } else if (e.key === "Backspace" && !tagin.value) {
    /* Backspace on an empty box removes the last tag */
    var n = noteById(cur);
    if (n && n.tags && n.tags.length) removeTag(n.tags[n.tags.length - 1]);
  }
});
tagin.addEventListener("input", function (e) {
  /* picking a suggestion from the list */
  if (e.inputType === "insertReplacementText" || !e.inputType) {
    addTag(tagin.value);
    tagin.value = "";
  }
});
tagin.addEventListener("blur", function () {
  if (tagin.value.trim()) {
    addTag(tagin.value);
    tagin.value = "";
  }
});

/* the row of tags above the notes list: tap one to see only those notes */
function renderTagbar() {
  var c = allTags(),
    ks = Object.keys(c).sort();
  if (tagFilter && !c[tagFilter]) tagFilter = null;
  tagbar.hidden = binMode || !ks.length;
  tagbar.textContent = "";
  if (tagbar.hidden) return;
  function chip(label, key) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "tag" + (key === tagFilter ? " on" : "");
    b.textContent = label;
    b.onclick = function () {
      tagFilter = tagFilter === key ? null : key;
      renderList();
    };
    return b;
  }
  tagbar.append(chip("All", null));
  ks.forEach(function (t) {
    tagbar.append(chip("#" + t + " " + c[t], t));
  });
}

/* pinned notes stay at the top of the list */
function togglePin() {
  flush();
  var n = noteById(cur);
  if (!n) return;
  if (n.pin) delete n.pin;
  else n.pin = Date.now();
  save();
  renderList();
  toast(n.pin ? "Pinned to the top" : "Unpinned");
}
