// Public site data. Reads Firebase through its small REST API (no big library to download),
// shows the last saved copy instantly, then refreshes. These two values are public by design.
const PROJECT = "dlcf-admin";
const KEY = "AIzaSyAHdxk7h__Bzz7pBmlY8FjLFKYMF7YwuEA";
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const url = u => (/^https?:\/\//i.test(u) ? esc(u) : "#");
const img = u => (typeof u === "string" && u.startsWith("data:image/") ? u : "");
const slug = t => t.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const newest = (a, b) => (b.ts || 0) - (a.ts || 0);
const safe = u => { try { const x = new URL(String(u || "").trim()); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch (e) { return ""; } };
const $id = id => document.getElementById(id);

// Firestore REST values -> plain JavaScript
const val = v => {
  if (!v) return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(val);
  if ("mapValue" in v) return fields(v.mapValue.fields);
  return null;
};
const fields = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, val(v)]));
const col = async n => {
  const out = []; let tok = "";
  do {
    const r = await fetch(`${BASE}/${n}?pageSize=300&key=${KEY}${tok ? "&pageToken=" + encodeURIComponent(tok) : ""}`);
    if (!r.ok) throw new Error(n + " " + r.status);
    const j = await r.json();
    (j.documents || []).forEach(d => out.push({ id: d.name.split("/").pop(), ...fields(d.fields) }));
    tok = j.nextPageToken || "";
  } while (tok);
  return out;
};
const pageDoc = async id => {
  const r = await fetch(`${BASE}/pages/${id}?key=${KEY}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("pages/" + id + " " + r.status);
  return fields((await r.json()).fields);
};

// Prayer request form: saved to the database, where admins read it
const pf = $id("prayer-form");
if (pf) pf.onsubmit = async e => {
  e.preventDefault();
  const f = new FormData(pf), out = $id("prayer-msg"), b = pf.querySelector("button");
  if (f.get("website")) return;
  b.disabled = true; out.textContent = "Sending...";
  const t = (k, n) => String(f.get(k) || "").trim().slice(0, n);
  try {
    const r = await fetch(`${BASE}/prayers?key=${KEY}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields: {
      name: { stringValue: t("name", 100) }, contact: { stringValue: t("contact", 100) }, request: { stringValue: t("request", 2000) },
      ts: { integerValue: String(Date.now()) }, done: { booleanValue: false } } }) });
    if (!r.ok) throw new Error(String(r.status));
    pf.reset(); out.textContent = "Thank you. Your prayer request has been received.";
  } catch (x) { out.textContent = "Sorry, your request could not be sent. Please try again or message us on WhatsApp."; }
  b.disabled = false;
};

const ICONS = {
  facebook: ["Facebook", "M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"],
  youtube: ["YouTube", "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"],
  instagram: ["Instagram", "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z"]
};

document.addEventListener("click", async e => {
  const b = e.target.closest(".copy"); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.n); b.textContent = "Copied"; setTimeout(() => { b.textContent = "Copy account number"; }, 2000); } catch (x) {}
});

function paint(S) {
  const ev = S.events || [], se = (S.sermons || []).slice(), au = (S.audio || []).slice(), ga = (S.gallery || []).slice(), le = S.leaders || [], P = S.pages || {};
  const show = id => { const el = $id(id); if (el) el.hidden = false; };

  // About us text
  const about = P.about || {};
  for (const k of ["history", "vision", "mission", "beliefs"]) {
    const el = $id("about-" + k), v = String(about[k] || "").trim();
    if (el && v) el.textContent = v;
  }

  // Events and announcements: dated today or later, soonest first
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = ev.filter(e => (e.date || "") >= today).sort((a, b) => a.date.localeCompare(b.date));
  const evBox = $id("events-list");
  if (evBox && ev.length) {
    evBox.innerHTML = upcoming.length
      ? upcoming.map(e => `<div class="box"><h3>${esc(e.title)}</h3><p><strong>${esc(new Date(e.date + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }))}</strong></p><p>${esc(e.details)}</p></div>`).join("")
      : '<div class="box"><p>No upcoming programmes right now. Please check back soon.</p></div>';
  }

  // Sermons, audio, gallery
  let h = "";
  if (se.length) h += '<h3 style="margin-top:36px">Recorded sermons</h3><div class="grid">' + se.sort(newest).map(s => `<div class="box"><h3>${esc(s.title)}</h3><p>${esc(s.speaker)}</p><p><a href="${url(s.url)}" target="_blank" rel="noopener">Watch sermon</a></p></div>`).join("") + "</div>";
  if (au.length) h += '<h3 style="margin-top:36px">Audio messages</h3><div class="grid">' + au.sort(newest).map(a => `<div class="box"><h3>${esc(a.title)}</h3>${/\.(mp3|m4a|wav|ogg)(\?|$)/i.test(a.url || "") ? `<audio controls preload="none" src="${url(a.url)}" style="width:100%"></audio>` : `<p><a href="${url(a.url)}" target="_blank" rel="noopener">Listen</a></p>`}</div>`).join("") + "</div>";
  if (ga.length) h += '<h3 style="margin-top:36px">Photo gallery</h3><div class="gal">' + ga.sort(newest).filter(g => img(g.img)).map(g => `<figure><img src="${img(g.img)}" alt="${esc(g.caption)}" loading="lazy"><figcaption>${esc(g.caption)}</figcaption></figure>`).join("") + "</div>";
  const dyn = $id("media-dyn");
  if (dyn && (h || !S.cached)) dyn.innerHTML = h;

  // Leaders: the admin-managed list, or the built-in cards until it is set up
  const box = $id("leaders-list");
  if (P["leaders-meta"] != null && box && le.length) {
    const list = le.slice().sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
    box.innerHTML = list.map(d => `<div class="box person"><span class="avatar">${img(d.photo) ? `<img src="${img(d.photo)}" alt="${esc(d.name)}">` : ""}</span><div><h3>${esc(d.office)}</h3>${d.name ? `<p>${esc(d.name)}</p>` : ""}</div></div>`).join("");
  } else if (P["leaders-meta"] == null) {
    const lm = Object.fromEntries(le.map(l => [l.id, l]));
    document.querySelectorAll(".person").forEach(el => {
      const d = lm[slug(el.querySelector("h3").textContent)];
      if (!d) return;
      if (d.name) { const p = el.querySelector("p"); p.textContent = d.name; p.classList.remove("tbd"); }
      const av = el.querySelector(".avatar");
      if (img(d.photo)) av.innerHTML = `<img src="${img(d.photo)}" alt="${esc(d.name)}">`;
      else if (d.photo === "") av.innerHTML = "";
    });
  }

  // Service times
  const sv = P.services || {}, rows = (sv.rows || []).filter(r => r.meeting || r.day || r.time || r.venue), tb = $id("svc-body");
  if (tb && rows.length) tb.innerHTML = rows.map(r => `<tr><td>${esc(r.meeting)}</td><td>${esc(r.day)}</td><td>${esc(r.time)}</td><td>${esc(r.venue)}</td></tr>`).join("");

  // Live streaming
  const lv = P.live || {}, yt = safe(lv.youtube), fb = safe(lv.facebook), lbox = $id("live-box");
  if (lbox && (yt || fb)) {
    const yid = (yt.match(/(?:v=|youtu\.be\/|\/live\/|\/embed\/)([\w-]{11})/) || [])[1], ych = (yt.match(/\/channel\/(UC[\w-]{22})/) || [])[1];
    let x = lv.note ? `<p class="pre">${esc(lv.note)}</p>` : "";
    if (yid) x += `<iframe src="https://www.youtube-nocookie.com/embed/${yid}" title="YouTube live" allowfullscreen></iframe>`;
    else if (ych) x += `<iframe src="https://www.youtube-nocookie.com/embed/live_stream?channel=${ych}" title="YouTube live" allowfullscreen></iframe>`;
    if (fb && /\/videos\/|fb\.watch|facebook\.com\/watch|\/reel\//.test(fb)) x += `<iframe src="https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(fb)}&show_text=false" title="Facebook live" allow="autoplay; encrypted-media" allowfullscreen></iframe>`;
    x += `<p class="btns">${yt ? `<a class="btn" href="${esc(yt)}" target="_blank" rel="noopener">Watch on YouTube</a> ` : ""}${fb ? `<a class="btn" href="${esc(fb)}" target="_blank" rel="noopener">Watch on Facebook</a>` : ""}</p>`;
    lbox.className = "live"; lbox.innerHTML = x;
  } else if (lbox && lv.note) lbox.innerHTML = `<p>${esc(lv.note)}</p>`;

  // Giving
  const gv = P.giving || {}, acc = (gv.rows || []).filter(r => r.accountNumber || r.accountName || r.bank), pay = safe(gv.link), gl = $id("giving-list");
  if (gl && (acc.length || pay)) {
    gl.innerHTML = acc.map(r => `<div class="box"><h3>${esc(r.purpose || "Bank transfer")}</h3><p>Account name: <b>${esc(r.accountName)}</b><br>Account number: <b>${esc(r.accountNumber)}</b><br>Bank: <b>${esc(r.bank)}</b></p>${r.accountNumber ? `<button class="btn copy" data-n="${esc(r.accountNumber)}">Copy account number</button>` : ""}</div>`).join("")
      + (pay ? `<div class="box"><h3>Online payment</h3><a class="btn" href="${esc(pay)}" target="_blank" rel="noopener">Give online</a></div>` : "");
  }
  if ($id("giving-note") && gv.note) $id("giving-note").textContent = gv.note;

  // Contact and social
  const ct = P.contact || {};
  if (ct.address && $id("c-address")) $id("c-address").textContent = ct.address;
  if (ct.phone && $id("c-phone")) { $id("c-phone").textContent = ct.phone; $id("c-phone").href = "tel:" + ct.phone.replace(/[^\d+]/g, ""); show("c-phone-box"); }
  const wa = String(ct.whatsapp || "").replace(/\D/g, "");
  if (wa && $id("c-wa")) { $id("c-wa").href = "https://wa.me/" + wa; show("c-wa-box"); }
  if (ct.email && $id("c-mail")) { $id("c-mail").textContent = ct.email; $id("c-mail").href = "mailto:" + ct.email; show("c-mail-box"); }
  const soc = Object.entries(ICONS).filter(([k]) => safe(ct[k])).map(([k, [l, p]]) => `<a href="${esc(safe(ct[k]))}" target="_blank" rel="noopener" aria-label="${l}" title="${l}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg></a>`).join("");
  if (soc && $id("c-soc")) { $id("c-soc").innerHTML = soc; show("c-soc-box"); }
}

// 1) show the last saved copy at once  2) fetch fresh data and update
const CACHE = "dlcf-site-v1";
try { const c = JSON.parse(localStorage.getItem(CACHE) || "null"); if (c) paint({ ...c, cached: true }); } catch (e) { console.warn("Saved copy not used:", e); }
(async () => {
  let failed = false;
  const tryit = async (fn, dflt) => { try { return await fn(); } catch (e) { failed = true; console.warn("Site data:", e); return dflt; } };
  const [events, sermons, audio, gallery, leaders] = await Promise.all(["events", "sermons", "audio", "gallery", "leaders"].map(n => tryit(() => col(n), [])));
  const pages = {};
  await Promise.all(["about", "services", "live", "giving", "contact", "leaders-meta"].map(async id => { pages[id] = await tryit(() => pageDoc(id), null); }));
  const S = { events, sermons, audio, gallery, leaders, pages };
  try { paint(S); } catch (e) { console.warn("Site paint:", e); }
  if (!failed) { try { localStorage.setItem(CACHE, JSON.stringify({ ...S, gallery: [] })); } catch (e) {} }
})();
tContent = ct.phone; $id("c-phone").href = "tel:" + ct.phone.replace(/[^\d+]/g, ""); show("c-phone-box"); }
  const wa = String(ct.whatsapp || "").replace(/\D/g, "");
  if (wa && $id("c-wa")) { $id("c-wa").href = "https://wa.me/" + wa; show("c-wa-box"); }
  if (ct.email && $id("c-mail")) { $id("c-mail").textContent = ct.email; $id("c-mail").href = "mailto:" + ct.email; show("c-mail-box"); }
  const soc = Object.entries(ICONS).filter(([k]) => safe(ct[k])).map(([k, [l, p]]) => `<a href="${esc(safe(ct[k]))}" target="_blank" rel="noopener" aria-label="${l}" title="${l}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg></a>`).join("");
  if (soc && $id("c-soc")) { $id("c-soc").innerHTML = soc; show("c-soc-box"); }
}

siteDetails().catch(e => console.warn("Site details not loaded:", e));

tContent = ct.phone; $id("c-phone").href = "tel:" + ct.phone.replace(/[^\d+]/g, ""); show("c-phone-box"); }
  const wa = String(ct.whatsapp || "").replace(/\D/g, "");
  if (wa && $id("c-wa")) { $id("c-wa").href = "https://wa.me/" + wa; show("c-wa-box"); }
  if (ct.email && $id("c-mail")) { $id("c-mail").textContent = ct.email; $id("c-mail").href = "mailto:" + ct.email; show("c-mail-box"); }
  const soc = Object.entries(ICONS).filter(([k]) => safe(ct[k])).map(([k, [l, p]]) => `<a href="${esc(safe(ct[k]))}" target="_blank" rel="noopener" aria-label="${l}" title="${l}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg></a>`).join("");
  if (soc && $id("c-soc")) { $id("c-soc").innerHTML = soc; show("c-soc-box"); }
}

siteDetails().catch(e => console.warn("Site details not loaded:", e));

