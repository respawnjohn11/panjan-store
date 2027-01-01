// For parents: sign in with a passkey, link a player, set limits. The sign-in lasts while this tab is open, at most 30 minutes without use. No cookies.
{
  const API = document.documentElement.dataset.api || "https://store.panjan.store/parent/", $ = i => document.getElementById(i);
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), un64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const a in p) a in e ? e[a] = p[a] : e.setAttribute(a, p[a]); e.append(...k.filter(x => x !== null && x !== undefined)); return e; };   // text stays text
  let token = ""; try { token = sessionStorage.getItem("parent") || ""; } catch {}
  const keep = t => { token = t; try { t ? sessionStorage.setItem("parent", t) : sessionStorage.removeItem("parent"); } catch {} };
  const say = t => { $("says").textContent = t; };
  const show = w => { for (const i of ["gate", "once", "home"]) $(i).hidden = i !== w; };
  async function ask(what, body = {}) {
    let r; try { r = await fetch(API + what, { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) }, body: JSON.stringify(body) }); } catch { throw new Error("The server did not answer. Please try again."); }
    const j = await r.json().catch(() => ({})); if (r.status === 401 && token) { keep(""); show("gate"); } if (!r.ok || !j.ok) throw new Error(j.error || "That did not work. Please try again."); return j;
  }
  let busy = false; const go = f => async e => { if (e) e.preventDefault(); if (busy) return; busy = true; say("One moment..."); try { const t = await f(e); say(typeof t === "string" ? t : ""); } catch (x) { say(x.name === "NotAllowedError" ? "The passkey was cancelled or took too long." : x.name === "InvalidStateError" ? "This device already has a passkey here. Choose “Sign in”." : x.message); } busy = false; };
  const can = () => { if (!window.PublicKeyCredential || !AuthenticatorAttestationResponse.prototype.getPublicKey) throw new Error("This browser can’t use passkeys here. Please use an up-to-date Chrome, Edge, Safari or Firefox."); };

  async function create() {
    can(); const a = await ask("ask-new"), id = location.hostname;
    const c = await navigator.credentials.create({ publicKey: { challenge: un64(a.challenge), rp: { id, name: "PANJAN for parents" }, user: { id: un64(a.user), name: "PANJAN parent", displayName: "PANJAN parent" }, pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], authenticatorSelection: { residentKey: "required", userVerification: "required" }, attestation: "none", timeout: 120000 } });
    const r = c.response, j = await ask("new", { id: b64(c.rawId), key: b64(r.getPublicKey()), alg: String(r.getPublicKeyAlgorithm()), client: b64(r.clientDataJSON), auth: b64(r.getAuthenticatorData()) }); keep(j.token); return j.recovery;
  }
  const once = c => { $("code").textContent = c; show("once"); $("once").scrollIntoView({ block: "center" }); };
  $("new").onclick = go(async () => { once(await create()); return "Your parent account is ready."; });
  $("more").onclick = go(async () => { await create(); await home(); return "The passkey was added."; });
  $("in").onclick = go(async () => {
    can(); const a = await ask("ask-in"), c = await navigator.credentials.get({ publicKey: { challenge: un64(a.challenge), rpId: location.hostname, userVerification: "required", timeout: 120000 } }), r = c.response;
    keep((await ask("in", { id: b64(c.rawId), client: b64(r.clientDataJSON), auth: b64(r.authenticatorData), signature: b64(r.signature) })).token); await home(); return "You’re signed in.";
  });
  $("recover").onsubmit = go(async () => { const j = await ask("recover", { code: $("rc").value }); $("rc").value = ""; keep(j.token); once(j.recovery); return "You’re signed in. The old code no longer works. Here is your new one. Add a passkey next."; });
  $("kept").onclick = go(async () => { $("code").textContent = ""; await home(); });
  $("out").onclick = go(async () => { try { await ask("out"); } catch {} keep(""); show("gate"); return "You’re signed out."; });
  $("close").onclick = sure("Delete my parent account", go(async () => { await ask("close"); keep(""); show("gate"); return "Your parent account and all links are deleted."; }));
  $("link").onsubmit = go(async () => { await ask("link", { code: $("lc").value, name: $("ln").value, adult: $("la").checked }); $("link").reset(); await home(); return "Linked. The player can see this in the game."; });
  /** A second press within a few seconds does it. */
  function sure(word, f) { let t = 0; return e => { const b = e.currentTarget; if (Date.now() - t < 6000) { t = 0; b.textContent = word; return f(e); } t = Date.now(); b.textContent = "Press again to confirm"; setTimeout(() => { b.textContent = word; }, 6000); }; }

  const money = c => "$" + (c / 100).toFixed(2), day = ms => new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const tick = (p, k, title, text) => { const i = el("input", { type: "checkbox", checked: p.settings[k] }); i.onchange = go(async () => { const on = i.checked; try { await ask("set", { player: p.id, [k]: on }); p.settings[k] = on; return "Saved."; } catch (x) { i.checked = !on; throw x; } }); return el("label", { className: "check" }, i, el("span", {}, el("b", {}, title), text)); };
  const pick = (p, k, title, list) => { const s = el("select", {}, ...list.map(([v, t]) => el("option", { value: v, selected: p.settings[k] === v }, t))); s.onchange = go(async () => { await ask("set", { player: p.id, [k]: Number(s.value) }); return "Saved."; }); return el("label", {}, title, s); };
  const btn = (text, red, f) => { const b = el("button", { type: "button", className: "quiet" + (red ? " red" : "") }, text); b.onclick = f; return b; };
  function card(p) {
    const most = Math.max(60, ...p.days.map(d => d.minutes)), c = el("section", { className: "pbox" }, el("h2", {}, p.name), el("p", {}, "Linked since " + day(p.since) + "."));
    c.append(el("h3", {}, "Purchases"), tick(p, "buy", "Allow purchases", "Off: the payment page doesn’t open."), pick(p, "monthly", "Monthly limit, with tax", [[0, "No limit"], [500, "$5"], [1000, "$10"], [2000, "$20"], [5000, "$50"]]), el("p", {}, "Spent this month: " + money(p.spentThisMonth) + "."));
    if (p.purchases.length) c.append(el("details", {}, el("summary", {}, "All purchases"), el("ul", {}, ...p.purchases.map(o => el("li", {}, day(o.at) + ": " + o.name + ", " + money(o.cents) + (o.status === "refunded" ? " (refunded)" : ""))))));
    c.append(el("h3", {}, "Online"), tick(p, "online", "Allow online matches", "Off: no Quick Play, Ranked or rooms with friends."), tick(p, "friends", "Allow friend requests", "Off: the player can’t send or accept friend requests."), pick(p, "daily", "Online matches per day", [[0, "No limit"], [30, "30 minutes"], [60, "1 hour"], [90, "1 and a half hours"], [120, "2 hours"], [180, "3 hours"]]));
    c.append(el("h3", {}, "Online time, last 7 days played"), p.days.length ? el("div", { className: "bars" }, ...p.days.flatMap(d => [el("span", {}, day(d.day + "T12:00:00")), el("i", { style: "width:" + Math.round(100 * d.minutes / most) + "%" }), el("span", {}, d.minutes + " min")])) : el("p", {}, "No online matches since you linked this player."));
    if (p.changes.length) c.append(el("details", {}, el("summary", {}, "Latest changes"), el("ul", {}, ...p.changes.map(x => el("li", {}, day(x.at) + ": " + x.what)))));
    c.append(el("h3", {}, "Account"), p.deleteDue ? el("p", {}, "The online account will be deleted on " + day(p.deleteDue) + ".") : null || "", el("div", { className: "row" }, p.deleteDue ? btn("Keep the account", false, go(async () => { await ask("keep", { player: p.id }); await home(); return "The account stays."; })) : btn("Delete the online account", true, sure("Delete the online account", go(async () => { await ask("delete", { player: p.id }); await home(); return "It will be deleted in 14 days. Until then you can change your mind."; }))), btn("Unlink", true, sure("Unlink", go(async () => { await ask("unlink", { player: p.id }); await home(); return "Unlinked. All limits are gone."; })))));
    return c;
  }
  async function home() { const m = await ask("me"); $("kids").replaceChildren(...m.players.map(card)); $("keys").textContent = m.passkeys === 1 ? "You have 1 passkey. A second one on another device is a good backup." : "You have " + m.passkeys + " passkeys."; show("home"); }
  if (token) go(home)();
}
