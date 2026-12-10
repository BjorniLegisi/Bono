/* Writing pad — Editing a photo: captions, turning it, and swapping in the edited picture. */

function newPhotoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/* the best stored copy of a photo, loaded as an image we can draw from */
function loadFullImage(id, cb) {
  getFull(id, function (f) {
    function go(src) {
      if (!src) return cb(null);
      var im = new Image();
      im.onload = function () {
        cb(im);
      };
      im.onerror = function () {
        cb(null);
      };
      im.src = src;
    }
    if (f) go(f);
    else getPhoto(id, go);
  });
}
/* an edited picture is saved as a NEW photo, so Undo can still bring the old one back */
function swapPhoto(im, e) {
  var id = newPhotoId();
  putPhoto(id, e.t);
  putPhoto(id + ":f", e.f, true);
  flush();
  flip(function () {
    im.dataset.id = id;
    im.dataset.r = e.r;
    im.style.aspectRatio = "1 / " + e.r;
    im.src = e.t;
  });
  commit();
  place();
}
function rotatePhoto(im, deg) {
  /* 90 = clockwise, 270 = counter-clockwise */
  if (editBusy) return;
  editBusy = true;
  loadFullImage(im.dataset.id, function (img) {
    editBusy = false;
    if (!img) {
      toast("Couldn’t open that photo");
      return;
    }
    if (!ed.contains(im)) return;
    swapPhoto(im, encodeImage(img, { rot: deg }));
  });
}

/* ---------- captions ----------
   a caption is a small text element right after its photo; it floats and wraps together with it */
function capOf(im) {
  var n = im.nextSibling;
  return n && n.nodeType === 1 && n.classList.contains("cap") ? n : null;
}
function setCaption(im, text) {
  text = String(text || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
  var c = capOf(im);
  if (!text) {
    if (c) c.remove();
    im.classList.remove("hascap");
    return;
  }
  if (!c) {
    c = document.createElement("span");
    c.className = "cap";
    c.contentEditable = "false";
    im.after(c);
  }
  c.textContent = text;
  im.classList.add("hascap");
  layout(im);
}
function startCaption() {
  if (!selIm) return;
  var c = capOf(selIm);
  ppill.classList.add("editing");
  ppill.querySelectorAll("[data-pa]").forEach(function (b) {
    b.hidden = b.dataset.pa !== "ok";
  });
  capIn.hidden = false;
  capIn.value = c ? c.textContent : "";
  place();
  capIn.focus();
}
function endCaption() {
  if (capIn.hidden && !ppill.classList.contains("editing")) return;
  ppill.classList.remove("editing");
  ppill.querySelectorAll("[data-pa]").forEach(function (b) {
    b.hidden = b.dataset.pa === "ok";
  });
  capIn.hidden = true;
}
function saveCaption() {
  var im = selIm;
  if (!im) return;
  var v = capIn.value;
  flush();
  flip(function () {
    setCaption(im, v);
  });
  endCaption();
  commit();
  place();
}

/* the small toolbar under a selected photo */
ppill.addEventListener("pointerdown", function (e) {
  if (e.target.closest("button")) e.preventDefault();
});
ppill.addEventListener("click", function (e) {
  var b = e.target.closest("button");
  if (!b || !selIm) return;
  var a = b.dataset.pa;
  if (a === "cap") startCaption();
  else if (a === "ok") saveCaption();
  else if (a === "l") rotatePhoto(selIm, 270);
  else if (a === "r") rotatePhoto(selIm, 90);
  else if (a === "crop") openCrop(selIm);
});
capIn.addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    e.preventDefault();
    saveCaption();
  } else if (e.key === "Escape") {
    e.stopPropagation();
    endCaption();
  }
});
/* tapping a caption selects its photo and lets you edit the caption */
ed.addEventListener("click", function (e) {
  var c = e.target.closest && e.target.closest(".cap");
  if (!c || !ed.contains(c)) return;
  var im = c.previousSibling;
  if (im && im.nodeType === 1 && im.classList.contains("ph")) {
    choose(im);
    startCaption();
  }
});
