/* Writing pad — Saving notes in the browser and keeping photos in IndexedDB; shrinking photos. */

function load() {
  try {
    var r = localStorage.getItem(KEY);
    notes = r ? JSON.parse(r) : [];
    loadedOk = true;
  } catch (e) {
    notes = [];
  }
  if (!Array.isArray(notes)) {
    notes = [];
    loadedOk = false;
  }
  var keep = notes.filter(function (n) {
    return !(n.x && Date.now() - n.x > 30 * 864e5);
  }); /* the bin empties itself after 30 days */
  if (keep.length !== notes.length) {
    notes = keep;
    save();
  }
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(notes));
  } catch (e) {}
}

/* ---------- photo storage ---------- */
function idb(cb) {
  if (db) return cb(db);
  try {
    var r = indexedDB.open("writing-pad", 1);
    r.onupgradeneeded = function () {
      r.result.createObjectStore("p");
    };
    r.onsuccess = function () {
      db = r.result;
      cb(db);
    };
    r.onerror = function () {
      cb(null);
    };
  } catch (e) {
    cb(null);
  }
}
function putPhoto(id, data, nomem) {
  if (!nomem) mem[id] = data;
  idb(function (d) {
    if (!d) return;
    try {
      d.transaction("p", "readwrite").objectStore("p").put(data, id);
    } catch (e) {}
  });
}
function getPhoto(id, cb) {
  if (mem[id]) return cb(mem[id]);
  idb(function (d) {
    if (!d) return cb(null);
    try {
      var r = d.transaction("p").objectStore("p").get(id);
      r.onsuccess = function () {
        if (r.result) mem[id] = r.result;
        cb(r.result || null);
      };
      r.onerror = function () {
        cb(null);
      };
    } catch (e) {
      cb(null);
    }
  });
}
function getFull(id, cb) {
  idb(function (d) {
    if (!d) return cb(null);
    try {
      var r = d
        .transaction("p")
        .objectStore("p")
        .get(id + ":f");
      r.onsuccess = function () {
        cb(r.result || null);
      };
      r.onerror = function () {
        cb(null);
      };
    } catch (e) {
      cb(null);
    }
  });
}
function photoIds(n) {
  var o = {};
  (n.p || []).forEach(function (i) {
    o[i] = 1;
  });
  (n.d || []).forEach(function (l) {
    l.forEach(function (it) {
      if (it && it.id) o[it.id] = 1;
    });
  });
  (n.k || []).forEach(function (b) {
    if (b && b.id) o[b.id] = 1;
  });
  return Object.keys(o);
}
/* once per visit: drop stored photos that no note uses any more */
function cleanupPhotos() {
  if (!loadedOk || !notes.length) return;
  idb(function (d) {
    if (!d) return;
    try {
      var os = d.transaction("p", "readwrite").objectStore("p"),
        rq = os.getAllKeys(),
        used = {};
      notes.forEach(function (n) {
        photoIds(n).forEach(function (id) {
          used[id] = 1;
          used[id + ":f"] = 1;
        });
      });
      rq.onsuccess = function () {
        rq.result.forEach(function (k) {
          if (!used[k]) os.delete(k);
        });
      };
    } catch (e) {}
  });
}
/* draws (part of) a picture, optionally turned, and makes the two stored copies:
   a lighter one for the note and a bigger one for full screen.  rot: 0, 90 (clockwise), 180, 270 */
function encodeImage(img, o) {
  o = o || {};
  var sx = o.sx || 0,
    sy = o.sy || 0,
    sw = o.sw || img.width,
    sh = o.sh || img.height,
    rot = o.rot || 0;
  var turned = rot === 90 || rot === 270,
    W = turned ? sh : sw,
    H = turned ? sw : sh;
  function enc(max, q) {
    var k = Math.min(1, max / Math.max(W, H)),
      c = document.createElement("canvas"),
      x;
    c.width = Math.max(1, Math.round(W * k));
    c.height = Math.max(1, Math.round(H * k));
    x = c.getContext("2d");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.translate(c.width / 2, c.height / 2);
    x.rotate((rot * Math.PI) / 180);
    var dw = turned ? c.height : c.width,
      dh = turned ? c.width : c.height;
    x.drawImage(img, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
    return c.toDataURL("image/jpeg", q);
  }
  return { t: enc(1000, 0.78), f: enc(2200, 0.85), r: +(H / W).toFixed(3) };
}
function shrink(file, cb) {
  var fr = new FileReader();
  fr.onload = function () {
    var img = new Image();
    img.onload = function () {
      cb(encodeImage(img));
    };
    img.onerror = function () {
      cb(null);
    };
    img.src = fr.result;
  };
  fr.onerror = function () {
    cb(null);
  };
  fr.readAsDataURL(file);
}
