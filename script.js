/* =========================================================
   Vanguardia Digital Alarmas — «El Centro de Control»
   JS vanilla + canvas 2D. Sin librerías externas.
   ========================================================= */

// Único lugar donde vive el número de WhatsApp (formato internacional sin "+").
const WHATSAPP_NUMBER = "526381151454";

document.documentElement.classList.add("js");

(() => {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reduce = () => mqReduce.matches;
  const isMobile = () => window.innerWidth < 768;
  const safe = (fn) => { try { fn(); } catch (e) { /* un módulo roto nunca debe dejar la página vacía */ } };

  /* ---------- planificador de scroll/resize (rAF) ---------- */
  const frameFns = [];
  let ticking = false;
  const onFrame = (fn) => { frameFns.push(fn); };
  const run = () => { ticking = false; frameFns.forEach((f) => safe(f)); };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } };
  window.addEventListener("scroll", req, { passive: true });
  window.addEventListener("resize", req);

  /* progreso 0–1 de un escenario sticky */
  const progress = (el) => {
    const r = el.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    return total > 0 ? clamp(-r.top / total) : 0;
  };

  /* visibilidad para pausar canvas */
  const visible = new WeakMap();
  const watchVisible = (el) => {
    visible.set(el, true);
    if (!("IntersectionObserver" in window)) return;
    new IntersectionObserver((es) => es.forEach((e) => visible.set(el, e.isIntersecting)), { rootMargin: "80px" }).observe(el);
  };
  const isVis = (el) => visible.get(el) !== false;

  /* ---------- WhatsApp ---------- */
  const waLink = (text) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  const waApply = (el, text) => {
    if (text != null) el.setAttribute("data-wa", text);
    el.href = waLink(el.getAttribute("data-wa") || "Hola, quiero información.");
    el.target = "_blank";
    el.rel = "noopener";
  };
  safe(() => {
    if (!WHATSAPP_NUMBER) {
      $$("[data-wa], [data-wa-plain]").forEach((el) => { el.classList.add("wa-off"); el.removeAttribute("href"); });
      const sb = $("#sendBtn"); if (sb) sb.classList.add("wa-off");
      return;
    }
    $$("[data-wa]").forEach((el) => waApply(el));
    $$("[data-wa-plain]").forEach((el) => { el.href = `https://wa.me/${WHATSAPP_NUMBER}`; el.target = "_blank"; el.rel = "noopener"; });
  });

  /* =========================================================
     CARGADOR «ARMANDO SISTEMA»
     ========================================================= */
  let readyDone = false;
  const setReady = () => { if (readyDone) return; readyDone = true; root.classList.add("ready"); startReveal(); };
  setTimeout(setReady, 3000); // respaldo: la página nunca se queda tapada

  safe(() => {
    const loader = $("#loader");
    if (!loader) { setReady(); return; }
    const num = $("#ldNum");
    const dur = reduce() ? 500 : 1700;
    const t0 = performance.now();
    const step = (now) => {
      const p = clamp((now - t0) / dur);
      if (num) num.textContent = String(Math.round(ease(p) * 100)).padStart(3, "0");
      if (p < 1) { requestAnimationFrame(step); return; }
      loader.classList.add("flash");
      setTimeout(() => {
        loader.classList.add("open");
        setTimeout(() => { loader.classList.add("gone"); setReady(); }, 520);
      }, 120);
    };
    requestAnimationFrame(step);
  });

  /* =========================================================
     REVELADO AL SCROLL (con respaldo por geometría)
     ========================================================= */
  const revealEls = $$("[data-reveal]");
  const reveal = (el) => el.classList.add("is-in");
  const geoReveal = () => {
    const vh = window.innerHeight;
    revealEls.forEach((el) => {
      if (el.classList.contains("is-in")) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.96 && r.bottom > 0) reveal(el);
    });
  };
  let revealStarted = false;
  function startReveal() {
    if (revealStarted) return; revealStarted = true;
    safe(() => {
      if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } }), { threshold: 0.1, rootMargin: "0px 0px -5% 0px" });
        revealEls.forEach((el) => io.observe(el));
      }
    });
    geoReveal();
    setTimeout(geoReveal, 2000);
    setTimeout(geoReveal, 3500);
  }
  onFrame(geoReveal);
  if (reduce()) revealEls.forEach(reveal);

  /* =========================================================
     HEADER, MENÚ, PROGRESO
     ========================================================= */
  safe(() => {
    const header = $(".site-header"), bar = $("#hdBar");
    onFrame(() => {
      const y = window.scrollY;
      header.classList.toggle("compact", y > 40);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? clamp(y / max) : 0})`;
    });
    const burger = $("#burger"), menu = $("#menu");
    const setMenu = (open) => {
      menu.classList.toggle("open", open);
      menu.setAttribute("aria-hidden", String(!open));
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      document.body.style.overflow = open ? "hidden" : "";
    };
    burger.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
    window.addEventListener("resize", () => { if (window.innerWidth >= 1024) setMenu(false); });

    // enlace activo
    const links = $$(".nav a");
    const map = links.map((a) => [a, $(a.getAttribute("href"))]).filter((x) => x[1]);
    onFrame(() => {
      const mid = window.innerHeight * 0.4;
      let cur = null;
      map.forEach(([a, s]) => { const r = s.getBoundingClientRect(); if (r.top < mid && r.bottom > mid) cur = a; });
      links.forEach((a) => a.classList.toggle("active", a === cur));
    });
  });

  /* =========================================================
     HERO: titular, red de nodos, radar
     ========================================================= */
  safe(() => {
    // palabras del h1 (conserva <em> y el SVG del subrayado)
    const h1 = $("#h1"); let i = 0;
    const split = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((tok) => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(" ")); return; }
            const s = document.createElement("span");
            s.className = "w"; s.style.setProperty("--i", i++); s.textContent = tok;
            frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName.toLowerCase() !== "svg") {
          split(n);
        }
      });
    };
    if (h1) split(h1);
  });

  const hero = $("#inicio");
  const pointer = { x: -9999, y: -9999, active: false, last: 0 };

  safe(() => {
    const cv = $("#heroNet"); if (!cv || !hero) return;
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, dpr = 1, nodes = [];
    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = isMobile() ? 36 : 70;
      nodes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, r: Math.random() * 1.4 + .8 }));
    };
    size();
    window.addEventListener("resize", () => { size(); if (reduce()) draw(); });
    watchVisible(hero);
    const LINK = 140;
    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (const a of nodes) {
        if (!reduce()) {
          a.x += a.vx; a.y += a.vy;
          if (pointer.active) {
            const dx = pointer.x - a.x, dy = pointer.y - a.y, d = Math.hypot(dx, dy);
            if (d < 220 && d > 1) { a.x += dx / d * .6; a.y += dy / d * .6; }
          }
          if (a.x < -10) a.x = W + 10; else if (a.x > W + 10) a.x = -10;
          if (a.y < -10) a.y = H + 10; else if (a.y > H + 10) a.y = -10;
        }
      }
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]; const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) { ctx.strokeStyle = `rgba(228,22,30,${(1 - d / LINK) * .5})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
        ctx.fillStyle = "rgba(255,70,76,.85)"; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 6.283); ctx.fill();
      }
    }
    const loop = () => { if (isVis(hero) && !document.hidden) draw(); requestAnimationFrame(loop); };
    if (reduce()) draw(); else loop();
  });

  safe(() => {
    if (!hero) return;
    const spot = $(".hero-spot");
    const move = (x, y) => {
      const r = hero.getBoundingClientRect();
      pointer.x = x - r.left; pointer.y = y - r.top; pointer.active = true; pointer.last = performance.now();
      spot.style.setProperty("--mx", `${pointer.x}px`); spot.style.setProperty("--my", `${pointer.y}px`);
    };
    hero.addEventListener("pointermove", (e) => move(e.clientX, e.clientY), { passive: true });
    hero.addEventListener("pointerleave", () => { pointer.active = false; });
    hero.addEventListener("touchmove", (e) => { const t = e.touches[0]; if (t) move(t.clientX, t.clientY); }, { passive: true });
    hero.addEventListener("touchend", () => { pointer.active = false; });
  });

  safe(() => {
    // marcas de grado del radar
    const g = $(".radar-svg .ticks"); if (!g) return;
    const ns = "http://www.w3.org/2000/svg";
    for (let a = 0; a < 360; a += 10) {
      const l = document.createElementNS(ns, "line");
      const long = a % 30 === 0, r1 = 96, r2 = long ? 90 : 93, rad = a * Math.PI / 180;
      l.setAttribute("x1", 100 + Math.sin(rad) * r1); l.setAttribute("y1", 100 - Math.cos(rad) * r1);
      l.setAttribute("x2", 100 + Math.sin(rad) * r2); l.setAttribute("y2", 100 - Math.cos(rad) * r2);
      g.appendChild(l);
    }
  });

  safe(() => {
    // reloj en vivo
    const c = $("#clock"); if (!c) return;
    const tick = () => { const d = new Date(); c.textContent = [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":"); };
    tick(); setInterval(tick, 1000);
  });

  safe(() => {
    // tilt 3D del radar (puntero) + vaivén automático + parallax de tarjetas
    const radar = $("#radar"); if (!radar || !hero) return;
    const cards = [[$(".fc1"), -.05], [$(".fc2"), -.1], [$(".fc3"), -.03]];
    const stage = $("#radarStage");
    let rx = 0, ry = 0;
    const loop = (now) => {
      if (isVis(hero) && !document.hidden) {
        const t = now / 1000;
        let tx = Math.cos(t / 2.8) * 5, ty = Math.sin(t / 2.2) * 7;
        if (pointer.active && now - pointer.last < 2500) {
          const r = radar.getBoundingClientRect(), hr = hero.getBoundingClientRect();
          const cx = r.left + r.width / 2 - hr.left, cy = r.top + r.height / 2 - hr.top;
          ty = clamp((pointer.x - cx) / (hr.width / 2), -1, 1) * 8;
          tx = -clamp((pointer.y - cy) / (hr.height / 2), -1, 1) * 8;
        }
        if (reduce()) { tx = 0; ty = 0; }
        rx = lerp(rx, tx, .06); ry = lerp(ry, ty, .06);
        radar.style.setProperty("--rx", rx.toFixed(2) + "deg");
        radar.style.setProperty("--ry", ry.toFixed(2) + "deg");
      }
      requestAnimationFrame(loop);
    };
    if (!reduce()) requestAnimationFrame(loop);
    onFrame(() => {
      if (reduce()) return;
      const y = window.scrollY;
      if (y > window.innerHeight * 1.2) return;
      if (stage) stage.style.transform = `translateY(${(y * -0.04).toFixed(1)}px)`;
      cards.forEach(([el, k]) => { if (el) el.style.marginTop = `${(y * k * 2).toFixed(1)}px`; });
    });
  });

  /* =========================================================
     CINTA «CUIDADO»
     ========================================================= */
  safe(() => {
    const tape = $("#tape"); if (!tape) return;
    watchVisible(tape);
    const bands = $$(".band-in", tape);
    let lastY = window.scrollY, rate = 1, skew = 0;
    const loop = () => {
      if (isVis(tape) && !reduce()) {
        const y = window.scrollY, v = y - lastY; lastY = y;
        const targetRate = 1 + Math.min(Math.abs(v), 70) / 9;
        rate = lerp(rate, targetRate, .12);
        skew = lerp(skew, clamp(v * .12, -7, 7), .12);
        bands.forEach((b) => b.getAnimations().forEach((a) => { a.playbackRate = rate; }));
        tape.style.setProperty("--sk", skew.toFixed(2) + "deg");
        $$(".band", tape).forEach((b) => b.style.setProperty("--sk", skew.toFixed(2) + "deg"));
      } else lastY = window.scrollY;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });

  /* =========================================================
     PILARES: pila sticky con profundidad
     ========================================================= */
  safe(() => {
    const cards = $$(".pil-card");
    if (cards.length < 2) return;
    onFrame(() => {
      cards.forEach((c, i) => {
        const next = cards[i + 1];
        if (!next) { c.style.setProperty("--depth", 0); return; }
        const a = c.getBoundingClientRect(), b = next.getBoundingClientRect();
        const d = clamp((a.bottom - b.top) / a.height);
        c.style.setProperty("--depth", d.toFixed(3));
      });
    });
  });

  /* =========================================================
     LA CASA PROTEGIDA
     ========================================================= */
  safe(() => {
    const scene = $("#scene"); if (!scene) return;
    const paths = $$(".draw", scene);
    const hots = $$(".hot", scene);
    const data = [
      ["Cámara exterior", "Su entrada y su patio, desde el celular. Equipos con aplicación gratuita."],
      ["Sensor de movimiento", "Detecta presencia donde no debería haberla y avisa de inmediato."],
      ["Contactos magnéticos", "Saben en qué momento se abre una puerta o una ventana."],
      ["Teclado", "Arme y desarme su sistema con un código, sin complicaciones."],
      ["Sirena exterior", "Disuade a quien intente entrar y alerta a todo su entorno."],
      ["Videoportero", "Vea y hable con quien llega antes de abrir."],
      ["Cerca eléctrica", "Un perímetro que se hace respetar."],
      ["Chapa magnética / control de acceso", "Usted decide quién entra y cuándo."]
    ];
    const ficha = $("#ficha"), fN = $("#fichaN"), fT = $("#fichaT"), fP = $("#fichaP"), dots = $("#fichaDots");
    const cta = $(".btn", ficha);
    data.forEach(() => dots.appendChild(document.createElement("i")));
    let cur = -1, user = false, swapT;
    const set = (i) => {
      if (i === cur) return;
      const first = cur < 0; cur = i;
      hots.forEach((h, k) => h.classList.toggle("on", k === i));
      $$("i", dots).forEach((d, k) => d.classList.toggle("on", k === i));
      const apply = () => {
        fN.textContent = `PUNTO ${String(i + 1).padStart(2, "0")} / 08`;
        fT.textContent = data[i][0]; fP.textContent = data[i][1];
        if (WHATSAPP_NUMBER) waApply(cta, `Hola, quiero esto en mi casa: ${data[i][0].toLowerCase()}.`);
        else cta.setAttribute("data-wa", `Hola, quiero esto en mi casa: ${data[i][0].toLowerCase()}.`);
        ficha.classList.remove("swap");
      };
      if (first || reduce()) { apply(); return; }
      ficha.classList.add("swap"); clearTimeout(swapT); swapT = setTimeout(apply, 220);
    };
    hots.forEach((h, k) => {
      const act = () => { user = true; set(k); };
      h.addEventListener("mouseenter", act); h.addEventListener("focus", act); h.addEventListener("click", act);
    });
    set(0);

    // dibujo ligado al scroll
    paths.forEach((p) => { p.style.strokeDasharray = "1"; });
    const draw = () => {
      const r = scene.getBoundingClientRect(), vh = window.innerHeight;
      const p = reduce() ? 1 : clamp((vh * .88 - r.top) / (vh * .5));
      paths.forEach((el, i) => { const l = clamp((p * (paths.length + 2) - i) / 2); el.style.strokeDashoffset = (1 - l).toFixed(3); });
      if (p > .75) scene.classList.add("on");
    };
    draw(); onFrame(draw);
    watchVisible(scene);
    setInterval(() => { if (!user && isVis(scene) && scene.classList.contains("on") && !reduce()) set((cur + 1) % data.length); }, 3000);
  });

  /* =========================================================
     HISTORIA: imagen que se abre
     ========================================================= */
  safe(() => {
    const sec = $("#historia"); if (!sec) return;
    const n30 = $("#n30");
    const upd = () => {
      if (reduce()) { sec.style.setProperty("--c", 1); sec.style.setProperty("--t", 1); if (n30) n30.textContent = "1995"; return; }
      const p = progress(sec);
      sec.style.setProperty("--c", ease(clamp(p / .45)).toFixed(3));
      sec.style.setProperty("--t", clamp((p - .45) / .25).toFixed(3));
      if (n30) n30.textContent = String(Math.round(1995 * clamp((p - .45) / .4)));
    };
    upd(); onFrame(upd);
  });

  /* =========================================================
     ODÓMETRO (reutilizable)
     ========================================================= */
  const fmt = (v) => "$" + Number(v).toLocaleString("en-US");
  function odo(el, value, animate = true) {
    const s = fmt(value);
    const digits = s.split("").filter((c) => /\d/.test(c));
    let cols = $$(".odo-col", el);
    if (cols.length !== digits.length || el.dataset.s !== String(s.length)) {
      el.innerHTML = "";
      s.split("").forEach((ch) => {
        if (/\d/.test(ch)) {
          const d = document.createElement("span"); d.className = "odo-d";
          const col = document.createElement("span"); col.className = "odo-col";
          for (let i = 0; i < 10; i++) { const t = document.createElement("span"); t.textContent = i; col.appendChild(t); }
          d.appendChild(col); el.appendChild(d);
        } else { const t = document.createElement("span"); t.textContent = ch; el.appendChild(t); }
      });
      el.dataset.s = String(s.length);
      cols = $$(".odo-col", el);
      cols.forEach((c) => { c.style.setProperty("--n", 0); });
      void el.offsetWidth;
    }
    el.setAttribute("aria-label", value.toLocaleString("en-US") + " pesos");
    if (!animate || reduce()) { cols.forEach((c, i) => { c.style.transition = "none"; c.style.setProperty("--n", digits[i]); }); return; }
    cols.forEach((c) => { c.style.transition = "none"; c.style.setProperty("--n", 0); });
    void el.offsetWidth;
    cols.forEach((c, i) => { c.style.transition = ""; c.style.transitionDelay = `${i * 70}ms`; c.style.setProperty("--n", digits[i]); });
  }

  /* =========================================================
     KITS: explorador, cuenta regresiva, anillo 3D
     ========================================================= */
  safe(() => {
    const ICONS = {
      dvr: '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 12h6M17 12h.01"/>',
      disk: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>',
      power: '<path d="M13 3 6 13h5l-1 8 7-10h-5l1-8Z"/>',
      cam: '<rect x="3" y="8" width="13" height="8" rx="2"/><path d="m16 11 5-3v8l-5-3"/>',
      base: '<path d="M5 4h14M12 4v9M7 20l5-7 5 7"/>',
      tools: '<path d="M14 6a4 4 0 0 0 5 5l-9 9a2 2 0 0 1-3-3l9-9"/><path d="m14 6 2-2"/>',
      cab: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="12" r="2"/>',
      card: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h4M7 14h10"/>',
      batt: '<rect x="3" y="8" width="16" height="9" rx="2"/><path d="M21 11v3M10 10l-2 3h3l-2 3"/>',
      siren: '<path d="M6 18v-5a6 6 0 0 1 12 0v5M4 18h16M12 3v2M4 8l1.5 1M20 8l-1.5 1"/>',
      tamper: '<path d="M5 18h14M8 18v-5l4-6 4 6v5"/>',
      mag: '<rect x="3" y="9" width="7" height="6"/><rect x="14" y="9" width="7" height="6"/>',
      keypad: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M9.5 8h.01M12 8h.01M14.5 8h.01M9.5 12h.01M12 12h.01M14.5 12h.01M9.5 16h.01M12 16h.01M14.5 16h.01"/>',
      pir: '<path d="M12 4a8 8 0 0 1 8 8M12 8a4 4 0 0 1 4 4"/><circle cx="12" cy="12" r="1.5"/>'
    };
    const tabs = $$(".ktab"), panels = $$(".kpanel"), ring = $("#kitRing");
    if (!tabs.length) return;
    const build = (panel) => {
      ring.innerHTML = "";
      const lis = $$(".checks li", panel);
      const N = lis.length, step = 360 / N;
      const r = Math.max(170, 55 / Math.tan(Math.PI / N) + 40);
      ring.style.setProperty("--step", step + "deg"); ring.style.setProperty("--r", r + "px");
      lis.forEach((li, k) => {
        const f = document.createElement("div"); f.className = "fi"; f.style.setProperty("--k", k);
        f.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[li.dataset.ic] || ICONS.tools}</svg><span>${li.textContent}</span>`;
        ring.appendChild(f);
      });
    };
    const activate = (k, focus) => {
      tabs.forEach((t, i) => { t.classList.toggle("is-on", i === k); t.setAttribute("aria-selected", String(i === k)); t.tabIndex = i === k ? 0 : -1; });
      panels.forEach((p, i) => p.classList.toggle("is-on", i === k));
      const p = panels[k];
      $$(".checks li", p).forEach((li, i) => li.style.setProperty("--k", i));
      odo($(".odo", p), Number(p.dataset.price), true);
      build(p);
      if (focus) tabs[k].focus();
    };
    tabs.forEach((t, k) => {
      t.addEventListener("click", () => activate(k));
      t.addEventListener("keydown", (e) => {
        if (["ArrowRight", "ArrowDown"].includes(e.key)) { e.preventDefault(); activate((k + 1) % tabs.length, true); }
        if (["ArrowLeft", "ArrowUp"].includes(e.key)) { e.preventDefault(); activate((k + tabs.length - 1) % tabs.length, true); }
      });
    });
    // odómetros inactivos con su valor final (visibles si no hay JS de panel)
    panels.forEach((p) => odo($(".odo", p), Number(p.dataset.price), false));
    activate(0);
  });

  safe(() => {
    const box = $("#count"), n = $("#countN"), end = $("#countEnd"); if (!box) return;
    const target = new Date("2026-12-31T23:59:59-07:00").getTime();
    const els = {}; $$("b", n).forEach((b) => { els[b.dataset.u] = b; });
    const put = (k, v) => {
      const s = String(v).padStart(2, "0");
      if (els[k].textContent !== s) { els[k].textContent = s; els[k].classList.remove("flip"); void els[k].offsetWidth; if (!reduce()) els[k].classList.add("flip"); }
    };
    const tick = () => {
      const d = target - Date.now();
      if (d <= 0) { n.hidden = true; $(".count-t", box).hidden = true; end.hidden = false; return; }
      put("d", Math.floor(d / 864e5)); put("h", Math.floor(d / 36e5) % 24); put("m", Math.floor(d / 6e4) % 60); put("s", Math.floor(d / 1e3) % 60);
    };
    tick(); setInterval(tick, 1000);
  });

  /* =========================================================
     RENTAS
     ========================================================= */
  safe(() => {
    const seg = $("#seg"); if (!seg) return;
    const btns = $$("button", seg);
    const mes = $("#odoMes"), ins = $("#renIns"), name = $("#renName"), desc = $("#renDesc"), cta = $("#renCta"), svg = $("#renSvg"), beam = $(".beam", svg);
    const sel = (k, anim = true) => {
      const b = btns[k];
      btns.forEach((x, i) => { x.classList.toggle("is-on", i === k); x.setAttribute("aria-checked", String(i === k)); x.tabIndex = i === k ? 0 : -1; });
      seg.style.setProperty("--i", k);
      name.textContent = b.dataset.name; desc.textContent = b.dataset.desc;
      ins.textContent = fmt(Number(b.dataset.ins));
      odo(mes, Number(b.dataset.mes), anim);
      svg.dataset.plan = String(k);
      const txt = `Hola, quiero rentar el plan: ${b.dataset.name} ($${b.dataset.mes}/mes).`;
      if (WHATSAPP_NUMBER) waApply(cta, txt); else cta.setAttribute("data-wa", txt);
      if (anim && beam && !reduce()) { beam.classList.remove("go"); void beam.getBoundingClientRect(); beam.classList.add("go"); }
    };
    btns.forEach((b, k) => {
      b.addEventListener("click", () => sel(k));
      b.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") { e.preventDefault(); sel((k + 1) % 3); btns[(k + 1) % 3].focus(); }
        if (e.key === "ArrowLeft") { e.preventDefault(); sel((k + 2) % 3); btns[(k + 2) % 3].focus(); }
      });
    });
    sel(0, false);
    // al entrar en pantalla, el odómetro rueda una vez
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { odo(mes, Number(btns.find((b) => b.classList.contains("is-on")).dataset.mes), true); io.disconnect(); } }), { threshold: .3 });
      io.observe(seg);
    }
  });

  /* =========================================================
     CATÁLOGO: riel horizontal ligado al scroll vertical
     ========================================================= */
  safe(() => {
    const sec = $("#catalogo"), track = $("#railTrack"), bar = $("#railBar"), view = $("#railView"); if (!sec) return;
    let max = 0, on = false;
    const setup = () => {
      const want = window.innerWidth >= 1024 && !reduce();
      if (want !== on) { on = want; root.classList.toggle("rail-on", on); if (!on) { sec.style.height = ""; track.style.removeProperty("--shift"); } }
      if (!on) { if (bar) bar.style.transform = ""; return; }
      const padL = parseFloat(getComputedStyle(view).paddingLeft) || 0;
      max = Math.max(0, track.scrollWidth + padL - window.innerWidth + 40);
      sec.style.height = `${window.innerHeight + max}px`;
    };
    const upd = () => {
      if (!on) {
        // móvil: la barra sigue el scroll nativo
        const m = view.scrollWidth - view.clientWidth;
        if (bar && m > 0) bar.style.transform = `scaleX(${(.15 + .85 * clamp(view.scrollLeft / m)).toFixed(3)})`;
        return;
      }
      const p = progress(sec);
      track.style.setProperty("--shift", `${(-p * max).toFixed(1)}px`);
      if (bar) bar.style.transform = `scaleX(${(.15 + .85 * p).toFixed(3)})`;
    };
    setup(); upd();
    window.addEventListener("resize", () => { setup(); upd(); });
    window.addEventListener("load", () => { setup(); upd(); });
    setTimeout(() => { setup(); upd(); }, 1500);
    view.addEventListener("scroll", upd, { passive: true });
    onFrame(upd);
  });

  /* =========================================================
     SALA DE CONTROL: monitores generativos + flujo de atención
     ========================================================= */
  safe(() => {
    const wall = $("#wall"); if (!wall) return;
    const mons = $$(".mon", wall).map((c, idx) => {
      const rnd = (() => { let s = (idx + 3) * 9301; return () => (s = (s * 9301 + 49297) % 233280) / 233280; })();
      const walls = Array.from({ length: 5 }, () => [rnd(), rnd(), .1 + rnd() * .3, .1 + rnd() * .3]);
      const wps = [[.12, .15], [.88, .15], [.88, .85], [.12, .85], [.5, .5], [.12, .5]];
      return { c, ctx: c.getContext("2d"), n: c.dataset.n, z: c.dataset.z, walls, wps, u: rnd() * 6, trail: [], alert: 0, W: 0, H: 0, dpr: 1 };
    });
    const size = () => mons.forEach((m) => {
      m.dpr = Math.min(window.devicePixelRatio || 1, 2);
      m.W = m.c.clientWidth; m.H = m.c.clientHeight;
      m.c.width = m.W * m.dpr; m.c.height = m.H * m.dpr; m.ctx.setTransform(m.dpr, 0, 0, m.dpr, 0, 0);
    });
    size(); window.addEventListener("resize", size);
    watchVisible(wall);
    const pos = (m) => {
      const n = m.wps.length, f = m.u % n, i = Math.floor(f), t = f - i, a = m.wps[i], b = m.wps[(i + 1) % n];
      return [lerp(a[0], b[0], t) * m.W, lerp(a[1], b[1], t) * m.H];
    };
    const drawMon = (m, now, dt) => {
      const { ctx, W, H } = m; if (!W) return;
      ctx.fillStyle = "#050507"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(255,255,255,.1)"; ctx.lineWidth = 1;
      ctx.strokeRect(W * .08, H * .1, W * .84, H * .8);
      m.walls.forEach((w) => { ctx.beginPath(); ctx.moveTo(w[0] * W * .84 + W * .08, H * .1); ctx.lineTo(w[0] * W * .84 + W * .08, H * .1 + w[2] * H * 2); ctx.moveTo(W * .08, w[1] * H * .8 + H * .1); ctx.lineTo(W * .08 + w[3] * W * 2, w[1] * H * .8 + H * .1); ctx.stroke(); });
      if (!reduce()) m.u += dt * (m.alert ? .00075 : .0004);
      const [x, y] = pos(m);
      if (!reduce()) { m.trail.push([x, y]); if (m.trail.length > 14) m.trail.shift(); }
      m.trail.forEach((p, i) => { ctx.fillStyle = `rgba(255,70,76,${i / m.trail.length * .5})`; ctx.beginPath(); ctx.arc(p[0], p[1], 2 + i * .12, 0, 6.283); ctx.fill(); });
      ctx.fillStyle = m.alert ? "#ff3b42" : "#E4161E"; ctx.shadowColor = "#E4161E"; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
      // ruido y scanlines
      ctx.fillStyle = "rgba(255,255,255,.05)";
      for (let i = 0; i < 14; i++) ctx.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5);
      ctx.fillStyle = "rgba(0,0,0,.18)";
      for (let yy = 0; yy < H; yy += 3) ctx.fillRect(0, yy, W, 1);
      if (m.alert) {
        const k = .12 + .1 * Math.sin(now / 120);
        ctx.fillStyle = `rgba(228,22,30,${k})`; ctx.fillRect(0, 0, W, H);
        if (Math.floor(now / 350) % 2 === 0) {
          ctx.strokeStyle = "#ff3b42"; ctx.lineWidth = 2; ctx.strokeRect(x - 22, y - 22, 44, 44);
          ctx.fillStyle = "#ff3b42"; ctx.font = "600 9px 'JetBrains Mono',monospace"; ctx.fillText("MOVIMIENTO", Math.min(x - 22, W - 70), Math.max(y - 28, 12));
        }
      }
      ctx.font = "500 9px 'JetBrains Mono',monospace"; ctx.fillStyle = "rgba(255,255,255,.75)";
      ctx.fillText(`CAM 0${m.n} · ${m.z}`, 8, 14);
      const d = new Date(); ctx.fillStyle = "rgba(255,255,255,.5)";
      ctx.fillText([d.getHours(), d.getMinutes(), d.getSeconds()].map((v) => String(v).padStart(2, "0")).join(":"), 8, H - 8);
      if (Math.floor(now / 600) % 2 === 0) { ctx.fillStyle = "#E4161E"; ctx.beginPath(); ctx.arc(W - 38, 11, 3, 0, 6.283); ctx.fill(); }
      ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.fillText("REC", W - 30, 14);
    };
    let last = 0, acc = 0;
    const loop = (now) => {
      const dt = now - last; last = now; acc += dt;
      if (acc >= 41 && isVis(wall) && !document.hidden) { mons.forEach((m) => drawMon(m, now, acc)); acc = 0; }
      requestAnimationFrame(loop);
    };
    if (reduce()) mons.forEach((m) => drawMon(m, 0, 0)); else requestAnimationFrame(loop);

    // flujo de atención
    const steps = $$("#steps li"), bar = $("#flowBar"), term = $("#term"), btn = $("#simBtn");
    const lines = ["Sensor activado", "Señal recibida en monitoreo", "Verificación", "Aviso al cliente", "Patrullaje en camino"];
    let timers = [], running = false;
    const clearT = () => { timers.forEach(clearTimeout); timers = []; };
    const reset = () => { steps.forEach((s) => s.classList.remove("on")); bar.style.transform = "scaleX(0)"; term.textContent = ""; mons.forEach((m) => { m.alert = 0; }); };
    const type = (text, done) => {
      let i = 0;
      const tk = () => { term.textContent += text[i++]; if (i < text.length) timers.push(setTimeout(tk, 22)); else done && done(); };
      tk();
    };
    const sim = () => {
      if (running) return; running = true; clearT(); reset();
      const m = mons[Math.floor(Math.random() * mons.length)]; m.alert = 1;
      lines.forEach((ln, i) => {
        timers.push(setTimeout(() => {
          steps[i].classList.add("on"); bar.style.transform = `scaleX(${(i + 1) / lines.length})`;
          term.textContent += (i ? "\n" : "") + "→ "; type(ln);
        }, 600 + i * 1300));
      });
      timers.push(setTimeout(() => { clearT(); reset(); running = false; }, 600 + lines.length * 1300 + 2600));
    };
    btn.addEventListener("click", sim);
    setInterval(() => { if (isVis(wall) && !running && !reduce()) sim(); }, 9000);
    setTimeout(() => { if (isVis(wall) && !running && !reduce()) sim(); }, 2500);

    // parallax lento del fondo
    const bg = $(".ctl-bg"), sec = $("#monitoreo");
    onFrame(() => { if (bg && !reduce()) { const r = sec.getBoundingClientRect(); bg.style.transform = `translateY(${((r.top + r.height / 2 - window.innerHeight / 2) * -.12).toFixed(1)}px)`; } });
  });

  /* =========================================================
     PROCESO (línea que se dibuja) + FAQ animado
     ========================================================= */
  safe(() => {
    const tl = $("#tl"); if (!tl) return;
    const items = $$(".tl-it", tl);
    const upd = () => {
      const r = tl.getBoundingClientRect(), vh = window.innerHeight, line = vh * .6;
      tl.style.setProperty("--p", clamp((line - r.top) / r.height).toFixed(3));
      items.forEach((it) => { const n = $(".tl-node", it).getBoundingClientRect(); it.classList.toggle("lit", n.top + n.height / 2 < line); });
    };
    upd(); onFrame(upd);
  });

  safe(() => {
    $$(".fq").forEach((d) => {
      const sum = $("summary", d);
      sum.addEventListener("click", (e) => {
        e.preventDefault();
        if (!d.open) {
          // cierra los demás
          $$(".fq.open").forEach((o) => { if (o !== d) { o.classList.remove("open"); setTimeout(() => { if (!o.classList.contains("open")) o.open = false; }, 420); } });
          d.open = true; requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("open")));
        } else {
          d.classList.remove("open"); setTimeout(() => { if (!d.classList.contains("open")) d.open = false; }, 420);
        }
      });
    });
  });

  /* =========================================================
     CONTACTO: formulario → WhatsApp
     ========================================================= */
  safe(() => {
    const form = $("#form"); if (!form) return;
    const f = { nombre: $("#f-nombre"), ciudad: $("#f-ciudad"), interes: $("#f-interes"), msg: $("#f-msg") };
    const note = $("#formNote");
    const check = (el, text) => {
      const box = el.closest(".fld"), err = $(".err", box);
      const bad = !el.value.trim();
      box.classList.toggle("bad", bad); if (err) err.textContent = bad ? text : "";
      return !bad;
    };
    [["nombre", "Escriba su nombre."], ["ciudad", "Elija su ciudad."], ["interes", "Elija qué le interesa."]].forEach(([k, t]) => {
      f[k].addEventListener("blur", () => check(f[k], t));
      f[k].addEventListener("input", () => { if (f[k].closest(".fld").classList.contains("bad")) check(f[k], t); });
      f[k].addEventListener("change", () => check(f[k], t));
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const ok = [check(f.nombre, "Escriba su nombre."), check(f.ciudad, "Elija su ciudad."), check(f.interes, "Elija qué le interesa.")].every(Boolean);
      if (!ok) { const bad = $(".fld.bad input, .fld.bad select", form); if (bad) bad.focus(); return; }
      if (!WHATSAPP_NUMBER) { note.textContent = "El envío por WhatsApp no está disponible por ahora. Llámenos al 638-383-4606."; return; }
      const msg = f.msg.value.trim();
      const text = `Hola, soy ${f.nombre.value.trim()} de ${f.ciudad.value}. Me interesa: ${f.interes.value}.${msg ? " " + msg : ""}`;
      note.textContent = "Abriendo WhatsApp…";
      window.open(waLink(text), "_blank", "noopener");
    });

    // letrero con tilt 3D
    const sign = $("#sign"), img = sign && $("img", sign);
    if (sign && img) {
      sign.addEventListener("pointermove", (e) => { const r = sign.getBoundingClientRect(); img.style.setProperty("--sy", (((e.clientX - r.left) / r.width - .5) * 22).toFixed(1) + "deg"); img.style.setProperty("--sx", ((.5 - (e.clientY - r.top) / r.height) * 18).toFixed(1) + "deg"); });
      sign.addEventListener("pointerleave", () => { img.style.setProperty("--sx", "0deg"); img.style.setProperty("--sy", "0deg"); });
    }
    // palabra gigante con parallax
    const big = $("#bigWord"), sec = $("#contacto");
    onFrame(() => { if (!big || reduce()) return; const r = sec.getBoundingClientRect(); big.style.setProperty("--py", ((r.top + r.height / 2 - window.innerHeight / 2) * -.12).toFixed(1) + "px"); });
  });

  /* =========================================================
     PIE, subir y botón flotante
     ========================================================= */
  safe(() => {
    const w = $("#footWord");
    if (w) onFrame(() => {
      if (reduce()) { w.style.setProperty("--fill", "100%"); return; }
      const r = w.getBoundingClientRect(), p = clamp((window.innerHeight * .98 - r.top) / (window.innerHeight * .45));
      w.style.setProperty("--fill", (p * 100).toFixed(1) + "%");
    });
    const up = $("#toTop"); if (up) up.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduce() ? "auto" : "smooth" }));
    const wa = $("#waFloat");
    if (wa) { setTimeout(() => wa.classList.add("show"), 4000); setTimeout(() => wa.classList.remove("show"), 9500); }
  });

  req();
})();
