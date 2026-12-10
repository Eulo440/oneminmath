// "Want something added?" form on the parents & teachers page.
// Sends only what the visitor typed (message, optional role, optional reply email) to the feedback endpoint.
// No cookies, no storage, no identifiers. A hidden "website" field catches bots; the server also enforces limits.
(function () {
  "use strict";
  const form = document.getElementById("fbForm");
  if (!form) return;
  const $ = (id) => document.getElementById(id);
  const msg = $("fbMsg"), role = $("fbRole"), email = $("fbEmail"), web = $("fbWeb");
  const err = $("fbErr"), send = $("fbSend"), count = $("fbCount"), thanks = $("fbThanks");
  const MIN_MSG = 5, MIN_FILL = 4000, TIMEOUT = 15000;
  const endpoint = form.getAttribute("data-endpoint");
  let t0 = 0, busy = false;

  const started = () => { if (!t0) t0 = Date.now(); };
  msg.addEventListener("input", () => { started(); count.textContent = msg.value.length + " / 2000"; });
  [role, email].forEach((el) => el.addEventListener("input", started));

  function fail(text, field) {
    err.textContent = text; err.hidden = false;
    [msg, email].forEach((el) => el.removeAttribute("aria-invalid"));
    if (field) { field.setAttribute("aria-invalid", "true"); field.focus(); }
  }
  function clearErr() { err.hidden = true; err.textContent = ""; [msg, email].forEach((el) => el.removeAttribute("aria-invalid")); }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy) return;
    clearErr();
    const message = msg.value.trim(), addr = email.value.trim();
    if (message.length < MIN_MSG) return fail("Please write a few words about what you would like to see.", msg);
    if (message.length > 2000) return fail("That is a little long. Please keep it under 2000 characters.", msg);
    if (addr && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(addr)) return fail("That email address doesn't look right. You can also leave it blank.", email);
    busy = true; send.disabled = true; send.textContent = "Sending…";
    try {
      // Anti-spam: a real person takes a few seconds; wait out the rest rather than reject.
      const wait = MIN_FILL - (Date.now() - (t0 || Date.now()));
      if (wait > 0) await sleep(wait);
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), TIMEOUT);
      let res;
      try {
        res = await fetch(endpoint, {
          method: "POST", credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", signal: ctl.signal,
          headers: { "Content-Type": "text/plain;charset=UTF-8" },
          body: JSON.stringify({ message, role: role.value, email: addr, website: web.value, fill_ms: Date.now() - (t0 || Date.now()) })
        });
      } finally { clearTimeout(timer); }
      let data = null;
      try { data = await res.json(); } catch (x) { /* ignore */ }
      if (res.ok && data && data.ok === true) {
        form.hidden = true; thanks.hidden = false; thanks.focus();
        msg.value = ""; email.value = ""; role.value = ""; count.textContent = "0 / 2000"; t0 = 0;
      } else if (res.status === 429) {
        fail("We're getting a lot of messages right now. Please try again in a little while.");
      } else if (data && data.error === "email") {
        fail("That email address doesn't look right. You can also leave it blank.", email);
      } else {
        fail("Sorry, your message could not be sent. Please try again in a moment. Your text is still here.");
      }
    } catch (x) {
      fail("Sorry, your message could not be sent. Check your connection and try again. Your text is still here.");
    } finally {
      busy = false; send.disabled = false; send.textContent = "Send";
    }
  });

  $("fbAgain").addEventListener("click", () => { thanks.hidden = true; form.hidden = false; clearErr(); msg.focus(); });
})();
