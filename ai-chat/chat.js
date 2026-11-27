/* AI assistant chat panel. Loaded on demand by ai-chat/boot.js. Talks to the Cloudflare Worker (plain-text stream). */
(function () {
  var CFG = window.KV_AI;
  if (!CFG || CFG.open) return;

  var MAX_MESSAGES = 12, MAX_CHARS = 600, STORE = "kv-ai";
  var SITE = "https://kveselyi.github.io/portfolio/";
  var CHIPS = ["Show B2B SaaS cases", "Mobile experience?", "How does he use AI?"];
  var WELCOME = "Hi! I can answer questions about Konstantin’s experience, case studies and the way he works.";

  var I = {
    spark: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10.6 3.4c.2-.6 1-.6 1.2 0l1.3 3.7c.5 1.5 1.7 2.7 3.2 3.2l3.7 1.3c.6.2.6 1 0 1.2l-3.7 1.3c-1.5.5-2.7 1.7-3.2 3.2l-1.3 3.7c-.2.6-1 .6-1.2 0l-1.3-3.7c-.5-1.5-1.7-2.7-3.2-3.2L2.4 12.8c-.6-.2-.6-1 0-1.2l3.7-1.3c1.5-.5 2.7-1.7 3.2-3.2l1.3-3.7Z"/><path d="M18.7 1.6c.1-.3.5-.3.6 0l.5 1.4c.2.6.6 1 1.2 1.2l1.4.5c.3.1.3.5 0 .6l-1.4.5c-.6.2-1 .6-1.2 1.2l-.5 1.4c-.1.3-.5.3-.6 0l-.5-1.4c-.2-.6-.6-1-1.2-1.2L15.6 5.3c-.3-.1-.3-.5 0-.6l1.4-.5c.6-.2 1-.6 1.2-1.2l.5-1.4Z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg>',
    stop: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>'
  };

  var css = [
    /* panel */
    ".kv-ai{position:fixed;right:24px;bottom:calc(24px + env(safe-area-inset-bottom,0px));z-index:45;width:400px;height:min(640px,calc(100dvh - 48px));display:flex;flex-direction:column;background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:24px;box-shadow:0 1px 2px rgba(16,16,18,.06),0 24px 64px rgba(16,16,18,.16);overflow:hidden;font-family:\"Geist\",system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;transform-origin:100% 100%;transition:opacity 200ms cubic-bezier(.23,1,.32,1),transform 200ms cubic-bezier(.23,1,.32,1)}",
    ".kv-ai[hidden]{display:flex;visibility:hidden;opacity:0;transform:translateY(8px) scale(.98);pointer-events:none;transition:opacity 150ms ease,transform 150ms ease,visibility 0s 150ms}",
    "[data-theme=\"dark\"] .kv-ai{box-shadow:0 1px 2px rgba(0,0,0,.4),0 24px 64px rgba(0,0,0,.55)}",
    /* header */
    ".kv-ai-head{display:flex;align-items:center;gap:12px;padding:16px 16px 16px 24px;border-bottom:1px solid var(--line);flex:none}",
    ".kv-ai-av{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--ink);color:var(--bg);flex:none}",
    ".kv-ai-av svg{width:20px;height:20px}",
    ".kv-ai-ttl{flex:1;min-width:0}",
    ".kv-ai-ttl b{display:block;font-weight:500;font-size:16px;line-height:1.25;letter-spacing:-.01em}",
    ".kv-ai-ttl span{display:block;font-family:\"Geist Mono\",monospace;font-size:12px;line-height:1.4;color:var(--mute);margin-top:2px}",
    ".kv-ai-head .btn.icon{width:40px;min-width:40px;height:40px}",
    ".kv-ai-head .btn.icon svg{width:18px;height:18px}",
    ".kv-ai-head .btn.icon[hidden]{display:none}",
    /* messages */
    ".kv-ai-log{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:24px;display:flex;flex-direction:column;gap:16px;scrollbar-width:thin}",
    ".kv-ai-msg{max-width:88%;font-size:15px;line-height:1.5;word-wrap:break-word;overflow-wrap:anywhere}",
    ".kv-ai-msg p{margin:0}.kv-ai-msg p+p,.kv-ai-msg p+ul,.kv-ai-msg ul+p,.kv-ai-msg p+ol,.kv-ai-msg ol+p{margin-top:8px}",
    ".kv-ai-msg ul,.kv-ai-msg ol{margin:0;padding-left:20px}.kv-ai-msg li+li{margin-top:4px}",
    ".kv-ai-msg a{color:inherit;text-decoration:underline;text-decoration-color:color-mix(in srgb,currentColor 40%,transparent);text-underline-offset:3px}",
    ".kv-ai-msg a:hover{text-decoration-color:currentColor}",
    ".kv-ai-msg strong{font-weight:600}",
    ".kv-ai-bot{align-self:flex-start;background:var(--pill);border:1px solid var(--line);padding:12px 16px;border-radius:20px 20px 20px 6px}",
    ".kv-ai-user{align-self:flex-end;background:var(--ink);color:var(--bg);padding:12px 16px;border-radius:20px 20px 6px 20px;white-space:pre-wrap}",
    ".kv-ai-err{color:var(--mute)}",
    ".kv-ai-dots{display:inline-flex;gap:4px;padding:4px 0}",
    ".kv-ai-dots i{width:6px;height:6px;border-radius:50%;background:var(--mute);animation:kvai-b 1s infinite ease-in-out}",
    ".kv-ai-dots i:nth-child(2){animation-delay:.15s}.kv-ai-dots i:nth-child(3){animation-delay:.3s}",
    "@keyframes kvai-b{0%,80%,100%{opacity:.3;transform:none}40%{opacity:1;transform:translateY(-3px)}}",
    /* chips */
    ".kv-ai-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:-4px}",
    ".kv-ai-chips[hidden]{display:none}",
    ".kv-ai-chips .btn{height:36px;padding:0 16px;font-size:14px;font-weight:400}",
    /* composer */
    ".kv-ai-form{flex:none;padding:16px;border-top:1px solid var(--line)}",
    ".kv-ai-box{display:flex;align-items:flex-end;gap:8px;background:var(--pill);border:1px solid var(--line);border-radius:24px;padding:4px 4px 4px 16px;transition:border-color .2s}",
    ".kv-ai-box:focus-within{border-color:color-mix(in srgb,var(--ink) 35%,var(--line))}",
    ".kv-ai-in{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:inherit;font-size:15px;line-height:24px;padding:8px 0;resize:none;max-height:120px;height:40px}",
    ".kv-ai-in::placeholder{color:var(--mute)}",
    ".kv-ai-send.btn{width:40px;min-width:40px;height:40px;padding:0;justify-content:center;border-radius:50%;flex:none}",
    ".kv-ai-send svg{width:18px;height:18px}",
    ".kv-ai-send:disabled{opacity:.35;cursor:default}",
    ".kv-ai-note{display:flex;justify-content:space-between;gap:8px;margin:8px 8px 0;font-family:\"Geist Mono\",monospace;font-size:11px;line-height:1.4;color:var(--mute)}",
    ".kv-ai-note a{color:inherit}",
    ".kv-ai-count{flex:none}.kv-ai-count.over{color:#d33}",
    ".kv-ai-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}",
    "html.kv-ai-lock{overflow:hidden}",
    /* tablet: same panel, less margin */
    "@media(max-width:860px){.kv-ai{right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));height:min(640px,calc(100dvh - 32px))}}",
    /* phones: full-screen sheet */
    "@media(max-width:640px){.kv-ai{inset:0;width:auto;height:100%;height:100dvh;border:0;border-radius:0;box-shadow:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);transform-origin:50% 100%}" +
      ".kv-ai[hidden]{transform:translateY(24px)}" +
      ".kv-ai-head{padding:12px 8px 12px 16px}.kv-ai-log{padding:16px}.kv-ai-form{padding:12px 16px}" +
      ".kv-ai-in{font-size:16px}.kv-ai-msg{max-width:92%}}",
    "@media(prefers-reduced-motion:reduce){.kv-ai,.kv-ai[hidden]{transition:none;transform:none}.kv-ai-dots i{animation:none;opacity:.6}}"
  ].join("");
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  /* ---------- state ---------- */
  var state = { messages: [], open: false };
  try {
    var saved = JSON.parse(sessionStorage.getItem(STORE) || "null");
    if (saved && Array.isArray(saved.messages)) state.messages = saved.messages.slice(-40);
  } catch (e) {}
  function save() {
    try { sessionStorage.setItem(STORE, JSON.stringify({ messages: state.messages.slice(-40), open: state.open })); } catch (e) {}
  }

  /* ---------- DOM ---------- */
  var phone = matchMedia("(max-width:640px)");
  var root = document.createElement("div");
  root.className = "kv-ai";
  root.hidden = true;
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", "AI assistant");
  root.innerHTML =
    '<div class="kv-ai-head">' +
      '<div class="kv-ai-av">' + I.spark + '</div>' +
      '<div class="kv-ai-ttl"><b>AI assistant</b><span>About Konstantin’s work</span></div>' +
      '<button type="button" class="btn ghost icon kv-ai-reset" aria-label="Start a new chat" title="New chat" hidden>' + I.reset + '</button>' +
      '<button type="button" class="btn ghost icon kv-ai-close" aria-label="Close chat">' + I.close + '</button>' +
    '</div>' +
    '<div class="kv-ai-log" data-lenis-prevent aria-live="polite"></div>' +
    '<form class="kv-ai-form">' +
      '<div class="kv-ai-box">' +
        '<label class="kv-ai-sr" for="kv-ai-in">Your question</label>' +
        '<textarea id="kv-ai-in" class="kv-ai-in" rows="1" maxlength="' + MAX_CHARS + '" placeholder="Ask about Konstantin’s work…" autocomplete="off"></textarea>' +
        '<button type="submit" class="btn kv-ai-send" aria-label="Send" disabled>' + I.send + '</button>' +
      '</div>' +
      '<div class="kv-ai-note"><span>AI can make mistakes. Verify key details.</span><span class="kv-ai-count" hidden></span></div>' +
    '</form>';
  document.body.appendChild(root);

  var log = root.querySelector(".kv-ai-log");
  var form = root.querySelector(".kv-ai-form");
  var input = root.querySelector(".kv-ai-in");
  var sendBtn = root.querySelector(".kv-ai-send");
  var resetBtn = root.querySelector(".kv-ai-reset");
  var count = root.querySelector(".kv-ai-count");
  var launcher = CFG.launcher;
  var busy = null; /* AbortController while streaming */

  /* ---------- tiny, safe Markdown (escape first, then links / bold / lists) ---------- */
  function esc(s) { return s.replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function link(href, text) {
    var h = href.replace(/&amp;/g, "&");
    if (h.indexOf(SITE) === 0) h = h.slice(SITE.length) || "index.html"; /* same site: relative, keeps theme + works locally */
    var internal = !/^(https?:|mailto:)/.test(h);
    if (!internal && !/^(https?:\/\/|mailto:)/.test(h)) return text;
    return '<a href="' + esc(h) + '"' + (internal || /^mailto:/.test(h) ? ' data-kv-int' : ' target="_blank" rel="noopener"') + ">" + text + "</a>";
  }
  function inline(s) {
    var out = esc(s);
    out = out.replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)/g, function (_, t, u) { return link(u, t); });
    out = out.replace(/(^|[\s(])((?:https?:\/\/)[^\s<)]+[^\s<).,;:!?])/g, function (_, p, u) { return p + link(u, u.replace(/^https?:\/\//, "")); });
    out = out.replace(/(^|[\s(])([\w.+-]+@[\w-]+\.[\w.]+[\w])/g, function (_, p, m) { return p + link("mailto:" + m, m); });
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, "$1<em>$2</em>");
    return out;
  }
  function md(text) {
    var lines = text.replace(/\r/g, "").split("\n"), html = "", list = null, para = [];
    function flushP() { if (para.length) { html += "<p>" + para.map(inline).join("<br>") + "</p>"; para = []; } }
    function flushL() { if (list) { html += "</" + list + ">"; list = null; } }
    lines.forEach(function (l) {
      var m;
      if ((m = l.match(/^\s*[-*•]\s+(.*)$/))) { flushP(); if (list !== "ul") { flushL(); html += "<ul>"; list = "ul"; } html += "<li>" + inline(m[1]) + "</li>"; }
      else if ((m = l.match(/^\s*\d+[.)]\s+(.*)$/))) { flushP(); if (list !== "ol") { flushL(); html += "<ol>"; list = "ol"; } html += "<li>" + inline(m[1]) + "</li>"; }
      else if (!l.trim()) { flushP(); flushL(); }
      else { flushL(); para.push(l.replace(/^#{1,6}\s+/, "")); }
    });
    flushP(); flushL();
    return html;
  }

  /* ---------- rendering ---------- */
  function bubble(role, text, extra) {
    var d = document.createElement("div");
    d.className = "kv-ai-msg " + (role === "user" ? "kv-ai-user" : "kv-ai-bot") + (extra ? " " + extra : "");
    if (role === "user") d.textContent = text; else d.innerHTML = md(text);
    log.appendChild(d);
    return d;
  }
  function render() {
    log.innerHTML = "";
    bubble("assistant", WELCOME);
    var chips = document.createElement("div");
    chips.className = "kv-ai-chips";
    chips.hidden = state.messages.length > 0;
    CHIPS.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "btn ghost"; b.textContent = c;
      b.addEventListener("click", function () { ask(c); });
      chips.appendChild(b);
    });
    log.appendChild(chips);
    state.messages.forEach(function (m) { bubble(m.role, m.content); });
    resetBtn.hidden = state.messages.length === 0;
    scroll();
  }
  function scroll() { log.scrollTop = log.scrollHeight; }
  function setBusy(on) {
    sendBtn.innerHTML = on ? I.stop : I.send;
    sendBtn.setAttribute("aria-label", on ? "Stop" : "Send");
    sendBtn.type = on ? "button" : "submit";
    syncInput();
  }
  function syncInput() {
    var n = input.value.length;
    sendBtn.disabled = !busy && !input.value.trim();
    count.hidden = n < MAX_CHARS - 100;
    count.textContent = n + "/" + MAX_CHARS;
    count.classList.toggle("over", n >= MAX_CHARS);
    input.style.height = "";
    if (input.value && input.offsetParent) input.style.height = Math.min(input.scrollHeight, 120) + "px";
  }

  /* ---------- talking to the Worker ---------- */
  function ask(text) {
    text = (text || "").trim().slice(0, MAX_CHARS);
    if (!text || busy) return;
    var chips = log.querySelector(".kv-ai-chips");
    if (chips) chips.hidden = true;
    state.messages.push({ role: "user", content: text });
    save();
    bubble("user", text);
    resetBtn.hidden = false;
    input.value = "";

    var out = bubble("assistant", "");
    out.innerHTML = '<span class="kv-ai-dots" aria-label="Thinking"><i></i><i></i><i></i></span>';
    scroll();

    busy = new AbortController();
    setBusy(true);
    var answer = "";
    var history = state.messages.slice(-MAX_MESSAGES);

    fetch(CFG.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history }),
      signal: busy.signal
    }).then(function (res) {
      if (!res.ok || !res.body) {
        return res.text().then(function (t) {
          throw new Error(t && t.length < 200 ? t : "The assistant is unavailable right now.");
        });
      }
      var reader = res.body.getReader(), dec = new TextDecoder();
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) return;
          answer += dec.decode(r.value, { stream: true });
          var near = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
          out.innerHTML = md(answer);
          if (near) scroll();
          return pump();
        });
      }
      return pump();
    }).then(function () {
      if (!answer.trim()) throw new Error("No answer this time. Please try again.");
      state.messages.push({ role: "assistant", content: answer });
      save();
    }).catch(function (e) {
      if (e && e.name === "AbortError") {
        if (answer.trim()) { state.messages.push({ role: "assistant", content: answer }); save(); }
        else out.remove();
        return;
      }
      var msg = e && e.message && !/fetch|network|load failed/i.test(e.message)
        ? e.message
        : "Can’t reach the assistant right now. Please try again, or email veselyi.design@gmail.com.";
      if (answer.trim()) { out.innerHTML = md(answer); bubble("assistant", msg, "kv-ai-err"); }
      else { out.classList.add("kv-ai-err"); out.innerHTML = md(msg); }
      /* failed turn is not kept in history, so the next request stays valid */
      if (!answer.trim()) { state.messages.pop(); save(); }
      else { state.messages.push({ role: "assistant", content: answer }); save(); }
    }).then(function () {
      busy = null;
      setBusy(false);
      scroll();
      if (!phone.matches) input.focus();
    });
  }

  /* ---------- open / close ---------- */
  var lastFocus = null;
  function open() {
    if (state.open) return;
    state.open = true;
    CFG.wasOpen = true;
    lastFocus = document.activeElement;
    root.hidden = false;
    if (launcher) launcher.hidden = true;
    if (phone.matches) {
      document.documentElement.classList.add("kv-ai-lock");
      if (window.kvLenis) window.kvLenis.stop();
    }
    save();
    requestAnimationFrame(function () { scroll(); if (!phone.matches) input.focus(); });
  }
  function close() {
    if (!state.open) return;
    state.open = false;
    root.hidden = true;
    if (launcher) launcher.hidden = false;
    document.documentElement.classList.remove("kv-ai-lock");
    if (window.kvLenis) window.kvLenis.start();
    save();
    (launcher || lastFocus || document.body).focus && (launcher || lastFocus).focus();
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); ask(input.value); });
  sendBtn.addEventListener("click", function (e) { if (busy) { e.preventDefault(); busy.abort(); } });
  input.addEventListener("input", syncInput);
  input.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); ask(input.value); }
  });
  root.querySelector(".kv-ai-close").addEventListener("click", close);
  resetBtn.addEventListener("click", function () {
    if (busy) busy.abort();
    state.messages = [];
    save();
    render();
    input.focus();
  });
  root.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); close(); } });
  /* a case link inside the chat: on phones close the sheet so the page is visible after navigation */
  log.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-kv-int]");
    if (a && phone.matches) { state.open = false; save(); }
  });
  phone.addEventListener && phone.addEventListener("change", function () {
    if (!state.open) return;
    document.documentElement.classList.toggle("kv-ai-lock", phone.matches);
    if (window.kvLenis) phone.matches ? window.kvLenis.stop() : window.kvLenis.start();
  });

  render();
  syncInput();
  CFG.open = open;
  CFG.close = close;
})();
