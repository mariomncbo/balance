// Balance, opción C. Un solo reloj (gsap.ticker) y un solo driver: el «descuadre» de la moneda.
// d = 1: las mitades como en el logo (desplazadas y separadas). d = 0: moneda entera, cuadrada.
(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;
  const { gsap, ScrollTrigger } = window;
  const curtain = document.querySelector('.curtain');
  const cT = curtain?.querySelector('.c-t');
  const cB = curtain?.querySelector('.c-b');

  // Sin GSAP (CDN caído) la página sigue completa y estática.
  if (!gsap || !ScrollTrigger) { root.classList.remove('curtain-in'); return; }
  gsap.registerPlugin(ScrollTrigger);

  // ---------- Cortina: dos mitades que cierran (y cuadran) y se abren en la página nueva ----------
  const OFF = 9; // desplazamiento horizontal de la mitad verde, en %, como en el logo
  const hideCurtain = () => {
    gsap.set(cT, { yPercent: -101, xPercent: 0 });
    gsap.set(cB, { yPercent: 101, xPercent: OFF });
    gsap.set(curtain, { visibility: 'visible' });
    root.classList.remove('curtain-in');
  };
  if (root.classList.contains('curtain-in')) {
    try { sessionStorage.removeItem('bx-curtain'); } catch {}
    gsap.set(cT, { yPercent: 0, xPercent: 0 });
    gsap.set(cB, { yPercent: 0, xPercent: 0 });
    gsap.set(curtain, { visibility: 'visible' });
    root.classList.remove('curtain-in');
    gsap.timeline({ delay: 0.08 })
      .to(cB, { xPercent: OFF, duration: 0.35, ease: 'power3.inOut' })
      .to(cT, { yPercent: -101, duration: 0.8, ease: 'expo.inOut' }, '<0.12')
      .to(cB, { yPercent: 101, duration: 0.8, ease: 'expo.inOut' }, '<');
  } else {
    hideCurtain();
  }
  addEventListener('pageshow', (e) => { if (e.persisted) hideCurtain(); });

  if (!reduced) {
    document.addEventListener('click', (e) => {
      const a = e.target.closest?.('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith('/app')) return; // la app web va sin cortina
      const samePage = url.pathname === location.pathname || (url.pathname.replace(/index\.html$/, '') === location.pathname.replace(/index\.html$/, ''));
      if (samePage && url.hash) {
        e.preventDefault();
        const el = document.querySelector(url.hash);
        if (el) { lenis ? lenis.scrollTo(el, { offset: -8 }) : el.scrollIntoView(); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
        return;
      }
      if (samePage) return;
      e.preventDefault();
      try { sessionStorage.setItem('bx-curtain', '1'); } catch {}
      gsap.timeline({ onComplete: () => { location.href = url.href; } })
        .set(cT, { yPercent: -101, xPercent: 0 })
        .set(cB, { yPercent: 101, xPercent: OFF })
        .to(cT, { yPercent: 0, duration: 0.7, ease: 'expo.inOut' })
        .to(cB, { yPercent: 0, duration: 0.7, ease: 'expo.inOut' }, '<')
        .to(cB, { xPercent: 0, duration: 0.3, ease: 'power3.out' }, '>-0.12');
    });
  }

  // ---------- Scroll suave ----------
  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.11 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // ---------- Entrada idle: reloj lento y puntero con retardo ----------
  const idle = { t: 0, x: 0 };
  if (!reduced) {
    const aim = { x: 0 };
    if (touch) {
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => { aim.x = gsap.utils.clamp(-0.5, 0.5, s.getVelocity() / 4000); } });
    } else {
      addEventListener('pointermove', (e) => { aim.x = e.clientX / innerWidth - 0.5; }, { passive: true });
    }
    gsap.ticker.add((t) => {
      const r = gsap.ticker.deltaRatio();
      if (touch) aim.x *= Math.pow(0.92, r);
      idle.t = t;
      idle.x += (aim.x - idle.x) * (1 - Math.pow(0.94, r));
    });
  }

  // ---------- Driver: cada moneda tiene su descuadre d (0..1) ----------
  const ease = gsap.parseEase('power2.inOut');
  const coins = [...document.querySelectorAll('[data-coin]')].map((el) => ({
    el,
    kind: el.dataset.coin,
    t: el.querySelector('[data-half="t"]'),
    b: el.querySelector('[data-half="b"]'),
    d: 1,
    w: el.offsetWidth,
    on: false,
  }));
  const measure = () => coins.forEach((c) => { c.w = c.el.offsetWidth; });
  ScrollTrigger.addEventListener('refreshInit', measure);

  // d = 1 → posición del logo (las mitades llevan ya el desplazamiento en CSS). d = 0 → cuadrada.
  const apply = (c) => {
    const W = c.w;
    const k = ease(1 - c.d); // 0 → 1 a medida que cuadra
    const o = W * 0.1268;
    const g = W * 0.0888;
    // Platillos de una balanza: se mecen en sentidos opuestos y se inclinan hacia el puntero.
    const free = reduced ? 0 : (1 - k * 0.85);
    const sway = idle.x * 0.05 * W * free; // solo el puntero: el titular no se mueve solo
    if (c.kind === 'end') {
      // La moneda del pie llega ya casi cuadrada: el último tramo lo hace el scroll.
      gsap.set(c.t, { x: -o * 0.5 * c.d + sway, y: -g * 0.5 * c.d });
      gsap.set(c.b, { x: o * 0.5 * c.d - sway, y: g * 0.5 * c.d });
      return;
    }
    gsap.set(c.t, { x: (o / 2) * k + sway, y: (g / 2) * k });
    if (c.b) gsap.set(c.b, { x: -(o / 2) * k - sway, y: -(g / 2) * k });
  };

  coins.forEach((c) => {
    if (c.kind === 'hero') {
      gsap.set([c.t, c.b], { x: 0, y: 0 });
      if (!reduced) {
        ScrollTrigger.create({
          trigger: '.hero', start: 'top top', end: 'bottom bottom',
          onUpdate: (s) => { c.d = 1 - gsap.utils.clamp(0, 1, s.progress / 0.82); if (c.ready) apply(c); },
          onToggle: (s) => { c.on = s.isActive; },
          onLeave: () => { c.d = 0; if (c.ready) apply(c); },
        });
        c.on = true;
        // Entrada: las mitades llegan desde lados opuestos y se quedan como en el logo.
        gsap.from(c.t, { xPercent: -8, duration: 1.3, ease: 'expo.out' });
        gsap.from(c.b, { xPercent: 8, duration: 1.3, ease: 'expo.out', onComplete: () => { c.ready = true; } });
      }
    } else if (c.kind === 'end') {
      c.d = reduced ? 0 : 1;
      if (!reduced) {
        ScrollTrigger.create({
          trigger: c.el, start: 'top 95%', end: 'center 55%',
          onUpdate: (s) => { c.d = 1 - s.progress; apply(c); },
          onToggle: (s) => { c.on = s.isActive; },
          onLeave: () => { c.d = 0; apply(c); },
        });
      }
      c.ready = true;
      apply(c);
    } else if (c.kind === 'lost') {
      c.on = !reduced;
      c.ready = true;
    }
  });

  // El reloj aplica el driver solo a las monedas visibles.
  if (!reduced) {
    gsap.ticker.add(() => {
      for (const c of coins) {
        if (!c.on) continue;
        if (c.kind === 'hero' && !c.ready) continue; // no pisar la entrada
        apply(c);
      }
    });
  }

  // ---------- Marca de la cabecera: cuadra a medida que bajas por la página ----------
  const mt = document.querySelector('.mk-t');
  const mb = document.querySelector('.mk-b');
  let lastY = 0;
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (s) => {
      const p = s.progress;
      if (mt && mb && !reduced) {
        gsap.set(mt, { y: 3.5 * p });
        gsap.set(mb, { x: -10 * p, y: -3.5 * p });
      }
      const y = s.scroll();
      root.classList.toggle('scrolled', y > 24);
      if (Math.abs(y - lastY) > 4) {
        root.classList.toggle('frame-away', !reduced && y > 240 && y > lastY && !root.querySelector('.top:focus-within'));
        lastY = y;
      }
    },
  });

  // ---------- Filas que cuadran: llegan desde lados opuestos y se alinean ----------
  if (!reduced) {
    document.querySelectorAll('[data-cuadra]').forEach((el, i) => {
      const dir = +el.dataset.cuadra || (i % 2 ? 1 : -1);
      if (el.classList.contains('row') || el.classList.contains('step')) {
        const k = el.firstElementChild;
        const v = el.lastElementChild;
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 96%', end: 'top 62%', scrub: 0.6 } });
        tl.fromTo(k, { x: -28 }, { x: 0, ease: 'none' }, 0).fromTo(v, { x: 28 }, { x: 0, ease: 'none' }, 0);
      } else {
        gsap.fromTo(el, { x: () => dir * Math.min(innerWidth * 0.06, 80) }, {
          x: 0, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 98%', end: 'top 50%', scrub: 0.6, invalidateOnRefresh: true },
        });
      }
    });

    // Medias monedas detrás de las capturas: llegan desplazadas, cuadran con el scroll y se mecen en reposo.
    const discs = [];
    document.querySelectorAll('[data-disc]').forEach((el) => {
      const dir = +el.dataset.disc;
      gsap.fromTo(el, { xPercent: 9 * dir }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top 95%', end: 'center 55%', scrub: 0.6 } });
      const d = { in: el.firstElementChild, dir, on: false, ph: discs.length * 1.7 };
      ScrollTrigger.create({ trigger: el.parentElement, start: 'top bottom', end: 'bottom top', onToggle: (s) => { d.on = s.isActive; } });
      discs.push(d);
    });
    gsap.ticker.add(() => {
      for (const d of discs) if (d.on) gsap.set(d.in, { xPercent: Math.sin(idle.t * 0.5 + d.ph) * 1.6 * d.dir + idle.x * 2 * d.dir });
    });

    // Capturas: un leve desfase vertical con el scroll (parallax mínimo, solo transform).
    document.querySelectorAll('[data-drift]').forEach((el) => {
      const s = +el.dataset.drift;
      gsap.fromTo(el, { y: 40 * s }, { y: -40 * s, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // Cifra real del saldo: cuenta hasta 12.588 una sola vez.
    const n = document.querySelector('[data-count]');
    if (n) {
      const o = { v: 0 };
      const fmt = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      gsap.to(o, {
        v: +n.dataset.count, duration: 1.6, ease: 'expo.out',
        scrollTrigger: { trigger: n, start: 'top 85%', once: true },
        onUpdate: () => { n.textContent = fmt(Math.round(o.v)); },
      });
    }
  }

  addEventListener('load', () => ScrollTrigger.refresh());
})();
