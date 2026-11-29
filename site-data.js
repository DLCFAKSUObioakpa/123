import { db } from "./firebase-config.js";
import { collection, getDocs, getDoc, doc, addDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const url = u => (/^https?:\/\//i.test(u) ? esc(u) : "#");
const img = u => (typeof u === "string" && u.startsWith("data:image/") ? u : "");
const slug = t => t.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const load = async n => (await getDocs(collection(db, n))).docs.map(d => ({ id: d.id, ...d.data() }));
const newest = (a, b) => (b.ts || 0) - (a.ts || 0);

// Prayer request form: saves to the database, where admins read it
const pf = document.getElementById("prayer-form");
if (pf) pf.onsubmit = async e => {
  e.preventDefault();
  const f = new FormData(pf), out = document.getElementById("prayer-msg"), b = pf.querySelector("button");
  if (f.get("website")) return;
  b.disabled = true; out.textContent = "Sending...";
  const t = (k, n) => String(f.get(k) || "").trim().slice(0, n);
  try {
    await addDoc(collection(db, "prayers"), { name: t("name", 100), contact: t("contact", 100), request: t("request", 2000), ts: Date.now(), done: false });
    pf.reset(); out.textContent = "Thank you. Your prayer request has been received.";
  } catch (x) { out.textContent = "Sorry, your request could not be sent. Please try again or message us on WhatsApp."; }
  b.disabled = false;
};

async function run() {
  const [ev, se, au, ga, le] = await Promise.all(["events", "sermons", "audio", "gallery", "leaders"].map(load));

  // About us text edited by admins
  try {
    const a = await getDoc(doc(db, "pages", "about"));
    if (a.exists()) for (const k of ["history", "vision", "mission", "beliefs"]) {
      const el = document.getElementById("about-" + k), v = String(a.data()[k] || "").trim();
      if (el && v) el.textContent = v;
    }
  } catch (e) { console.warn("About text not loaded:", e); }

  // Events and announcements: show those dated today or later, soonest first
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = ev.filter(e => (e.date || "") >= today).sort((a, b) => a.date.localeCompare(b.date));
  const evBox = document.getElementById("events-list");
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
  const dyn = document.getElementById("media-dyn");
  if (dyn) dyn.innerHTML = h;

  // Leaders: the admin-managed list (name, photo, order), or the built-in cards until it is set up
  let seeded = false;
  try { seeded = (await getDoc(doc(db, "pages", "leaders-meta"))).exists(); } catch (e) {}
  const box = document.getElementById("leaders-list");
  if (seeded && box) {
    const list = le.slice().sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
    box.innerHTML = list.map(d => `<div class="box person"><span class="avatar">${img(d.photo) ? `<img src="${img(d.photo)}" alt="${esc(d.name)}">` : ""}</span><div><h3>${esc(d.office)}</h3>${d.name ? `<p>${esc(d.name)}</p>` : ""}</div></div>`).join("");
  } else {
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
}

run().catch(e => console.warn("Site data not loaded:", e));
