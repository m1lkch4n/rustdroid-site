/* RUSTDROID landing interactions + WebGL2 hero scene.
   No dependencies. DPR capped at 1.5, rendering pauses when hidden/offscreen. */

(() => {
  "use strict";

  const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduced = reducedQuery.matches;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------------- WebGL2 hero scene ---------------- */
  const canvas = document.getElementById("scene");
  const hero = canvas ? canvas.closest(".hero") : null;

  const VERT = `#version 300 es
  in vec2 a_pos;
  void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

  const FRAG = `#version 300 es
  precision highp float;
  out vec4 outColor;
  uniform vec2 u_res;
  uniform float u_time;
  uniform vec2 u_ptr;
  uniform float u_reduced;

  #define TAU 6.28318530718

  vec2 rot(vec2 p, float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c) * p;
  }

  float hash(float n) { return fract(sin(n * 127.1) * 43758.5453123); }

  float lineMask(float d, float w) { return 1.0 - smoothstep(0.0, w, d); }

  void main() {
    vec2 res = u_res;
    vec2 p = (gl_FragCoord.xy - 0.5 * res) / min(res.x, res.y);
    float t = u_time * (1.0 - u_reduced);
    vec2 ptr = u_ptr * (1.0 - u_reduced);

    vec3 col = vec3(0.031, 0.035, 0.047); // #08090C

    // warm / cool atmosphere
    vec2 warmPos = vec2(-0.42, 0.02) + ptr * 0.04;
    float warm = exp(-length(p - warmPos) * 2.4);
    col += vec3(1.0, 0.36, 0.12) * warm * 0.075;

    vec2 coolPos = vec2(0.46, -0.22) + ptr * 0.02;
    float cool = exp(-length(p - coolPos) * 2.0);
    col += vec3(0.16, 0.34, 0.45) * cool * 0.10;

    // viewport shape: portrait / mobile viewports get a re-centred scene
    float aspect = res.x / res.y;
    float portrait = 1.0 - smoothstep(0.62, 0.9, aspect);

    // perspective floor grid
    float horizon = mix(-0.06, -0.34, portrait) + ptr.y * 0.02;
    if (p.y < horizon) {
      float d = horizon - p.y;
      float z = 0.42 / d;
      float wx = p.x * z * 1.6;
      float wz = z * 1.2 + t * 0.5;
      vec2 g = abs(fract(vec2(wx, wz)) - 0.5);
      vec2 w = fwidth(vec2(wx, wz)) * 1.2;
      float lines = max(lineMask(g.x, w.x), lineMask(g.y, w.y));
      float fade = smoothstep(0.0, 0.25, d) * (1.0 - smoothstep(1.2, 3.4, z));
      vec3 gridCol = mix(vec3(1.0, 0.45, 0.2), vec3(0.45, 0.6, 0.72), smoothstep(-0.5, 0.5, p.x));
      col += gridCol * lines * fade * 0.16;
    }

    // orbit system with comets
    vec2 c = mix(vec2(0.30, 0.0), vec2(0.03, -0.20), portrait) + ptr * 0.03;
    vec2 q = (p - c) * mix(1.0, 1.3, portrait);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float a = 0.5 + fi * 0.16;
      vec2 rq = rot(q, a);
      float rx = 0.30 + fi * 0.13;
      float ry = 0.105 + fi * 0.055;
      vec2 e = rq / vec2(rx, ry);
      float el = length(e);
      float ring = lineMask(abs(el - 1.0) * min(rx, ry), 0.0018);
      float tilt = smoothstep(0.2, 1.0, el);
      col += mix(vec3(1.0, 0.42, 0.16), vec3(0.5, 0.6, 0.7), 0.45) * ring * 0.20 * tilt;

      // comet along the ellipse
      float ang = t * (0.22 + fi * 0.07) + fi * 2.1;
      vec2 cp = vec2(cos(ang) * rx, sin(ang) * ry);
      float cd = length(rq - cp);
      float comet = 0.0016 / (0.0006 + cd * cd);
      float tail = 0.0006 / (0.004 + cd * cd * 2.5);
      col += vec3(1.0, 0.55, 0.25) * comet * 0.5;
      col += vec3(1.0, 0.75, 0.5) * tail * 0.25;

      // orbit ticks
      float tickAng = atan(rq.y / ry, rq.x / rx);
      float tick = step(0.965, fract(tickAng / TAU * 24.0 + fi * 0.3));
      col += vec3(0.7) * tick * lineMask(abs(el - 1.0) * min(rx, ry), 0.0012) * 0.25;
    }

    // steel gear, slowly counter-rotating against the orbits
    vec2 gp = q;
    float r = length(gp);
    float ang = atan(gp.y, gp.x);
    float teeth = abs(fract(ang / TAU * 20.0 + t * 0.015) - 0.5) * 2.0;
    float outer = 0.175 + smoothstep(0.55, 0.85, teeth) * 0.022;
    float rim = lineMask(abs(r - outer), 0.0028);
    float inner = lineMask(abs(r - 0.135), 0.0018);
    float hub = lineMask(abs(r - 0.055), 0.0022);

    // spokes
    float spAngle = fract(ang / TAU * 6.0 - t * 0.02);
    float spokes = lineMask(abs(spAngle - 0.5) * r * TAU / 6.0, 0.0035) *
                   smoothstep(0.055, 0.07, r) * (1.0 - smoothstep(0.13, 0.135, r));

    vec3 steel = mix(vec3(0.36, 0.39, 0.45), vec3(0.82, 0.84, 0.88), smoothstep(-0.05, 0.12, gp.y));
    steel = mix(steel, vec3(1.0, 0.45, 0.2), warm * 0.55);
    col += steel * (rim * 0.9 + inner * 0.5 + hub * 0.55 + spokes * 0.4);

    // radial ticks outside the gear
    float rt = step(0.94, fract(ang / TAU * 48.0 + t * 0.01));
    col += vec3(0.85, 0.5, 0.28) * rt * lineMask(abs(r - 0.235), 0.0012) * 0.35;

    // drifting particles above the horizon
    for (int i = 0; i < 12; i++) {
      float fi = float(i);
      vec2 sp = vec2(hash(fi + 1.3) - 0.5, hash(fi + 8.7) * 0.62 - 0.12);
      sp.y += sin(t * 0.3 + fi) * 0.012;
      sp.x += ptr.x * (0.01 + hash(fi) * 0.03);
      float pd = length(p - sp);
      float tw = 0.5 + 0.5 * sin(t * 1.3 + fi * 2.4);
      col += mix(vec3(1.0, 0.6, 0.3), vec3(0.6, 0.7, 0.8), hash(fi + 3.0)) * (0.00006 / (pd * pd + 0.00004)) * tw * 0.35;
    }

    // vignette + subtle grain
    float vig = smoothstep(1.25, 0.25, length(p * vec2(0.72, 1.0)));
    col *= mix(0.55, 1.0, vig);
    float g = hash(dot(gl_FragCoord.xy + floor(t * 24.0), vec2(12.9898, 78.233)));
    col += (g - 0.5) * 0.018;

    outColor = vec4(col, 1.0);
  }`;

  const glCtx = (() => {
    try {
      return canvas ? canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" }) : null;
    } catch (e) { return null; }
  })();

  let glState = null;

  function initGL(gl) {
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn("Shader:", gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("Program:", gl.getProgramInfoLog(prog));
      return null;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    return {
      gl, prog,
      uRes: gl.getUniformLocation(prog, "u_res"),
      uTime: gl.getUniformLocation(prog, "u_time"),
      uPtr: gl.getUniformLocation(prog, "u_ptr"),
      uReduced: gl.getUniformLocation(prog, "u_reduced"),
      w: 1, h: 1, dpr: 1,
    };
  }

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let raf = 0;
  let running = false;
  let visible = true;
  let inView = true;
  const start = performance.now();

  function resize() {
    if (!glState) return;
    const dpr = clamp(window.devicePixelRatio || 1, 1, 1.5);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (w === glState.w && h === glState.h && dpr === glState.dpr) return;
    glState.w = w; glState.h = h; glState.dpr = dpr;
    canvas.width = w;
    canvas.height = h;
    glState.gl.viewport(0, 0, w, h);
  }

  function frame(now) {
    if (!glState) return;
    const gl = glState.gl;
    pointer.x = lerp(pointer.x, pointer.tx, 0.06);
    pointer.y = lerp(pointer.y, pointer.ty, 0.06);
    const t = (now - start) / 1000;
    gl.uniform2f(glState.uRes, glState.w, glState.h);
    gl.uniform1f(glState.uTime, reduced ? 6.0 : t);
    gl.uniform2f(glState.uPtr, pointer.x, pointer.y);
    gl.uniform1f(glState.uReduced, reduced ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!reduced) raf = requestAnimationFrame(frame);
  }

  function updateLoop() {
    const shouldRun = glState && !reduced && visible && inView;
    if (shouldRun && !running) {
      running = true;
      raf = requestAnimationFrame(frame);
    } else if (!shouldRun && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  }

  if (glCtx) {
    glState = initGL(glCtx);
  }
  if (glState) {
    resize();
    frame(performance.now());
    updateLoop();

    window.addEventListener("resize", () => { resize(); if (reduced) frame(performance.now()); }, { passive: true });

    hero?.addEventListener("pointermove", (e) => {
      if (reduced) return;
      const r = hero.getBoundingClientRect();
      pointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.ty = -(((e.clientY - r.top) / r.height) * 2 - 1);
    }, { passive: true });
    hero?.addEventListener("pointerleave", () => { pointer.tx = 0; pointer.ty = 0; });

    document.addEventListener("visibilitychange", () => {
      visible = !document.hidden;
      updateLoop();
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        inView = entries[0].isIntersecting;
        updateLoop();
      }, { threshold: 0 }).observe(hero || canvas);
    }
    reducedQuery.addEventListener?.("change", (e) => {
      reduced = e.matches;
      updateLoop();
      frame(performance.now());
    });
  } else if (hero) {
    // Static fallback: no WebGL2 available.
    hero.classList.add("no-webgl");
    hero.style.backgroundImage =
      "radial-gradient(60% 60% at 18% 20%, rgba(255,91,31,.14), transparent 70%)," +
      "radial-gradient(50% 50% at 80% 70%, rgba(58,111,140,.14), transparent 70%)," +
      "linear-gradient(180deg, #08090C 0%, #0B0D12 60%, #08090C 100%)";
    hero.style.backgroundRepeat = "no-repeat";
    if (canvas) canvas.style.display = "none";
  }

  /* ---------------- Marquee: duplicate for a seamless loop ---------------- */
  const track = document.getElementById("marqueeTrack");
  if (track) {
    const original = track.innerHTML;
    track.innerHTML = original + original;
  }

  /* ---------------- Mobile menu ---------------- */
  const menuToggle = document.getElementById("menuToggle");
  const mobileMenu = document.getElementById("mobileMenu");
  const setMenu = (open) => {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mobileMenu.hidden = !open;
  };
  menuToggle?.addEventListener("click", () => {
    setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
  });
  mobileMenu?.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  window.addEventListener("resize", () => {
    if (window.innerWidth > 1080) setMenu(false);
  }, { passive: true });

  /* ---------------- Screens tabs ---------------- */
  const tabs = Array.from(document.querySelectorAll(".tab"));
  const panels = Array.from(document.querySelectorAll(".screen-panel"));

  function selectTab(tab, focus) {
    const id = tab.dataset.screen;
    tabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
      t.tabIndex = active ? 0 : -1;
    });
    panels.forEach((p) => {
      const active = p.dataset.screen === id;
      p.classList.toggle("is-active", active);
      p.hidden = !active;
      if (active) {
        const img = p.querySelector("img[loading='lazy']");
        if (img) img.loading = "eager";
      }
    });
    if (focus) tab.focus();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => selectTab(tab, false));
    tab.addEventListener("keydown", (e) => {
      let next = null;
      if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
      else if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === "Home") next = tabs[0];
      else if (e.key === "End") next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); selectTab(next, true); }
    });
  });

  /* ---------------- Lightbox ---------------- */
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightboxImg");
  const lbCap = document.getElementById("lightboxCap");
  const lbClose = document.getElementById("lightboxClose");
  let lbReturn = null;

  function openLightbox(btn) {
    if (!lb || !lbImg) return;
    const img = btn.querySelector("img");
    lbImg.src = btn.dataset.lightbox;
    lbImg.alt = img ? img.alt : "";
    lbCap.textContent = btn.dataset.caption || "";
    lb.hidden = false;
    document.body.classList.add("lb-open");
    lbReturn = btn;
    lbClose?.focus();
  }
  function closeLightbox() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    lbImg.src = "";
    document.body.classList.remove("lb-open");
    lbReturn?.focus();
  }
  document.querySelectorAll(".screen-open").forEach((btn) => {
    btn.addEventListener("click", () => openLightbox(btn));
  });
  lbClose?.addEventListener("click", closeLightbox);
  lb?.addEventListener("click", (e) => { if (e.target === lb) closeLightbox(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeLightbox(); setMenu(false); }
  });

  /* ---------------- Scroll reveal ---------------- */
  const reveals = document.querySelectorAll(".reveal");
  if (reduced || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach((el) => io.observe(el));
  }

  /* ---------------- Magnetic buttons ---------------- */
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (finePointer && !reduced) {
    document.querySelectorAll("[data-magnetic]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) / (r.width / 2);
        const y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
        el.style.transform = `translate(${(x * 4).toFixed(1)}px, ${(y * 3).toFixed(1)}px)`;
      }, { passive: true });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });
  }

  /* ---------------- Scroll progress ---------------- */
  const bar = document.getElementById("progressBar");
  if (bar) {
    let queued = false;
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      bar.style.transform = `scaleX(${clamp(p, 0, 1).toFixed(4)})`;
      queued = false;
    };
    window.addEventListener("scroll", () => {
      if (!queued) { queued = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------------- Year ---------------- */
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
