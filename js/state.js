/* Writing pad — Shared state, constants and references to page elements. Loaded first. */

var KEY = "writing-pad-v1",
  notes = [],
  cur = null,
  q = "",
  armed = false,
  timer = null,
  db = null,
  mem = {},
  H = {},
  binMode = false,
  loadedOk = false,
  DL = null,
  tt = 0,
  tact = null,
  tagFilter = null,
  editBusy = false,
  CR = null,
  selIm = null,
  lastR = null,
  G = null,
  D = null,
  lastTap = 0,
  lastTapIm = null,
  wt = 0,
  sure = false,
  st = 0,
  et = 0,
  pq = 0,
  vt = 0;
var BLK = /^(DIV|P|LI|UL|OL|H[1-6]|BLOCKQUOTE|PRE|SECTION|ARTICLE|TABLE|TR)$/;
var $ = function (s) {
  return document.querySelector(s);
};
var app = $("#app"),
  list = $("#list"),
  title = $("#title"),
  doc = $("#doc"),
  ed = $("#ed"),
  sel = $("#sel"),
  stat = $("#stat"),
  fbar = $("#fmt"),
  ub = $("#undo"),
  rb = $("#redo"),
  more = $("#more"),
  menu = $("#menu"),
  toastEl = $("#toast"),
  binBtn = $("#binBtn"),
  rst = $("#rst"),
  view = $("#view"),
  pic = $("#pic"),
  pct = $("#sel .pct"),
  dl = $("#sel .dl"),
  tagbar = $("#tagbar"),
  chips = $("#chips"),
  tagin = $("#tagin"),
  taglist = $("#taglist"),
  aiBtn = $("#aiBtn"),
  aiSep = $("#aiSep"),
  aiPanel = $("#ai"),
  aiCtx = $("#aiCtx"),
  aiQ = $("#aiQ"),
  aiRes = $("#aiRes"),
  aiTxt = $("#aiTxt"),
  aiBtns = $("#aiBtns"),
  ppill = $("#pp"),
  capIn = $("#capIn"),
  cropEl = $("#crop"),
  crCv = $("#crCv"),
  crStage = $("#crStage"),
  crRatios = $("#crRatios"),
  crApply = $("#crApply"),
  crCancel = $("#crCancel");

var TRASH = '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>';

var PIN =
  '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>';

var REDUCED = !!(
    window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches
  ),
  EASE = "cubic-bezier(.2,.8,.2,1)";
