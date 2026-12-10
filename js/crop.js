/* Writing pad — Cropping a photo: a full-screen editor with a draggable crop frame. */

var CURSORS = {
  nw: "nwse-resize",
  se: "nwse-resize",
  ne: "nesw-resize",
  sw: "nesw-resize",
  n: "ns-resize",
  s: "ns-resize",
  w: "ew-resize",
  e: "ew-resize",
  move: "move",
};

function openCrop(im) {
  if (editBusy) return;
  editBusy = true;
  loadFullImage(im.dataset.id, function (img) {
    editBusy = false;
    if (!img) {
      toast("Couldn’t open that photo");
      return;
    }
    CR = {
      im: im,
      img: img,
      ratio: 0,
      rx: 0,
      ry: 0,
      rw: img.width,
      rh: img.height,
      drag: null,
      k: 1,
      dpr: Math.min(2, window.devicePixelRatio || 1),
    };
    cropEl.hidden = false;
    crRatios.querySelectorAll("button").forEach(function (b) {
      b.classList.toggle("on", b.dataset.r === "0");
    });
    sizeCrop();
    drawCrop();
  });
}
function closeCrop() {
  cropEl.hidden = true;
  CR = null;
}
function sizeCrop() {
  var st = crStage.getBoundingClientRect(),
    W = CR.img.width,
    H = CR.img.height;
  CR.k = Math.min((st.width || W) / W, (st.height || H) / H, 1);
  crCv.style.width = Math.round(W * CR.k) + "px";
  crCv.style.height = Math.round(H * CR.k) + "px";
  crCv.width = Math.round(W * CR.k * CR.dpr);
  crCv.height = Math.round(H * CR.k * CR.dpr);
}
function drawCrop() {
  var c = crCv.getContext("2d");
  if (!c) return;
  var k = CR.k * CR.dpr,
    x = CR.rx * k,
    y = CR.ry * k,
    w = CR.rw * k,
    h = CR.rh * k,
    d = CR.dpr,
    i;
  c.clearRect(0, 0, crCv.width, crCv.height);
  c.drawImage(CR.img, 0, 0, crCv.width, crCv.height);
  c.fillStyle = "rgba(0,0,0,.55)"; /* dim everything outside the frame */
  c.fillRect(0, 0, crCv.width, y);
  c.fillRect(0, y + h, crCv.width, crCv.height - y - h);
  c.fillRect(0, y, x, h);
  c.fillRect(x + w, y, crCv.width - x - w, h);
  c.strokeStyle = "rgba(255,255,255,.4)";
  c.lineWidth = d;
  for (i = 1; i < 3; i++) {
    c.beginPath();
    c.moveTo(x + (w * i) / 3, y);
    c.lineTo(x + (w * i) / 3, y + h);
    c.moveTo(x, y + (h * i) / 3);
    c.lineTo(x + w, y + (h * i) / 3);
    c.stroke();
  }
  c.strokeStyle = "#fff";
  c.lineWidth = 2 * d;
  c.strokeRect(x, y, w, h);
  c.fillStyle = "#fff";
  var s = 14 * d;
  [
    [x, y],
    [x + w, y],
    [x, y + h],
    [x + w, y + h],
  ].forEach(function (p) {
    c.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);
  });
}
function cropPoint(e) {
  /* pointer position in photo pixels */
  var b = crCv.getBoundingClientRect();
  return {
    x: ((e.clientX - b.left) * CR.img.width) / (b.width || 1),
    y: ((e.clientY - b.top) * CR.img.height) / (b.height || 1),
  };
}
function cropHit(p) {
  var tol = 24 / CR.k,
    x1 = CR.rx,
    y1 = CR.ry,
    x2 = CR.rx + CR.rw,
    y2 = CR.ry + CR.rh;
  function near(a, b) {
    return Math.abs(a - b) <= tol;
  }
  var nx = near(p.x, x1),
    ex = near(p.x, x2),
    ny = near(p.y, y1),
    sy = near(p.y, y2);
  if (ny && nx) return "nw";
  if (ny && ex) return "ne";
  if (sy && nx) return "sw";
  if (sy && ex) return "se";
  var inX = p.x > x1 && p.x < x2,
    inY = p.y > y1 && p.y < y2;
  if (!CR.ratio) {
    /* sides can only be dragged on their own when the shape is free */
    if (ny && inX) return "n";
    if (sy && inX) return "s";
    if (nx && inY) return "w";
    if (ex && inY) return "e";
  }
  return inX && inY ? "move" : null;
}
function cropDrag(p) {
  var d = CR.drag,
    r = d.r,
    W = CR.img.width,
    H = CR.img.height,
    min = Math.max(24, Math.min(W, H) * 0.05),
    h = d.h;
  var ox1 = r.x,
    oy1 = r.y,
    ox2 = r.x + r.w,
    oy2 = r.y + r.h,
    x1 = ox1,
    y1 = oy1,
    x2 = ox2,
    y2 = oy2,
    dx = p.x - d.p.x,
    dy = p.y - d.p.y;
  if (h === "move") {
    x1 = clamp(ox1 + dx, 0, W - r.w);
    y1 = clamp(oy1 + dy, 0, H - r.h);
    x2 = x1 + r.w;
    y2 = y1 + r.h;
  } else if (CR.ratio) {
    /* fixed shape: grow from the opposite corner */
    var west = h.indexOf("w") > -1,
      north = h.indexOf("n") > -1,
      ax = west ? ox2 : ox1,
      ay = north ? oy2 : oy1,
      maxW = west ? ax : W - ax,
      maxH = north ? ay : H - ay,
      w = Math.max(Math.abs(p.x - ax), Math.abs(p.y - ay) * CR.ratio);
    w = Math.max(min, Math.min(w, maxW, maxH * CR.ratio));
    var hh = w / CR.ratio;
    x1 = west ? ax - w : ax;
    x2 = west ? ax : ax + w;
    y1 = north ? ay - hh : ay;
    y2 = north ? ay : ay + hh;
  } else {
    if (h.indexOf("n") > -1) y1 = clamp(oy1 + dy, 0, oy2 - min);
    if (h.indexOf("s") > -1) y2 = clamp(oy2 + dy, oy1 + min, H);
    if (h.indexOf("w") > -1) x1 = clamp(ox1 + dx, 0, ox2 - min);
    if (h.indexOf("e") > -1) x2 = clamp(ox2 + dx, ox1 + min, W);
  }
  CR.rx = x1;
  CR.ry = y1;
  CR.rw = x2 - x1;
  CR.rh = y2 - y1;
}

crCv.addEventListener("pointerdown", function (e) {
  if (!CR) return;
  e.preventDefault();
  try {
    crCv.setPointerCapture(e.pointerId);
  } catch (x) {}
  var p = cropPoint(e),
    h = cropHit(p);
  CR.drag = h
    ? { h: h, p: p, r: { x: CR.rx, y: CR.ry, w: CR.rw, h: CR.rh } }
    : null;
});
crCv.addEventListener("pointermove", function (e) {
  if (!CR) return;
  var p = cropPoint(e);
  if (!CR.drag) {
    crCv.style.cursor = CURSORS[cropHit(p)] || "default";
    return;
  }
  cropDrag(p);
  drawCrop();
});
function cropRelease() {
  if (CR) CR.drag = null;
}
crCv.addEventListener("pointerup", cropRelease);
crCv.addEventListener("pointercancel", cropRelease);
crRatios.addEventListener("click", function (e) {
  var b = e.target.closest("button");
  if (!b || !CR) return;
  var r = +b.dataset.r;
  CR.ratio = r;
  crRatios.querySelectorAll("button").forEach(function (x) {
    x.classList.toggle("on", x === b);
  });
  if (r) {
    /* the biggest frame of that shape inside the current one, kept centred */
    var w = CR.rw,
      h = w / r;
    if (h > CR.rh) {
      h = CR.rh;
      w = h * r;
    }
    CR.rx += (CR.rw - w) / 2;
    CR.ry += (CR.rh - h) / 2;
    CR.rw = w;
    CR.rh = h;
  }
  drawCrop();
});
crApply.addEventListener("click", function () {
  var c = CR;
  if (!c) return;
  closeCrop();
  if (c.rw >= c.img.width - 1 && c.rh >= c.img.height - 1)
    return; /* nothing was cropped */
  if (!ed.contains(c.im)) return;
  swapPhoto(
    c.im,
    encodeImage(c.img, {
      sx: Math.round(c.rx),
      sy: Math.round(c.ry),
      sw: Math.round(c.rw),
      sh: Math.round(c.rh),
    }),
  );
});
crCancel.addEventListener("click", closeCrop);
window.addEventListener("resize", function () {
  if (CR) {
    sizeCrop();
    drawCrop();
  }
});
