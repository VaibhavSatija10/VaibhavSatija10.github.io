/* =========================================================
   Vaibhav Satija · interactions
   - One requestAnimationFrame loop for the page; Lenis smooths the scroll
   - The career line in Experience is inked by scroll progress
   - Sticky nav + active-section highlight, mobile menu
   - Scroll reveals (IntersectionObserver)
   - Closing wordmark fitted to the page width, Delhi clock
   Reduced motion: no smoothing; the scroll mapping still applies.
   ========================================================= */

(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));

  /* ---- Scroll engine: one loop, Lenis advances first ---- */
  const lenis =
    !reduceMotion && typeof window.Lenis === "function"
      ? new window.Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 })
      : null;
  const subscribers = new Set();
  const onFrame = (fn) => subscribers.add(fn);
  const loop = (time) => {
    if (lenis) lenis.raf(time);
    subscribers.forEach((fn) => fn(time));
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  /* In-page links glide through Lenis when it is running */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const target = id.length > 1 ? document.querySelector(id) : null;
      if (!lenis || !target) return;
      e.preventDefault();
      lenis.scrollTo(id === "#top" ? 0 : target, { duration: 1.4 });
      history.replaceState(null, "", id === "#top" ? location.pathname + location.search : id);
    });
  });

  /* ---- Footer year + Delhi clock ---- */
  document.getElementById("year").textContent = new Date().getFullYear();
  const clock = document.getElementById("clock");
  if (clock) {
    const tick = () => {
      try {
        clock.textContent =
          "· " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) + " IST";
      } catch (_) { /* no time zone data: leave it empty */ }
    };
    tick();
    setInterval(tick, 30000);
  }

  /* ---- Sticky nav state ---- */
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("is-stuck", window.scrollY > 12);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---- Mobile menu ---- */
  const toggle = document.getElementById("navToggle");
  const setMenu = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  nav.querySelectorAll(".nav__links a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      setMenu(false);
      toggle.focus();
    }
  });

  /* ---- Reveal on scroll ---- */
  const reveals = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-in"));
  } else {
    const revObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    reveals.forEach((el) => revObserver.observe(el));
  }

  /* ---- Active section in nav ---- */
  const navLinks = Array.from(nav.querySelectorAll('.nav__links a[href^="#"]'));
  if ("IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((a) =>
            a.classList.toggle("is-active", a.getAttribute("href") === "#" + entry.target.id)
          );
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    document.querySelectorAll("main > section[id]").forEach((s) => navObserver.observe(s));
  }

  /* ---- The career line ----
     The line is inked down to wherever the middle of the viewport sits on the
     timeline. A rider marks that point, each role's node fills as it passes,
     and the readout under the heading names the leg the rider is on. */
  const wrap = document.querySelector(".timeline-wrap");
  if (wrap) {
    const rail = wrap.querySelector(".rail");
    const ink = wrap.querySelector(".rail__ink");
    const rider = wrap.querySelector(".rider");
    const roles = Array.from(wrap.querySelectorAll(".role"));
    const trail = document.querySelector(".trail");
    const bars = trail ? Array.from(trail.querySelectorAll(".trail__bars b")) : [];
    const legN = trail && trail.querySelector(".trail__n");
    const legName = trail && trail.querySelector(".trail__name");
    const legSpan = trail && trail.querySelector(".trail__span");
    const LEGS = roles.map((r) => ({
      name: r.dataset.leg || "",
      span: (r.querySelector(".role__date") || {}).textContent || "",
    }));

    const FOCUS = 0.5; // the line is inked down to this fraction of the viewport height
    let geo = null;
    let last = -1;
    let current = -1;

    const measure = () => {
      const nodeTop = parseFloat(getComputedStyle(roles[0], "::before").top) || 0;
      const nodes = roles.map((r) => r.offsetTop + nodeTop + 5.5); // centre of each role's node
      geo = { top: nodes[0], len: Math.max(1, wrap.offsetHeight - nodes[0]), nodes };
      rail.style.top = geo.top + "px";
      last = -1;
    };
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(wrap);
    else window.addEventListener("resize", measure);
    wrap.classList.add("is-live");

    onFrame(() => {
      // read
      const rect = wrap.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.bottom < -vh || rect.top > vh * 2) return;
      const d = clamp(vh * FOCUS - rect.top - geo.top, 0, geo.len);
      if (Math.abs(d - last) < 0.25) return;
      last = d;
      const y = geo.top + d;

      // write
      ink.style.transform = "scaleY(" + d / geo.len + ")";
      rider.style.transform = "translate3d(0," + y + "px,0)";
      let active = -1;
      geo.nodes.forEach((n, i) => {
        if (d > 0 && y >= n) active = i;
        const end = i + 1 < geo.nodes.length ? geo.nodes[i + 1] : geo.top + geo.len;
        if (bars[i]) bars[i].style.transform = "scaleX(" + clamp((y - n) / (end - n)) + ")";
      });

      // discrete changes only when the leg changes
      if (active !== current) {
        current = active;
        roles.forEach((r, i) => r.classList.toggle("is-passed", i <= active));
        const leg = LEGS[Math.max(0, active)];
        if (legN) legN.textContent = String(Math.max(0, active) + 1).padStart(2, "0");
        if (legName) legName.textContent = leg.name;
        if (legSpan) legSpan.textContent = leg.span;
      }
    });
  }

  /* ---- Closing wordmark: measured at a probe size, scaled to the container ---- */
  const wordmark = document.getElementById("wordmark");
  if (wordmark) {
    const parent = wordmark.parentElement;
    const PROBE = 100;
    const fit = () => {
      wordmark.style.fontSize = PROBE + "px";
      const cs = getComputedStyle(parent);
      const available = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const natural = wordmark.offsetWidth;
      if (natural > 0) wordmark.style.fontSize = (PROBE * available) / natural + "px";
    };
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    if ("ResizeObserver" in window) new ResizeObserver(fit).observe(parent);
  }
})();
