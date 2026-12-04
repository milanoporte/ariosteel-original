(function () {
  "use strict";

  if (location.search.indexOf("flat") > -1) {
    document.documentElement.classList.add("flat");
  }

  /* demo helper: /?to=catalog jumps straight to a section */
  var jumpTo = new URLSearchParams(location.search).get("to");
  if (jumpTo) {
    window.addEventListener("load", function () {
      var target = document.getElementById(jumpTo) || document.querySelector("." + jumpTo);
      if (!target) return;
      document.documentElement.style.scrollBehavior = "auto";
      var extra = parseInt(new URLSearchParams(location.search).get("y") || "0", 10);
      window.scrollTo(0, target.getBoundingClientRect().top + window.scrollY + extra);
    });
  }

  if (location.search.indexOf("diag") > -1) {
    window.addEventListener("load", function () {
      setTimeout(function () {
        var q = function (sel) {
          var el = document.querySelector(sel);
          if (!el) return null;
          var r = el.getBoundingClientRect();
          var cs = getComputedStyle(el);
          return {
            x: Math.round(r.x), y: Math.round(r.y),
            w: Math.round(r.width), h: Math.round(r.height),
            op: cs.opacity, disp: cs.display, vis: cs.visibility, pos: cs.position
          };
        };
        document.title = JSON.stringify({
          iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth,
          sh: document.body.scrollHeight, y: Math.round(window.scrollY),
          head: q(".site-head"), hero: q(".hero"), h1: q(".hero__title"), main: q("main"),
          cat: q("#catalog"), proj: q("#projects")
        });
      }, 300);
    });
  }

  var head = document.getElementById("siteHead");
  var progressBar = document.querySelector(".scroll-progress span");
  var hero = document.querySelector(".hero");
  var heroMedia = document.querySelector(".hero__media");
  var heroPan = document.querySelector(".hero__pan");
  var heroImg = document.querySelector(".hero__media img");
  var cinema = document.querySelector(".cinema");
  var frames = cinema ? [].slice.call(cinema.querySelectorAll(".cinema__frame")) : [];
  var cinemaTitle = cinema ? cinema.querySelector(".cinema__title") : null;
  var cinemaSub = cinema ? cinema.querySelector(".cinema__sub") : null;
  var cinemaNum = cinema ? cinema.querySelector(".cinema__num") : null;
  var cinemaTicks = cinema ? [].slice.call(cinema.querySelectorAll(".cinema__tick")) : [];
  var faDigits = ["۰۱", "۰۲", "۰۳", "۰۴", "۰۵", "۰۶", "۰۷", "۰۸"];
  var cinemaIdx = -1;
  var ticking = false;

  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* Persian digits helper */
  var faNum = function (n) {
    return String(n).replace(/[0-9]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹"[+d]; });
  };

  /* measure how far the panorama can travel before its edges show */
  function setHeroPan() {
    if (!heroPan || !heroImg) return;
    var clip = heroPan.clientWidth;
    var box = heroImg.offsetWidth || clip * 1.8;
    if (!clip || !box) return;
    var travel = Math.max(0, box - clip - 4);
    heroPan.style.setProperty("--pan", travel.toFixed(1) + "px");
  }
  setHeroPan();
  if (heroImg) {
    if (!heroImg.complete) heroImg.addEventListener("load", setHeroPan);
  }
  window.addEventListener("resize", setHeroPan);
  window.addEventListener("load", setHeroPan);

  function renderScroll() {
    ticking = false;
    var y = window.scrollY;

    if (progressBar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progressBar.style.transform = "scaleX(" + (max > 0 ? clamp(y / max, 0, 1) : 0) + ")";
    }

    if (hero && heroMedia && y < window.innerHeight * 1.4) {
      heroMedia.style.transform = "translate3d(0," + Math.min(y * 0.10, 60).toFixed(1) + "px,0)";
      hero.style.setProperty("--hero-fade", clamp(1 - y / (window.innerHeight * 1.05), 0, 1).toFixed(3));
    }

    if (!frames.length) return;

    var rect = cinema.getBoundingClientRect();
    var total = cinema.offsetHeight - window.innerHeight;
    var p = clamp(-rect.top / total, 0, 1);
    var t = p * (frames.length - 1);

    for (var i = 0; i < frames.length; i++) {
      var o;
      if (i === 0) {
        o = 1;
      } else {
        var startAt = (i - 1) + 0.80;
        o = clamp((t - startAt) / 0.20, 0, 1);
      }
      frames[i].style.opacity = o.toFixed(3);
      frames[i].style.transform = "scale(" + (1 + 0.055 * (1 - o)).toFixed(4) + ")";
      frames[i].style.zIndex = String(i + 1);
    }

    var idx = Math.min(frames.length - 1, Math.floor(t + 0.12));
    if (idx !== cinemaIdx) {
      cinemaIdx = idx;
      var f = frames[idx];
      if (cinemaTitle) {
        cinemaTitle.textContent = f.dataset.title;
        cinemaSub.textContent = f.dataset.sub;
        [].forEach.call([cinemaTitle, cinemaSub], function (el) {
          el.classList.remove("is-in");
          void el.offsetWidth;
          el.classList.add("is-in");
        });
      }
      if (cinemaNum) cinemaNum.textContent = faDigits[idx] || String(idx + 1);
      cinemaTicks.forEach(function (tick, j) { tick.classList.toggle("is-on", j <= idx); });
    }
  }

  function requestRender() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(renderScroll);
    }
  }

  var onScroll = function () {
    if (head) head.classList.toggle("is-stuck", window.scrollY > 8);
    document.body.classList.toggle("is-scrolled", window.scrollY > 520);
    requestRender();
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", requestRender);

  /* pointer parallax on the active cinema frame (desktop only) */
  if (cinema && window.matchMedia("(hover: hover)").matches) {
    var stage = cinema.querySelector(".cinema__stage");
    stage.addEventListener("pointermove", function (e) {
      var r = stage.getBoundingClientRect();
      var dx = (e.clientX / r.width - 0.5) * 14;
      var dy = (e.clientY / r.height - 0.5) * 10;
      frames.forEach(function (f) {
        if (parseFloat(f.style.opacity || 0) > 0.2) {
          f.style.setProperty("--mx", dx.toFixed(1) + "px");
          f.style.setProperty("--my", dy.toFixed(1) + "px");
        }
      });
    });
  }

  /* mobile menu */
  var burger = document.querySelector(".burger");
  var nav = document.querySelector(".nav");
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        nav.classList.remove("is-open");
        burger.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* infinite marquee: duplicate the row once */
  var track = document.getElementById("marqueeTrack");
  if (track) {
    track.innerHTML += track.innerHTML;
  }

  /* product tabs */
  var tabs = document.querySelectorAll(".tab");
  var panels = document.querySelectorAll(".panel");
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      tabs.forEach(function (t) { t.classList.remove("is-active"); });
      panels.forEach(function (p) { p.classList.remove("is-active"); });
      tab.classList.add("is-active");
      var panel = document.querySelector('[data-panel="' + tab.dataset.tab + '"]');
      if (panel) panel.classList.add("is-active");
    });
  });

  /* reveal on scroll */
  var revealTargets = document.querySelectorAll(
    ".section-head, .cap, .fact, .step, .row, .catalog__aside, .catalog__panel, .why__media, .why__body, .contact__body, .form, .clients__inner, .stats__grid, .standards, .cinema__body"
  );

  revealTargets.forEach(function (el) {
    el.classList.add("reveal");
    var siblings = el.parentElement ? el.parentElement.children : [];
    var i = Array.prototype.indexOf.call(siblings, el);
    el.style.setProperty("--d", Math.min(i, 5) * 60 + "ms");
  });

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealTargets.forEach(function (el) { io.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add("in"); });
  }

  /* hero embers: slow floating warm particles */
  (function () {
    var canvas = document.querySelector(".hero__embers");
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      canvas.style.display = "none";
      return;
    }

    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var W = 0, H = 0, particles = [], raf = 0, visible = true;

    function size() {
      var r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function seed() {
      particles = [];
      var count = W < 760 ? 20 : 34;
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * W,
          y: Math.random() * H,
          r: 1.1 + Math.random() * 2.1,
          vy: -(0.16 + Math.random() * 0.42),
          vx: (Math.random() - 0.5) * 0.18,
          a: 0.18 + Math.random() * 0.5,
          ph: Math.random() * Math.PI * 2,
          warm: Math.random() > 0.35
        });
      }
    }

    function tick(t) {
      raf = 0;
      if (!visible) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.y += p.vy;
        p.x += p.vx + Math.sin(t / 2600 + p.ph) * 0.22;
        if (p.y < -12) { p.y = H + 8; p.x = Math.random() * W; }
        if (p.x < -12) p.x = W + 8;
        if (p.x > W + 12) p.x = -8;

        var flick = 0.55 + 0.45 * Math.sin(t / 900 + p.ph * 3);
        var core = p.warm
          ? "255, 155, 95"
          : "232, 70, 58";
        // soft halo + sharp core
        ctx.beginPath();
        ctx.fillStyle = "rgba(" + core + ", " + (p.a * flick * 0.18).toFixed(3) + ")";
        ctx.arc(p.x, p.y, p.r * 3.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.fillStyle = "rgba(" + core + ", " + (p.a * flick).toFixed(3) + ")";
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    }

    size();
    seed();
    raf = requestAnimationFrame(tick);

    window.addEventListener("resize", function () {
      size();
      seed();
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(tick);
      }, { threshold: 0 }).observe(canvas);
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { visible = false; }
      else if (!raf) { visible = true; raf = requestAnimationFrame(tick); }
    });
  })();

  /* demo form */
  var form = document.getElementById("rfqForm");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = form.querySelector('button[type="submit"]');
      var old = btn.textContent;
      btn.textContent = "ارسال شد — در نسخهٔ نهایی به CRM متصل می‌شود";
      btn.disabled = true;
      btn.style.opacity = "0.8";
      setTimeout(function () {
        btn.textContent = old;
        btn.disabled = false;
        btn.style.opacity = "";
        form.reset();
      }, 3200);
    });
  }

  /* file input label */
  var fileInput = document.querySelector('.upload input[type="file"]');
  if (fileInput) {
    fileInput.addEventListener("change", function () {
      var label = document.querySelector(".upload span:nth-of-type(2)");
      if (fileInput.files.length && label) {
        label.firstChild.textContent = fileInput.files[0].name + " ";
      }
    });
  }

  /* ── animated counters ─────────────────────────────────── */
  var counters = [].slice.call(document.querySelectorAll("[data-count]"));
  function runCounter(el) {
    var target = parseInt(el.getAttribute("data-count"), 10) || 0;
    var pre = el.getAttribute("data-prefix") || "";
    var suf = el.getAttribute("data-suffix") || "";
    var dur = 1250, t0 = 0;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + faNum(Math.round(target * eased)) + suf;
      if (p < 1) requestAnimationFrame(step);
    }
    el.classList.add("is-counting");
    requestAnimationFrame(step);
  }
  if (counters.length) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      counters.forEach(function (el) {
        el.textContent = (el.getAttribute("data-prefix") || "") +
          faNum(parseInt(el.getAttribute("data-count"), 10) || 0) +
          (el.getAttribute("data-suffix") || "");
      });
    } else {
      var cio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            runCounter(entry.target);
            cio.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });
      counters.forEach(function (el) { cio.observe(el); });
    }
  }

  /* ── catalog flipbook modal ────────────────────────────── */
  var modal = document.getElementById("catalogModal");
  if (modal) {
    var flip = document.getElementById("flip");
    var lastFocus = null;
    var openModal = function (e) {
      if (e) e.preventDefault();
      lastFocus = document.activeElement;
      modal.hidden = false;
      document.body.style.overflow = "hidden";
      if (flip) flip.scrollLeft = 0;
      var closeBtn = modal.querySelector(".modal__close");
      if (closeBtn) closeBtn.focus();
    };
    var closeModal = function () {
      modal.hidden = true;
      document.body.style.overflow = "";
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };
    [].forEach.call(document.querySelectorAll("[data-catalog]"), function (btn) {
      btn.addEventListener("click", openModal);
    });
    [].forEach.call(modal.querySelectorAll("[data-close]"), function (el) {
      el.addEventListener("click", closeModal);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.hidden) closeModal();
      if (modal.hidden || !flip) return;
      if (e.key === "ArrowLeft") flip.scrollLeft -= flip.clientWidth * 0.8;
      if (e.key === "ArrowRight") flip.scrollLeft += flip.clientWidth * 0.8;
    });
  }

  /* ── project year filter ───────────────────────────────── */
  var yearbar = document.querySelector(".yearbar");
  var projGrid = document.getElementById("projGrid");
  if (yearbar && projGrid) {
    var cards = [].slice.call(projGrid.querySelectorAll(".proj"));
    yearbar.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-year]");
      if (!btn) return;
      [].forEach.call(yearbar.querySelectorAll("button"), function (b) {
        b.classList.toggle("is-on", b === btn);
      });
      var y = btn.getAttribute("data-year");
      cards.forEach(function (c) {
        var match = y === "all" || c.getAttribute("data-year") === y;
        if (match) {
          c.hidden = false;
          c.classList.remove("reveal", "in");
          void c.offsetWidth;
          c.classList.add("in");
        } else {
          c.hidden = true;
        }
      });
    });
  }

  /* ── product subnav scroll-spy ─────────────────────────── */
  var subnav = document.getElementById("subnav");
  var groups = [].slice.call(document.querySelectorAll(".pgroup"));
  if (subnav && groups.length && "IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        [].forEach.call(subnav.querySelectorAll("a"), function (a) {
          a.classList.toggle("is-current", a.getAttribute("href") === "#" + id);
        });
      });
    }, { rootMargin: "-30% 0px -55% 0px", threshold: 0 });
    groups.forEach(function (g) { spy.observe(g); });
  }

  /* ── seamless brand strip ──────────────────────────────── */
  var brandTrack = document.getElementById("brandTrack");
  if (brandTrack) brandTrack.innerHTML += brandTrack.innerHTML;

  /* ── reveal: clip-mask titles ──────────────────────────────
     NOTE: an element clipped by its own clip-path reports an empty
     intersection rect, so we observe an unclipped host instead. */
  var maskSelf = [].slice.call(document.querySelectorAll(".offices, .proj-grid, .metrics"));
  var maskChild = [].slice.call(document.querySelectorAll(".section-head h2, .pgroup__head h2, .timeline"));
  var maskHosts = new WeakMap();

  function observeMask(el, host) {
    el.classList.add("reveal--mask");
    var list = maskHosts.get(host);
    if (!list) { list = []; maskHosts.set(host, list); }
    list.push(el);
  }
  maskSelf.forEach(function (el) { observeMask(el, el); });
  maskChild.forEach(function (el) { observeMask(el, el.parentElement || el); });

  if (maskSelf.length || maskChild.length) {
    if ("IntersectionObserver" in window) {
      var mio = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var targets = maskHosts.get(en.target) || [];
          targets.forEach(function (t) { t.classList.add("in"); });
          if (!targets.length) en.target.classList.add("in");
          obs.unobserve(en.target);
        });
      }, { threshold: 0.02, rootMargin: "0px 0px -40px 0px" });
      maskSelf.forEach(function (el) { mio.observe(el); });
      maskChild.forEach(function (el) { mio.observe(el.parentElement || el); });
    } else {
      maskSelf.concat(maskChild).forEach(function (el) { el.classList.add("in"); });
    }
  }
})();