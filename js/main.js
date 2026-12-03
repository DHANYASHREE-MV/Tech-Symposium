/* TECH@IIMB 2027 — behaviour for the one-page design.
 * Content comes from js/content.js (edited through admin.html). Classes are the template's Tailwind utilities
 * from css/template.css, so only use class names that already appear in that file. */
(function () {
  "use strict";
  const DEF = window.TECH_DEFAULT_CONTENT;
  let pub = null; try { pub = JSON.parse(localStorage.getItem("techiimb.content.published")); } catch (e) {}
  const C = pub && pub.version === DEF.version ? pub : DEF, S = C.settings;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch (e) { return ""; } };
  const safeImg = (u) => (typeof u === "string" && (/^data:image\/(png|jpe?g|webp);base64,/.test(u) || /^assets\/[\w./-]+$/.test(u)) ? u : "");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pad = (n) => String(n).padStart(2, "0");
  const BTN = "inline-flex min-h-12 items-center justify-center px-7 py-3 text-sm font-semibold tracking-wide transition-colors duration-300 cursor-pointer";
  const BTN_RED = BTN + " bg-burgundy text-ivory hover:bg-burgundy-deep", BTN_GOLD = BTN + " bg-gold text-charcoal hover:bg-ivory";
  const BTN_LINE = BTN + " border border-current hover:bg-charcoal/5", BTN_LINE_DARK = BTN + " border border-ivory/50 text-ivory hover:border-gold hover:text-gold";
  const set = (sel, html) => { const el = $(sel); if (el) el.innerHTML = html; return el; };

  /* ---------- scrolling to sections ---------- */
  function go(id, focus = true) {
    const t = document.getElementById(id); if (!t) return;
    t.scrollIntoView({ behavior: reduce ? "instant" : "smooth", block: "start" });
    try { history.replaceState(null, "", "#" + id); } catch (e) {}
    if (focus) t.focus({ preventScroll: true });
  }

  /* ---------- header: top bar, progress, active link, mobile menu ---------- */
  const NAV = [["about", "About"], ["discussions", "Discussions"], ["exhibitions", "Exhibitions"], ["startup", "Startup"], ["preevents", "Pre-events"], ["partner", "Partner with Us"], ["contact", "Contact"], ["register", "Register"]];
  const topbar = $("#topbar"), menuBtn = $("#menuBtn"), menu = $("#mobile-menu");
  set("#mobileList", NAV.map(([id, l]) => `<li class="border-b border-gold/40"><a href="#${id}" class="block py-4 font-display text-2xl">${l}</a></li>`).join(""));
  const setMenu = (open) => {
    menu.hidden = !open; menuBtn.setAttribute("aria-expanded", open); menuBtn.textContent = open ? "Close" : "Menu";
    document.body.style.overflow = open ? "hidden" : "";
  };
  menuBtn.addEventListener("click", () => setMenu(menu.hidden));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  addEventListener("resize", () => { if (innerWidth >= 1200 && !menu.hidden) setMenu(false); });
  const navLinks = $$('nav[aria-label="Main"] a.nav-link');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    if (topbar) topbar.hidden = scrollY > 32;
    const max = document.documentElement.scrollHeight - innerHeight;
    document.documentElement.style.setProperty("--progress", String(max > 0 ? scrollY / max : 0));
    let cur = ""; NAV.forEach(([id]) => { const s = document.getElementById(id); if (s && s.getBoundingClientRect().top <= 140) cur = id; });
    navLinks.forEach((a) => a.classList.toggle("is-active", a.hash === "#" + cur));
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* every in-page link scrolls smoothly and closes the menu */
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a || a.hash.length < 2) return;
    const id = a.hash.slice(1);
    if (/^day-[123]$/.test(id)) { e.preventDefault(); if (!menu.hidden) setMenu(false); selectDay(+id.slice(4) - 1); go("programme"); return; }
    if (id.startsWith("activity-")) { e.preventDefault(); openActivity(id.slice(9)); return; }
    if (!document.getElementById(id)) return;
    e.preventDefault(); if (!menu.hidden) setMenu(false);
    requestAnimationFrame(() => go(id === "top" ? "top" : id, id !== "top"));
  });

  /* ---------- scroll reveals ---------- */
  if (!reduce && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.dataset.state = "in"; io.unobserve(en.target); } }), { threshold: 0.08 });
    const watch = (el) => { if (el.getBoundingClientRect().top >= innerHeight) { el.dataset.state = "wait"; io.observe(el); } };
    $$(".reveal").forEach(watch);
    window.__watchReveal = watch;
  }

  /* ---------- hero video: loads and plays only when on screen ---------- */
  const video = $("#heroVideo"), vBtn = $("#videoBtn");
  if (video) {
    let userPaused = reduce;
    const play = () => { if (!video.getAttribute("src")) video.src = video.dataset.src; video.muted = true; video.play().catch(() => {}); };
    const toggle = () => { if (video.paused) { userPaused = false; play(); } else { userPaused = true; video.pause(); } };
    video.addEventListener("click", toggle); if (vBtn) vBtn.addEventListener("click", toggle);
    video.addEventListener("play", () => vBtn && (vBtn.textContent = "Pause video"));
    video.addEventListener("pause", () => vBtn && (vBtn.textContent = "Play video"));
    if ("IntersectionObserver" in window) new IntersectionObserver(([en]) => { if (en.isIntersecting) { if (!userPaused) play(); } else video.pause(); }, { threshold: 0.35 }).observe(video);
    else if (!userPaused) play();
  }
  $$('[data-s="month"]').forEach((el) => (el.textContent = S.month || el.textContent));

  /* ---------- about: pillars and approach ---------- */
  set("#pillars", (C.frameworks || []).map((f) => `<div class="border-t-2 border-gold pt-6"><h4 class="font-display text-2xl">${esc(f.h)}</h4><p class="mt-3 leading-relaxed text-charcoal/80">${esc(f.p)}</p></div>`).join(""));
  const BG = ["bg-tech", "bg-charcoal", "bg-burgundy", "bg-charcoal-soft"];
  set("#approach", (C.approach || []).map((x, i) => `<div class="lift p-8 text-ivory ${BG[i % 4]}"><h4 class="font-display text-2xl text-gold">${esc(x.h)}</h4><p class="mt-3 text-sm leading-relaxed">${esc(x.p)}</p></div>`).join(""));
  set("#whyList", (C.whyCsitm || []).map((x) => `<div class="border-t border-gold py-8"><h3 class="font-display text-2xl text-burgundy">${esc(x.h)}</h3><p class="mt-3 leading-relaxed">${esc(x.p)}</p></div>`).join(""));

  /* ---------- programme: day tabs ---------- */
  const ASIDE = ["Other attractions", "Hands-on and interactive", "Innovation and challenge track"];
  const tabs = $("#progTabs"), panels = $("#progPanels");
  tabs.innerHTML = C.days.map((d, i) => `<button id="tab-${i + 1}" role="tab" type="button" aria-controls="panel-${i + 1}" class="cursor-pointer px-5 py-4 text-left transition-colors"><span class="block text-xs font-semibold">Day ${i + 1}</span><span class="mt-1 block font-display text-lg">${esc(d.title)}</span></button>`).join("");
  panels.innerHTML = C.days.map((d, i) => {
    const slots = d.sessions.map((s, k) => { const sub = [s.detail, s.speaker, s.venue].filter(Boolean).map((x) => `<p class="mt-1 text-sm text-charcoal/70">${esc(x)}</p>`).join("");
      return `<li style="animation-delay:${k * 60}ms" class="slot grid gap-x-8 sm:grid-cols-[8.5rem_1fr]"><p class="hidden pt-0.5 text-sm font-semibold text-burgundy tabular-nums sm:block">${esc(s.time)}</p><div class="relative border-l border-gold pb-8 pl-7"><span aria-hidden="true" class="absolute top-1.5 -left-[5px] size-2.5 rounded-full bg-burgundy ring-4 ring-ivory"></span><p class="text-sm font-semibold text-burgundy tabular-nums sm:hidden">${esc(s.time)}</p><p class="font-display text-xl leading-snug">${esc(s.title)}</p>${sub}</div></li>`; }).join("");
    const side = (d.attractions || []).map((a) => {
      const name = a.activity ? `<button type="button" data-act="${esc(a.activity)}" class="cursor-pointer text-left font-medium underline decoration-gold/60 underline-offset-4 hover:text-gold">${esc(a.name)}</button>`
        : a.link ? `<a href="#challenge" class="text-left font-medium underline decoration-gold/60 underline-offset-4 hover:text-gold">${esc(a.name)}</a>` : `<span class="font-medium">${esc(a.name)}</span>`;
      return `<li class="grid grid-cols-[7.5rem_1fr] items-baseline gap-4 border-t border-ivory/20 py-3.5"><span class="text-sm text-gold tabular-nums">${esc(a.start)} – ${esc(a.end)}</span>${name}</li>`; }).join("");
    return `<div id="panel-${i + 1}" role="tabpanel" aria-labelledby="tab-${i + 1}" class="panel mt-12" hidden><div class="grid gap-12 lg:grid-cols-12"><div class="lg:col-span-7"><h3 class="font-display text-3xl italic">${esc(d.question)}</h3><ol class="mt-8">${slots}</ol></div>
      <aside class="self-start border-t-4 border-gold bg-burgundy p-7 text-ivory lg:col-span-5" aria-label="Day ${i + 1}: ${esc(ASIDE[i] || "Running alongside")}"><h4 class="font-display text-2xl">${esc(ASIDE[i] || "Running alongside")}</h4><p class="mt-1 text-sm text-ivory/75">Running alongside the main sessions</p><ul class="mt-5">${side}</ul></aside></div></div>`;
  }).join("");
  const dayBtns = $$("#symposium ol > li > button"), dayDots = $$("#symposium ol > li > span[aria-hidden]");
  function selectDay(i, focus) {
    $$('[role="tab"]', tabs).forEach((b, j) => {
      const on = j === i; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1;
      b.className = "cursor-pointer px-5 py-4 text-left transition-colors " + (on ? "bg-burgundy text-ivory" : "bg-ivory hover:bg-ivory-deep");
      b.firstElementChild.className = "block text-xs font-semibold " + (on ? "text-gold" : "text-burgundy");
      $("#panel-" + (j + 1)).hidden = !on;
    });
    dayDots.forEach((d, j) => { d.classList.toggle("bg-gold", j === i); d.classList.toggle("bg-ivory-deep", j !== i); });
    if (focus) $("#tab-" + (i + 1)).focus();
  }
  tabs.addEventListener("click", (e) => { const b = e.target.closest('[role="tab"]'); if (b) selectDay($$('[role="tab"]', tabs).indexOf(b)); });
  tabs.addEventListener("keydown", (e) => { const all = $$('[role="tab"]', tabs), i = all.indexOf(document.activeElement); if (i < 0) return;
    const n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key]; if (n === undefined) return;
    e.preventDefault(); selectDay((n + all.length) % all.length, true); });
  dayBtns.forEach((b, i) => b.addEventListener("click", () => { selectDay(i); go("programme"); }));
  panels.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (b) openActivity(b.dataset.act); });
  selectDay(0);

  /* ---------- technology tracks ---------- */
  set("#techList", (C.technologies || []).map((t) => `<details class="faq border-t border-gold/60"><summary class="flex cursor-pointer items-center justify-between gap-4 py-5 font-display text-2xl">${esc(t.name)}<span aria-hidden="true" class="faq-mark text-2xl text-burgundy">+</span></summary>
    <div class="grid gap-6 pb-8 md:grid-cols-3"><div><p class="text-sm font-semibold text-burgundy">What it is</p><p class="mt-2 leading-relaxed text-charcoal/80">${esc(t.what)}</p></div><div><p class="text-sm font-semibold text-burgundy">Why it matters for India</p><p class="mt-2 leading-relaxed text-charcoal/80">${esc(t.why)}</p></div><div><p class="text-sm font-semibold text-burgundy">Questions on the table</p>${(t.questions || []).map((q) => `<p class="mt-2 border-l-2 border-gold pl-3 leading-relaxed">${esc(q)}</p>`).join("")}</div></div></details>`).join(""));

  /* ---------- speakers ---------- */
  const cats = C.speakerCategories || [], spk = (C.speakers || []).filter((s) => s.published && s.name);
  let cat = 0;
  const drawSpeakers = () => {
    set("#spkTabs", cats.map((c, i) => `<button type="button" aria-pressed="${i === cat}" data-i="${i}" class="-mb-px min-h-11 cursor-pointer border-b-2 py-2 text-sm font-semibold ${i === cat ? "border-burgundy text-burgundy" : "border-transparent text-charcoal/70 hover:text-charcoal"}">${esc(c)}</button>`).join(""));
    const list = spk.filter((s) => (s.category || cats[0]) === cats[cat]);
    set("#spkGrid", list.length ? list.map((s) => { const img = safeImg(s.photo);
      return `<figure class="relative aspect-[3/4] overflow-hidden border border-gold/60 ${img ? "" : "arches"}">${img ? `<img src="${esc(img)}" alt="" class="absolute top-0 left-0 size-full object-cover">` : ""}<figcaption class="absolute inset-x-0 bottom-0 border-t border-gold/60 bg-ivory p-4"><span class="block font-display text-lg leading-tight">${esc(s.name)}</span><span class="mt-1 block text-sm text-charcoal/70">${esc([s.designation, s.organisation].filter(Boolean).join(", "))}</span></figcaption></figure>`; }).join("")
      : `<div class="flex flex-col justify-end min-w-0 bg-burgundy p-6 text-ivory sm:col-span-2 sm:p-8" aria-live="polite"><h3 class="font-display text-[1.75rem] leading-tight sm:text-4xl">Speaker announcements coming soon</h3><p class="mt-4 text-sm text-ivory/85">${esc(cats[cat] || "Speakers")} will appear here once confirmed. The speaker line-up is announced in June 2027.</p></div>
         <div aria-hidden="true" class="arches relative hidden aspect-[3/4] border border-gold/60 sm:block"><p class="absolute inset-x-0 bottom-0 border-t border-gold/60 bg-ivory p-4 font-display text-lg">To be announced</p></div><div aria-hidden="true" class="arches relative hidden aspect-[3/4] border border-gold/60 sm:block"><p class="absolute inset-x-0 bottom-0 border-t border-gold/60 bg-ivory p-4 font-display text-lg">To be announced</p></div>`);
  };
  $("#spkTabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { cat = +b.dataset.i; drawSpeakers(); } });
  drawSpeakers();

  /* ---------- activities ---------- */
  const ICON = { "breach-the-vault": "vault", "hardware-foundry": "chip", "tech-escape-room": "door", "design-battle": "design", "lightning-talk": "bolt", "code-golf": "golf", "frontier-futures-exchange": "market", "tech-case-challenge": "case", "prompt-detective": "lens", "tech-hunt": "map", "agent-vs-analyst": "versus", "futuretech-pitch": "pitch", "open-quiz-challenge": "quiz" };
  const iconTpl = $("#actIcons"), icon = (id) => { const n = iconTpl && iconTpl.content.querySelector(`[data-icon="${ICON[id] || "case"}"]`); return n ? n.innerHTML : ""; };
  let dayF = -1; const open = new Set();
  const drawActivities = () => {
    set("#actFilter", [-1, 0, 1, 2].map((d) => `<button type="button" aria-pressed="${d === dayF}" data-d="${d}" class="min-h-11 cursor-pointer border px-5 text-sm font-semibold transition-colors ${d === dayF ? "border-gold bg-gold text-charcoal" : "border-ivory/30 hover:border-gold"}">${d < 0 ? "All" : "Day " + (d + 1)}</button>`).join(""));
    const L = C.activities.filter((a) => dayF < 0 || a.day === dayF);
    set("#actList", L.map((a) => { const on = open.has(a.id), reg = safeUrl(a.registrationUrl), m = "more-" + a.id;
      const facts = [a.format, a.eligibility].filter(Boolean).map((f) => `<p class="mt-3 font-semibold text-gold">${esc(f)}</p>`).join("");
      return `<li id="act-${esc(a.id)}" class="lift card-in border p-7 ${on ? "border-gold bg-burgundy" : "border-ivory/15 bg-charcoal-soft hover:border-gold/70"}"><div class="flex items-start justify-between gap-4">${icon(a.id)}<span class="text-right text-xs leading-relaxed text-ivory/70">Day ${a.day + 1}<br>${esc(a.time)}</span></div>
        <h3 class="mt-6 font-display text-2xl">${esc(a.name)}</h3><p class="mt-2 text-sm leading-relaxed text-ivory/80">${esc(a.desc)}</p>
        <div id="${esc(m)}" data-open="${on}" class="expander"><div><div class="mt-4 border-t border-gold/40 pt-4 text-sm leading-relaxed"><p>${esc(a.how)}</p>${facts}${a.rules ? `<p class="mt-3">${esc(a.rules)}</p>` : ""}${reg ? `<a href="${esc(reg)}" rel="noopener" class="mt-3 inline-block font-semibold text-gold underline underline-offset-4">Register for ${esc(a.name)}</a>` : `<p class="mt-3 text-ivory/70">${esc(S.registrationNote || "")}</p>`}</div></div></div>
        <button type="button" aria-expanded="${on}" aria-controls="${esc(m)}" data-id="${esc(a.id)}" class="mt-4 min-h-11 cursor-pointer text-sm font-semibold text-gold underline-offset-4 hover:underline">${on ? "Show less" : "Learn More"}<span class="sr-only"> about ${esc(a.name)}</span></button></li>`; }).join("")
      + (dayF < 0 ? `<li class="flex flex-col justify-center self-stretch border border-gold/60 p-7 lg:col-span-2"><p class="font-display text-2xl">See where each activity fits in the three days.</p><a href="#programme" class="mt-3 self-start py-2 text-sm font-semibold text-gold underline underline-offset-4">View the programme</a></li>` : ""));
  };
  $("#actFilter").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { dayF = +b.dataset.d; drawActivities(); } });
  /* expand or collapse one card in place, so the other cards don't replay their entrance */
  const setCard = (id, on) => {
    const li = document.getElementById("act-" + id); if (!li) return;
    on ? open.add(id) : open.delete(id);
    ["border-gold", "bg-burgundy"].forEach((c) => li.classList.toggle(c, on));
    ["border-ivory/15", "bg-charcoal-soft", "hover:border-gold/70"].forEach((c) => li.classList.toggle(c, !on));
    $(".expander", li).dataset.open = on;
    const b = $("button[data-id]", li); b.setAttribute("aria-expanded", on); b.firstChild.textContent = on ? "Show less" : "Learn More";
  };
  $("#actList").addEventListener("click", (e) => { const b = e.target.closest("button[data-id]"); if (b) setCard(b.dataset.id, !open.has(b.dataset.id)); });
  function openActivity(id) {
    const a = C.activities.find((x) => x.id === id); if (!a) return;
    if (dayF >= 0 && a.day !== dayF) { dayF = -1; drawActivities(); }
    setCard(id, true);
    const li = document.getElementById("act-" + id); if (!li) return;
    li.scrollIntoView({ behavior: reduce ? "instant" : "smooth", block: "center" });
    try { history.replaceState(null, "", "#activity-" + id); } catch (e) {}
    const b = $("button[data-id]", li); if (b) b.focus({ preventScroll: true });
  }
  drawActivities();

  /* ---------- FutureTech Challenge ---------- */
  const F = C.futuretech || {}, apply = safeUrl(F.applyUrl);
  set("#ftIntro", esc(F.intro || ""));
  set("#ftSteps", (F.steps || []).map((s, i, arr) => `<li class="relative border-t border-gold/60 pt-6"><span aria-hidden="true" class="absolute -top-[7px] left-0 size-3.5 rounded-full border-2 border-gold" style="background:${i === arr.length - 1 ? "#D9AD36" : "#07558A"}"></span><p class="text-xs font-semibold text-gold">Step ${pad(i + 1)}</p><h3 class="mt-1 font-display text-2xl">${esc(s.h)}</h3><p class="mt-2 text-sm leading-relaxed text-ivory/85">${esc(s.p)}</p></li>`).join(""));
  const info = (F.info || []).filter((x) => !/^timeline$/i.test(x.h));
  const rows = info.map((x) => [x.h, esc(x.v)]).concat([["Where to apply", apply ? `<a class="underline underline-offset-4" href="${esc(apply)}" rel="noopener">Apply on ${esc(F.applyPlatform || "the platform")}</a>` : `${esc(F.applyPlatform || "Platform")}; link to be announced`]]);
  const dates = [["February–March 2027", "Challenge registrations open"], [F.milestone || "June 2027", "Challenge milestones"], ["August 2027, " + (F.finalSlot || "Day 3"), "Final at IIM Bangalore"]];
  const themes = (F.themes || []).filter(Boolean);
  set("#ftBody", `<div class="mt-16 grid gap-6 lg:grid-cols-2"><div class="bg-ivory p-8 text-charcoal"><h3 class="font-display text-2xl">Participation</h3><dl class="mt-4 divide-y divide-gold/40">${rows.map(([k, v]) => `<div class="grid gap-1 py-3.5 sm:grid-cols-[11rem_1fr]"><dt class="text-sm font-semibold text-burgundy">${esc(k)}</dt><dd class="text-sm">${v}</dd></div>`).join("")}</dl></div>
    <div class="border border-gold/60 p-8"><h3 class="font-display text-2xl">Important dates</h3><ul class="mt-4 divide-y divide-ivory/20">${dates.map(([d, t]) => `<li class="py-3.5"><p class="text-sm font-semibold text-gold">${esc(d)}</p><p class="text-sm">${esc(t)}</p></li>`).join("")}</ul></div></div>
    <h3 class="mt-16 font-display text-2xl">Challenge themes</h3>${themes.length ? `<ul class="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">${themes.map((t, i) => `<li class="border border-gold/60 p-5"><p class="text-sm text-gold">Theme ${i + 1}</p><p class="mt-1 font-display text-xl">${esc(t)}</p></li>`).join("")}</ul>`
      : `<ul class="mt-6 grid gap-3 sm:grid-cols-3"><li class="border border-dashed border-ivory/45 p-5"><p class="font-display text-xl">To be announced</p><p class="mt-1 text-sm text-ivory/75">Themes will be published here once confirmed.</p></li></ul>`}
    <div class="mt-14 flex flex-col items-start gap-4 border-t border-gold/60 pt-10 sm:flex-row sm:items-center sm:justify-between"><p class="max-w-xl"><strong class="block font-display text-2xl font-medium">${apply ? "Applications are open." : "Registration opening soon."}</strong><span class="text-sm text-ivory/85">The final takes place on Day 3, India @ the Frontier.</span></p>
      ${apply ? `<a href="${esc(apply)}" rel="noopener" class="${BTN_GOLD}">Apply on ${esc(F.applyPlatform || "the platform")}</a>` : `<button type="button" data-area="FutureTech Challenge" class="${BTN_LINE_DARK}">Register interest in the Challenge</button>`}</div>`);

  /* ---------- pre-events + news ---------- */
  const ym = new Date().getFullYear() + "-" + pad(new Date().getMonth() + 1), P = C.pathway || [];
  let cur = -1; P.forEach((p, i) => { if (p.ym <= ym) cur = i; });
  set("#peList", P.map((p, i) => [p, i]).filter(([p]) => p.pre).map(([p, i]) => { const st = i < cur ? "Completed" : i === cur ? "Happening now" : "Upcoming";
    return `<li class="relative border-l border-gold/70 pb-6 pl-8"><span aria-hidden="true" class="absolute top-7 -left-[7px] size-3.5 rounded-full bg-gold"></span><div class="lift bg-ivory p-7 text-charcoal ${i === cur ? "border-t-4 border-gold" : ""}"><p class="flex flex-wrap justify-between gap-2 text-sm font-semibold text-burgundy"><span>${esc(p.when)}</span><span>${st}</span></p><h3 class="mt-3 font-display text-2xl">${esc(p.h)}</h3><p class="mt-2 leading-relaxed">${esc(p.p)}</p><p class="mt-4 border-t border-gold/50 pt-3 text-sm">Pre-event ${pad(p.pre)}</p></div></li>`; }).join(""));
  const news = (C.announcements || []).filter((a) => a.published).sort((a, b) => (b.date || "").localeCompare(a.date || "")).slice(0, 3);
  if (news.length) set("#peNews", `<h3 class="font-display text-2xl">Latest updates</h3><ul class="mt-4 divide-y divide-ivory/20 border-t border-ivory/20">${news.map((a) => { const d = a.date ? new Date(a.date + "T00:00:00") : null;
    return `<li class="py-4"><p class="text-sm font-semibold text-gold">${d && !isNaN(d) ? d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : ""}</p><p class="mt-1 font-display text-xl">${esc(a.title)}</p><p class="mt-1 text-sm leading-relaxed text-ivory/85">${esc(a.body)}</p></li>`; }).join("")}</ul>`);

  /* ---------- contact + FAQ ---------- */
  const dl = [["Organiser", "Centre for Software and IT Management (CSITM), IIM Bangalore"], ["Venue", esc(S.address || S.venue)], ["Email", S.email ? `<a class="underline underline-offset-4" href="mailto:${esc(S.email)}">${esc(S.email)}</a>` : "To be announced"], ["Phone", esc(S.phone || "To be announced")],
    ["Directions", safeUrl(S.mapUrl) ? `<a class="underline underline-offset-4" href="${esc(safeUrl(S.mapUrl))}" target="_blank" rel="noopener">Open in Google Maps</a>` : ""]].filter((r) => r[1]);
  set("#contactDl", dl.map(([k, v]) => `<div class="grid gap-1 border-t border-gold/60 py-4 sm:grid-cols-[8rem_1fr]"><dt class="font-semibold text-burgundy">${k}</dt><dd>${v}</dd></div>`).join(""));
  set("#faqList", (C.faqs || []).map((f) => `<details class="faq border-t border-gold/60"><summary class="flex cursor-pointer items-center justify-between gap-4 py-5 font-display text-xl">${esc(f.q)}<span aria-hidden="true" class="faq-mark text-2xl text-burgundy">+</span></summary><p class="pb-6 leading-relaxed text-charcoal/80">${esc(f.a)}</p></details>`).join(""));
  const soc = Object.entries(S.social || {}).map(([k, u]) => [k, safeUrl(u)]).filter(([, u]) => u);
  if (soc.length) set("#socialBox", soc.map(([k, u]) => `<a class="mr-4 hover:text-gold" href="${esc(u)}" target="_blank" rel="noopener">${esc(k === "x" ? "X" : k[0].toUpperCase() + k.slice(1))}</a>`).join(""));

  /* ---------- registration of interest → csitm@iimb.ac.in ---------- */
  const TYPES = ["General", "Attending the symposium", "Speaking opportunity", "Sponsorship / partnership", "Exhibiting at the Tech Expo", "Media", "Activities & challenges", "FutureTech Challenge", "Pre-events"];
  const ep = safeUrl(S.formEndpoint), regUrl = safeUrl(S.registrationUrl), formBox = $("#formBox");
  if (ep && $("#previewNote")) $("#previewNote").remove();
  if (regUrl) { $("#regStatus").textContent = "Registration is open."; $("#regStatus").insertAdjacentHTML("afterend", `<a href="${esc(regUrl)}" rel="noopener" class="${BTN_RED} mt-6">Register now</a>`); }
  let area = "";
  const field = (n, label, type, ac, req = true) => `<div><label for="f-${n}" class="mb-1.5 block text-sm font-semibold">${label}${req ? "" : ' <span class="font-normal text-charcoal/70">(optional)</span>'}</label><input id="f-${n}" name="${n}" type="${type}" autocomplete="${ac}" ${req ? "required" : ""} class="field" aria-invalid="false"><p id="e-${n}" class="mt-1.5 text-sm text-burgundy" hidden></p></div>`;
  function drawForm() {
    formBox.innerHTML = `<form noValidate class="grid gap-5 sm:grid-cols-2" id="interestForm">${field("name", "Name", "text", "name")}${field("email", "Email", "email", "email")}${field("organisation", "Organisation or college", "text", "organization")}
      <div><label for="f-area" class="mb-1.5 block text-sm font-semibold">Area of interest</label><select id="f-area" name="area" required class="field" aria-invalid="false"><option value="">Choose one</option>${TYPES.map((t) => `<option${t === area ? " selected" : ""}>${esc(t)}</option>`).join("")}</select><p id="e-area" class="mt-1.5 text-sm text-burgundy" hidden></p></div>
      <div class="sm:col-span-2"><label for="f-message" class="mb-1.5 block text-sm font-semibold">Message <span class="font-normal text-charcoal/70">(optional)</span></label><textarea id="f-message" name="message" rows="4" class="field" style="min-height:7.5rem"></textarea></div>
      <input type="text" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
      <div class="sm:col-span-2"><button type="submit" class="${BTN_RED} w-full sm:w-auto">Register interest</button><p id="formErr" role="alert" class="mt-3 text-sm text-burgundy" hidden></p></div></form>`;
    const f = $("#interestForm");
    $("#f-area", f).addEventListener("change", (e) => (area = e.target.value));
    f.addEventListener("submit", submit);
  }
  const rules = { name: (v) => (v.trim().length < 2 ? "Enter your full name." : ""), email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Enter an email address such as name@example.com."),
    organisation: (v) => (v.trim().length < 2 ? "Enter your organisation or college." : ""), area: (v) => (v ? "" : "Choose an area of interest.") };
  async function submit(e) {
    e.preventDefault(); const f = e.target; if (f.elements._honey.value) return;
    let first = null;
    Object.keys(rules).forEach((n) => { const el = f.elements[n], msg = rules[n](el.value), p = $("#e-" + n);
      el.setAttribute("aria-invalid", !!msg); p.textContent = msg; p.hidden = !msg; if (msg) el.setAttribute("aria-describedby", "e-" + n); else el.removeAttribute("aria-describedby"); if (msg && !first) first = el; });
    if (first) { first.focus(); return; }
    const d = { name: f.elements.name.value.trim(), email: f.elements.email.value.trim(), organisation: f.elements.organisation.value.trim(), area: f.elements.area.value, message: f.elements.message.value.trim() };
    const btn = $('button[type="submit"]', f), err = $("#formErr"); btn.disabled = true; btn.textContent = "Registering…"; err.hidden = true;
    const done = (sent) => { formBox.innerHTML = `<div class="border border-gold bg-ivory p-8" role="status" tabindex="-1" id="formDone"><h4 class="font-display text-2xl">${sent ? "Interest registered" : "Form check complete"}</h4><p class="mt-3">${sent ? `Thank you, ${esc(d.name.split(" ")[0])}. Your interest in “${esc(d.area)}” has been sent to the organising team at ${esc(S.email)}. A reply will come to ${esc(d.email)}.` : `Thank you, ${esc(d.name.split(" ")[0])}. Your details are valid, but this preview is not connected yet, so nothing was sent or saved.`}</p><button type="button" class="${BTN_LINE} mt-6" id="again">Fill in another</button></div>`;
      $("#again").onclick = () => { area = ""; drawForm(); $("#f-name").focus(); }; $("#formDone").focus(); };
    if (!ep) { done(false); return; }
    try {
      const ctrl = new AbortController(), to = setTimeout(() => ctrl.abort(), 15000);
      const r = await fetch(ep, { method: "POST", signal: ctrl.signal, headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...d, page: document.title, _subject: `TECH@IIMB 2027 interest: ${d.area} — ${d.name}`, _replyto: d.email, _template: "table", _captcha: "false" }) });
      clearTimeout(to); const j = await r.json().catch(() => ({}));
      if (!r.ok || j.success === false || j.success === "false") throw new Error("not sent");
      done(true);
    } catch (x) {
      btn.disabled = false; btn.textContent = "Register interest";
      const body = encodeURIComponent(`${d.message || "I would like to register my interest."}\n\n— ${d.name}, ${d.organisation}\n${d.email}`);
      err.innerHTML = `Your details were not sent. Check your connection and try again, or email <a class="underline" href="mailto:${esc(S.email)}?subject=${encodeURIComponent("TECH@IIMB 2027 interest: " + d.area)}&amp;body=${body}">${esc(S.email)}</a>.`; err.hidden = false;
    }
  }
  drawForm();
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-area]"); if (!b) return; area = b.dataset.area; drawForm(); go("interest", false); setTimeout(() => $("#f-name").focus({ preventScroll: true }), reduce ? 0 : 600); });

  /* ---------- countdown ---------- */
  const cd = $("#cdList"), UN = ["Days", "Hours", "Minutes", "Seconds"];
  const drawCd = (v) => { cd.innerHTML = UN.map((u, i) => `<li class="border-gold/60 py-6 text-center not-first:border-l"><span class="block font-display text-3xl tabular-nums sm:text-5xl">${v ? (i ? pad(v[i]) : v[i]) : "––"}</span><span class="mt-2 block text-xs text-ivory/80">${u}</span></li>`).join(""); };
  if (/^\d{4}-\d{2}-\d{2}$/.test(S.startDate || "")) {
    const t0 = new Date(S.startDate + "T09:00:00+05:30").getTime(); $("#cdNote").textContent = "Counting down to the opening day.";
    const tick = () => { const s = Math.max(0, Math.floor((t0 - Date.now()) / 1000)); drawCd([Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]); cd.setAttribute("aria-label", `${Math.floor(s / 86400)} days to go`); };
    tick(); setInterval(tick, 1000);
  } else drawCd(null);

  /* ---------- deep links: #day-2, #activity-code-golf, #enquire ---------- */
  /* On load, jump instantly (not smoothly), then again once web fonts settle, since they change the page height. */
  const h = location.hash; let target = null, block = "start";
  if (/^#day-[123]$/.test(h)) { selectDay(+h.slice(5) - 1); target = "programme"; }
  else if (/^#activity-[\w-]+$/.test(h)) { const id = h.slice(10); if (C.activities.some((a) => a.id === id)) { setCard(id, true); target = "act-" + id; block = "center"; } }
  else if (h === "#enquire") target = "interest";
  else if (h.length > 1 && document.getElementById(h.slice(1))) target = h.slice(1);
  if (target) {
    const jump = () => { const el = document.getElementById(target); if (el) el.scrollIntoView({ block, behavior: "instant" }); };
    jump(); (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(jump, 30));
  }
})();
