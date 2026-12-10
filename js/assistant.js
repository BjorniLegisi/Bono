/* Writing pad — “Ask Claude”: fix spelling, improve, shorten, summarize, suggest a title, or ask anything about your text. */

var AI = null,
  aiRun = null,
  aiData = null;
var AI_TASKS = {
  fix: "Fix spelling, grammar and punctuation. Keep the wording, tone and meaning exactly as they are.",
  improve:
    "Rewrite the text so it is clearer and flows better. Keep the meaning, the tone and the original language.",
  shorter:
    "Make the text about half as long. Keep the key points and the original language.",
  summary:
    "Summarize the note in 2 to 4 short sentences, in the same language as the note.",
  title:
    "Suggest one short title (at most 8 words) for the note, in the same language as the note.",
};

/* the button only appears where Claude help is available (it is not in a plain browser) */
try {
  if (window.claude && window.claude.use)
    window.claude
      .use("sample")
      .then(function (x) {
        AI = x || null;
        aiBtn.hidden = aiSep.hidden = !AI;
      })
      .catch(function () {});
} catch (e) {}

/* plain text of a selection, one line per paragraph */
function rangeText(r) {
  var d = document.createElement("div"),
    parts = [],
    cur = "";
  d.append(r.cloneContents());
  [].forEach.call(d.childNodes, function (c) {
    if (c.nodeType === 1 && BLK.test(c.nodeName)) {
      if (cur) {
        parts.push(cur);
        cur = "";
      }
      parts.push(c.textContent);
    } else cur += c.textContent;
  });
  if (cur) parts.push(cur);
  return parts.join("\n");
}
function aiContext() {
  var n = noteById(cur),
    r =
      lastR && ed.contains(lastR.startContainer) && !lastR.collapsed
        ? lastR
        : null,
    t = r ? rangeText(r).trim() : "";
  return { sel: t, range: t ? r.cloneRange() : null, whole: n ? n.b : "" };
}
function aiShowContext() {
  var c = aiData;
  aiCtx.textContent = c.sel
    ? "Selected text · " + wc(c.sel) + " words"
    : "Whole note · " + wc(c.whole) + " words";
  aiPanel.querySelectorAll("[data-need]").forEach(function (b) {
    b.disabled = !c.sel;
    b.title = c.sel ? "" : "Select some text in the note first";
  });
}
function toggleAI() {
  if (aiPanel.hidden) openAI();
  else closeAI();
}
function openAI() {
  flush();
  aiData = aiContext();
  aiPanel.hidden = false;
  aiRes.hidden = true;
  aiQ.value = "";
  aiPanel.classList.remove("busy");
  aiBtn.classList.add("on");
  aiShowContext();
}
function closeAI() {
  cancelAI();
  aiPanel.hidden = true;
  aiBtn.classList.remove("on");
}
function cancelAI() {
  if (aiRun) {
    aiRun.abort();
    aiRun = null;
  }
  aiPanel.classList.remove("busy");
}
function aiMsg(m) {
  aiRes.hidden = false;
  aiTxt.classList.remove("wait");
  aiTxt.textContent = m;
  aiBtns.textContent = "";
}

function runAI(task, custom) {
  if (!AI || aiPanel.classList.contains("busy")) return;
  flush();
  var c = aiData || aiContext(),
    n = noteById(cur);
  var useSel =
    !!c.sel &&
    (task === "fix" ||
      task === "improve" ||
      task === "shorter" ||
      task === "custom");
  var text = useSel ? c.sel : n ? n.b : "";
  var job = task === "custom" ? String(custom || "").trim() : AI_TASKS[task];
  if (!job) return;
  if (!text.trim()) {
    aiMsg("There’s nothing to work on yet — write something first.");
    return;
  }
  if (text.length > 20000) {
    aiMsg("That’s a lot of text — select a smaller part and try again.");
    return;
  }
  var prompt =
    "You are helping edit text in someone’s personal notes app.\nTask: " +
    job +
    "\nReply with ONLY the resulting text — no introduction, no explanation, no quotation marks around it, no markdown formatting.\n\nTEXT:\n" +
    text;
  var ctl = (aiRun = new AbortController());
  aiPanel.classList.add("busy");
  aiRes.hidden = false;
  aiBtns.textContent = "";
  aiTxt.classList.add("wait");
  aiTxt.textContent = "Thinking…";
  AI(prompt, {
    signal: ctl.signal,
    cache: false,
    modelTier: task === "fix" || task === "title" ? "quick" : "default",
    onText: function (o) {
      if (aiRun === ctl) {
        aiTxt.classList.remove("wait");
        aiTxt.textContent = o.text;
      }
    },
  })
    .then(function (r) {
      if (aiRun !== ctl) return;
      aiRun = null;
      aiPanel.classList.remove("busy");
      aiTxt.classList.remove("wait");
      var out = String(r.text || "").trim();
      aiTxt.textContent = out;
      if (out) aiOffer(task, useSel, out, c);
    })
    .catch(function (e) {
      if (!e || e.code !== "cancelled") aiFail(e);
    });
}
function aiFail(e) {
  aiRun = null;
  aiPanel.classList.remove("busy");
  var code = e && e.code;
  if (code === "not_granted") {
    AI = null;
    aiBtn.hidden = aiSep.hidden = true;
    closeAI();
    toast("Claude help is turned off for this page");
    return;
  }
  aiMsg(
    code === "rate_limited"
      ? e.reason === "usage_limit"
        ? "You’ve reached your Claude usage limit for now."
        : "Too many requests — wait a moment and try again."
      : code === "prompt_too_large"
        ? "That’s too much text — select a smaller part."
        : "Something went wrong. Please try again.",
  );
}

/* what you can do with the answer */
function aiOffer(task, useSel, text, c) {
  aiBtns.textContent = "";
  function btn(label, cls, fn) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.textContent = label;
    b.onclick = fn;
    aiBtns.append(b);
  }
  if (task === "title")
    btn("Use as title", "btn pri", function () {
      aiApply(function () {
        title.value = text.replace(/^["“”']+|["“”']+$/g, "").trim();
      }, "Title updated");
    });
  else if (useSel)
    btn("Replace selection", "btn pri", function () {
      aiReplace(c, text);
    });
  else
    btn(
      task === "summary" ? "Insert at top" : "Insert below",
      "btn pri",
      function () {
        aiApply(function () {
          aiAddParas(text, task === "summary");
        }, "Added to your note");
      },
    );
  btn("Copy", "btn", function () {
    aiCopy(text);
  });
  btn("Close", "btn", closeAI);
}
/* every change goes through here so Undo brings the old version back */
function aiApply(fn, msg) {
  flush();
  fn();
  commit();
  closeAI();
  toast(msg, "Undo", undo);
}
function aiAddParas(text, top) {
  var frag = document.createDocumentFragment();
  text.split(/\r?\n/).forEach(function (line) {
    var d = document.createElement("div");
    if (line) d.textContent = line;
    else d.append(document.createElement("br"));
    frag.append(d);
  });
  wrapStray();
  if (top) ed.insertBefore(frag, ed.firstChild);
  else ed.append(frag);
  ed.classList.remove("empty");
}
function aiReplace(c, text) {
  if (!c.range || !ed.contains(c.range.startContainer)) {
    aiMsg("The selection changed — select the text again and re-run.");
    return;
  }
  if (c.range.cloneContents().querySelector("img,.cap")) {
    aiMsg("The selection includes a photo — select only the text.");
    return;
  }
  aiApply(function () {
    try {
      ed.focus({ preventScroll: true });
    } catch (e) {} /* focus first: some browsers move the cursor when focus arrives */
    var s = getSelection();
    s.removeAllRanges();
    s.addRange(c.range);
    document.execCommand("insertText", false, text);
  }, "Replaced");
}
function aiCopy(t) {
  function fallback() {
    var ta = document.createElement("textarea"),
      ok = false;
    ta.value = t;
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.append(ta);
    ta.select();
    try {
      ok = document.execCommand("copy");
    } catch (e) {}
    ta.remove();
    toast(
      ok ? "Copied" : "Couldn’t copy — select the text and copy it yourself",
    );
  }
  if (navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(t).then(function () {
      toast("Copied");
    }, fallback);
  else fallback();
}

/* the panel */
aiPanel.addEventListener("pointerdown", function (e) {
  if (e.target.closest("button")) e.preventDefault();
}); /* keep your selection */
aiPanel.addEventListener("click", function (e) {
  var b = e.target.closest("button");
  if (!b || b.disabled) return;
  if (b.id === "aiClose") closeAI();
  else if (b.dataset.t) runAI(b.dataset.t);
  else if (b.id === "aiGo") runAI("custom", aiQ.value);
});
aiQ.addEventListener("keydown", function (e) {
  if (e.key === "Enter") {
    e.preventDefault();
    runAI("custom", aiQ.value);
  }
});
document.addEventListener("selectionchange", function () {
  /* picking new text while the panel is open updates what it will act on */
  if (aiPanel.hidden || aiPanel.classList.contains("busy") || !aiRes.hidden)
    return;
  var c = aiContext();
  if (c.sel) {
    aiData = c;
    aiShowContext();
  }
});
