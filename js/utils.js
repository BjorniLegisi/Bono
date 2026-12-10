/* Writing pad — Small helpers used everywhere (word count, dates, escaping, icons…). */

function wc(t) {
  var m = (t || "").trim().match(/\S+/g);
  return m ? m.length : 0;
}
function fmtDate(ts) {
  var d = new Date(ts),
    n = new Date();
  return d.toDateString() === n.toDateString()
    ? d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString([], { month: "short", day: "numeric" });
}
function noteById(id) {
  for (var i = 0; i < notes.length; i++)
    if (notes[i].id === id) return notes[i];
  return null;
}
function clamp(v, a, z) {
  return Math.max(a, Math.min(z, v));
}
function blockOf(n) {
  while (n && n.parentNode !== ed) n = n.parentNode;
  return n;
}

function svg(p) {
  return (
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    p +
    "</svg>"
  );
}

function esc(t) {
  return String(t)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
function slug(t) {
  return (
    (t || "")
      .replace(/[^\w\- ]+/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 40) || "note"
  );
}
function day() {
  return new Date().toISOString().slice(0, 10);
}
