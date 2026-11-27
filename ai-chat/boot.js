/* AI assistant launcher. Tiny on purpose: the chat itself (ai-chat/chat.js) is loaded only on the first click. */
(function () {
  /* ===== CONFIG: paste the Cloudflare Worker URL here, e.g. "https://kos-assistant.<name>.workers.dev" ===== */
  var ENDPOINT = "";
  /* ======================================================================================================= */

  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  /* local preview: empty ENDPOINT falls back to a local server on :8787 (mock-server.py or `wrangler dev`) */
  if (!ENDPOINT && local) ENDPOINT = "http://localhost:8787";
  if (!ENDPOINT) return; /* not configured yet: no button on the live site */

  var base = (document.currentScript && document.currentScript.src || "").replace(/boot\.js(\?.*)?$/, "");
  window.KV_AI = { endpoint: ENDPOINT, base: base };

  var css =
    ".kv-ai-launch{position:fixed;right:24px;bottom:calc(24px + env(safe-area-inset-bottom,0px));z-index:40;height:48px;padding:0 20px 0 16px;gap:8px;font-size:15px}" +
    ".kv-ai-launch svg{width:20px;height:20px;flex:none}" +
    ".kv-ai-launch[hidden]{display:none}" +
    ".kv-ai-launch.is-loading{cursor:progress}" +
    "@media(max-width:640px){.kv-ai-launch{right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));height:48px;padding:0 18px 0 14px;font-size:15px}}" +
    "@media(max-width:640px){.kv-ai-launch.hero-hidden{opacity:0;pointer-events:none;transform:translateY(8px)}}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn ghost kv-ai-launch";
  btn.setAttribute("aria-haspopup", "dialog");
  btn.innerHTML =
    '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10.6 3.4c.2-.6 1-.6 1.2 0l1.3 3.7c.5 1.5 1.7 2.7 3.2 3.2l3.7 1.3c.6.2.6 1 0 1.2l-3.7 1.3c-1.5.5-2.7 1.7-3.2 3.2l-1.3 3.7c-.2.6-1 .6-1.2 0l-1.3-3.7c-.5-1.5-1.7-2.7-3.2-3.2L2.4 12.8c-.6-.2-.6-1 0-1.2l3.7-1.3c1.5-.5 2.7-1.7 3.2-3.2l1.3-3.7Z"/><path d="M18.7 1.6c.1-.3.5-.3.6 0l.5 1.4c.2.6.6 1 1.2 1.2l1.4.5c.3.1.3.5 0 .6l-1.4.5c-.6.2-1 .6-1.2 1.2l-.5 1.4c-.1.3-.5.3-.6 0l-.5-1.4c-.2-.6-.6-1-1.2-1.2L15.6 5.3c-.3-.1-.3-.5 0-.6l1.4-.5c.6-.2 1-.6 1.2-1.2l.5-1.4Z"/></svg>' +
    "<span>Ask my AI assistant</span>";

  var loading = null;
  function load() {
    if (window.KV_AI.open) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = base + "chat.js?v=1";
      s.onload = res;
      s.onerror = function () { loading = null; rej(); };
      document.head.appendChild(s);
    });
    return loading;
  }
  function open() {
    btn.classList.add("is-loading");
    load().then(function () {
      btn.classList.remove("is-loading");
      window.KV_AI.open();
    }, function () {
      btn.classList.remove("is-loading");
    });
  }
  btn.addEventListener("click", open);
  /* start fetching on intent, so the panel appears instantly on click */
  btn.addEventListener("pointerenter", function () { load().catch(function () {}); }, { once: true });
  window.KV_AI.launcher = btn;

  function mount() {
    document.body.appendChild(btn);

    /* phones: the first screen already has the contact buttons, so the launcher waits until the visitor scrolls */
    var mq = matchMedia("(max-width:640px)");
    var onScroll = function () {
      btn.classList.toggle("hero-hidden", mq.matches && scrollY < 120 && !window.KV_AI.wasOpen);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    mq.addEventListener && mq.addEventListener("change", onScroll);

    /* reopen after navigating from a chat link (desktop keeps the panel open across pages) */
    try {
      var saved = JSON.parse(sessionStorage.getItem("kv-ai") || "null");
      if (saved && saved.open && !mq.matches) open();
    } catch (e) {}
  }
  if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
})();
