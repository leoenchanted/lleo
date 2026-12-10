'use client';

import { useEffect } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger';
import { Flip } from 'gsap/dist/Flip';
import Lenis from 'lenis';
import { trackPhotoOpen } from '@/analytics/browser';
import { photoBatchSize, responsiveSources } from './cards';

const get = (id) => document.getElementById(id);
const all = (selector) => [...document.querySelectorAll(selector)];
const wideNavigation = '(min-width: 768px)';
const desktopPointer = '(min-width: 1024px) and (pointer: fine)';
const desktopPresentation = '(min-width: 768px) and (pointer: fine)';

function activateImage(container) {
  const image = container.querySelector('img[data-src]');
  if (!image) return;
  const source = container.querySelector('source[data-srcset]');
  if (source) source.srcset = source.dataset.srcset;
  if (image.dataset.srcset) image.srcset = image.dataset.srcset;
  image.src = image.dataset.src;
  delete image.dataset.src;
}

function textureGrain() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const pixels = ctx.createImageData(128, 128);
  for (let offset = 0; offset < pixels.data.length; offset += 4) {
    const value = Math.random() * 255 | 0;
    pixels.data.set([value, value, value, 255], offset);
  }
  ctx.putImageData(pixels, 0, 0);
  get('grain-layer').style.backgroundImage = `url(${canvas.toDataURL()})`;
}

function initDepth({ listen, scrollTo, reduced, signal }) {
  const slides = all('.depth-slide');
  if (!slides.length) return;
  const frames = slides.map((slide) => slide.querySelector('.depth-visual'));
  const ruler = all('.ruler-btn');
  const track = get('depth-ruler');
  const aura = get('ambient-aura');
  let active = -1;
  let nearGallery = false;

  function preloadNeighbors() {
    for (const index of [active - 1, active + 1]) {
      if (slides[index]) activateImage(slides[index]);
    }
  }

  function select(index) {
    if (active === index) return;
    active = index;
    const slide = slides[index];
    get('depth-idx').textContent = String(index + 1).padStart(2, '0');
    get('depth-month-top').textContent = slide.dataset.date;
    aura.style.background = slide.dataset.aura;

    slides.forEach((item, i) => {
      const selected = i === index;
      item.inert = !selected;
      item.querySelector('[data-photo-id]').tabIndex = selected ? 0 : -1;
      ruler[i].classList.toggle('bg-brass', selected);
      ruler[i].classList.toggle('text-base', selected);
      ruler[i].classList.toggle('text-dim', !selected);
      ruler[i].setAttribute('aria-pressed', String(selected));
      if (selected) activateImage(item);
    });
    if (nearGallery) preloadNeighbors();
    const left = ruler[index].offsetLeft - ruler[0].offsetLeft;
    const right = left + ruler[index].offsetWidth;
    if (left < track.scrollLeft) track.scrollLeft = left;
    else if (right > track.scrollLeft + track.clientWidth) track.scrollLeft = right - track.clientWidth;
  }

  frames.forEach((frame, index) => {
    gsap.set(frame, index === 0
      ? { opacity: 1, scale: 1, y: 0 }
      : { opacity: 0, scale: 1.12, y: 55 });
  });
  select(0);
  if (slides.length > 1) {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.12) return;
      nearGallery = true;
      preloadNeighbors();
      observer.disconnect();
    }, { threshold: 0.12 });
    observer.observe(get('annual-2026'));
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  }
  let trigger;
  if (slides.length > 1 && !reduced) {
    const transitionStart = 0.25;
    const slideInterval = 1.4;
    const fadeDuration = 1;
    const enterDelay = 0.14;
    const firstHandoff = transitionStart + (fadeDuration + enterDelay) / 2;
    const timeline = gsap.timeline({
      scrollTrigger: {
        trigger: '#annual-2026',
        start: 'top top',
        end: () => `+=${slides.length * (matchMedia(wideNavigation).matches ? 880 : 680)}`,
        pin: true,
        scrub: 0.8,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });
    trigger = timeline.scrollTrigger;
    timeline.addLabel('photo-0', 0);
    frames.slice(0, -1).forEach((frame, index) => {
      const start = index * slideInterval + transitionStart;
      timeline.to(frame, { scale: 0.82, y: -38, opacity: 0, duration: fadeDuration, ease: 'power2.inOut', force3D: true }, start);
      timeline.to(frames[index + 1], { scale: 1, y: 0, opacity: 1, duration: fadeDuration, ease: 'power2.inOut', force3D: true }, start + enterDelay);
      timeline.addLabel(`photo-${index + 1}`, start + enterDelay + fadeDuration);
    });
    timeline.eventCallback('onUpdate', () => {
      const index = Math.floor((timeline.time() - firstHandoff) / slideInterval) + 1;
      select(Math.max(0, index));
    });
  }

  ruler.forEach((button, index) => {
    listen(button, 'click', () => {
      if (trigger) {
        scrollTo(trigger.labelToScroll(`photo-${index}`));
      } else {
        select(index);
        frames.forEach((frame, i) => gsap.set(frame, { opacity: Number(i === index), scale: 1, y: 0 }));
      }
    });
  });
}

function initDesktopPointer(stage, reduced) {
  const controller = new AbortController();
  const listen = (target, event, handler) => target.addEventListener(event, handler, { signal: controller.signal });
  const cursor = get('cursor');
  const label = get('cursor-text');
  const moveX = gsap.quickTo(cursor, 'x', { duration: reduced ? 0 : 0.16, ease: 'power3.out' });
  const moveY = gsap.quickTo(cursor, 'y', { duration: reduced ? 0 : 0.16, ease: 'power3.out' });
  gsap.set(cursor, { xPercent: -50, yPercent: -50 });
  listen(window, 'mousemove', ({ clientX, clientY }) => {
    moveX(clientX);
    moveY(clientY);
    if (!reduced && stage.isVisible) {
      stage.mouseX = (clientX / window.innerWidth - 0.5) * 2;
      stage.mouseY = (clientY / window.innerHeight - 0.5) * 2;
    }
  });
  listen(document, 'mouseover', (event) => {
    const target = event.target.closest('[data-cursor]');
    const view = target?.dataset.cursor === 'view';
    cursor.classList.toggle('is-view', view);
    cursor.classList.toggle('is-pointer', Boolean(target && !view));
    if (view) label.textContent = target.dataset.cursorText || 'VIEW';
  });
  document.documentElement.classList.add('gallery-custom-cursor');
  const cleanup = () => {
    controller.abort();
    document.documentElement.classList.remove('gallery-custom-cursor');
    stage.mouseX = stage.mouseY = 0;
  };
  if (reduced) return cleanup;
  all('.tilt-card').forEach((card) => {
    const rotateX = gsap.quickTo(card, 'rotateX', { duration: 0.35, ease: 'power2.out' });
    const rotateY = gsap.quickTo(card, 'rotateY', { duration: 0.35, ease: 'power2.out' });
    gsap.set(card, { transformPerspective: 1000 });
    listen(card, 'mousemove', (event) => {
      const { left, top, width, height } = card.getBoundingClientRect();
      rotateX(((event.clientY - top) / height - 0.5) * -5);
      rotateY(((event.clientX - left) / width - 0.5) * 5);
    });
    listen(card, 'mouseleave', () => { rotateX(0); rotateY(0); });
  });
  return cleanup;
}

function initPhotoPager(grid, more, listen, { initial = [], onChange } = {}) {
  let cards = initial;
  let lastClick = -Infinity;
  more.hidden = grid.childElementCount >= cards.length;

  function showBatch(reset) {
    const start = reset ? 0 : grid.childElementCount;
    const batch = cards.slice(start, start + photoBatchSize);
    if (reset) grid.replaceChildren(...batch);
    else grid.append(...batch);
    batch.forEach(activateImage);
    more.hidden = grid.childElementCount >= cards.length;
    onChange?.();
    return batch[0];
  }

  listen(more, 'click', () => {
    const now = performance.now();
    if (now - lastClick < 200) return;
    lastClick = now;
    showBatch(false)?.focus({ preventScroll: true });
  });
  return (nextCards) => {
    cards = nextCards;
    showBatch(true);
  };
}

function initFilters({ listen, reduced }) {
  const buttons = all('.filter-btn');
  const grid = get('archive-grid');
  const initial = [...grid.children];
  const cards = [...initial, ...Array.from(get('archive-reserve').children, (card) => card.cloneNode(true))];
  let current = 'all';
  let refreshFrame;
  let animation;
  const showMatches = initPhotoPager(grid, get('archive-more'), listen, {
    initial: cards,
    onChange: () => {
      cancelAnimationFrame(refreshFrame);
      refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
    },
  });

  function apply(filter) {
    if (filter === current) return;
    current = filter;
    buttons.forEach((button) => {
      const selected = button.dataset.filter === filter;
      button.setAttribute('aria-pressed', String(selected));
      ['bg-ink', 'text-base'].forEach((style) => button.classList.toggle(style, selected));
      ['border', 'border-white/15', 'text-ink/75', 'hover:border-white/40'].forEach((style) => button.classList.toggle(style, !selected));
    });
    get('grain-layer').classList.toggle('boost', filter === 'film');
    animation?.progress(1).kill();
    const state = reduced || !grid.childElementCount ? null : Flip.getState([...grid.children]);
    const matches = filter === 'all' ? cards : cards.filter((card) => card.dataset.type === filter);
    showMatches(matches);
    get('archive-empty').hidden = matches.length > 0;
    if (state && matches.length) animation = Flip.from(state, {
      targets: [...grid.children], duration: 0.4, scale: true, ease: 'power3.inOut',
    });
  }
  buttons.forEach((button) => listen(button, 'click', () => apply(button.dataset.filter)));
  return {
    apply,
    cleanup() {
      animation?.progress(1).kill();
      cancelAnimationFrame(refreshFrame);
      if (current !== 'all' || grid.childElementCount !== initial.length) grid.replaceChildren(...initial);
    },
  };
}

function showPhotoImage(img, { image, title }, opener, isCurrent) {
  const aspectRatio = image.width / image.height;
  const sizes = `(min-width: 768px) min(calc(100vw - 64px), ${Math.round(aspectRatio * 66)}svh, 1152px), min(calc(100vw - 32px), ${Math.round(aspectRatio * 58)}svh)`;
  const sources = responsiveSources(image);
  const thumbnail = opener.querySelector('img');
  const preview = thumbnail?.currentSrc || thumbnail?.src;
  img.alt = title;
  img.sizes = sizes;
  if (!preview) {
    img.srcset = sources;
    img.src = image.url;
    return;
  }

  img.removeAttribute('srcset');
  img.src = preview;
  function loadFullSize() {
    if (!isCurrent()) return;
    const full = new Image();
    full.sizes = sizes;
    full.fetchPriority = 'high';
    full.srcset = sources;
    full.src = image.url;
    full.decode().then(() => {
      if (isCurrent()) img.src = full.currentSrc;
    }).catch(() => {});
  }
  if (thumbnail.complete && thumbnail.naturalWidth) loadFullSize();
  else img.decode().then(loadFullSize, loadFullSize);
}

function initDialogs(details, { listen, lenis, reduced, navigate, analyticsEnabled }) {
  const photographs = new Map(details.map((photo) => [photo.id, photo]));
  const menu = get('mobile-menu');
  const menuToggle = get('mobile-menu-toggle');
  const menuClose = get('mobile-menu-close');
  const desktopNavigation = matchMedia(wideNavigation);
  const year = get('year-modal');
  const yearGrid = get('ym-grid');
  const showYearBatch = initPhotoPager(yearGrid, get('ym-more'), listen);
  const lightbox = get('lightbox');
  const img = get('lb-img');
  const hud = get('lb-hud');
  const hudButton = get('lb-hud-btn');
  const description = get('lb-description');
  const stack = [];
  const originalOverflow = document.body.style.overflow;

  function show(dialog, opener, button, duration) {
    const entry = { dialog, opener };
    stack.push(entry);
    lenis?.stop();
    document.body.style.overflow = 'hidden';
    dialog.classList.remove('hidden');
    dialog.classList.add('flex');
    if (dialog === menu) menuToggle.setAttribute('aria-expanded', 'true');
    gsap.fromTo(dialog, { opacity: 0 }, { opacity: 1, duration: reduced ? 0 : duration, overwrite: true });
    button.focus({ preventScroll: true });
    return entry;
  }

  function close(duration, afterClose) {
    const entry = stack.at(-1);
    if (!entry || entry.closing) return;
    entry.closing = true;
    gsap.to(entry.dialog, {
      opacity: 0, duration: reduced ? 0 : duration, overwrite: true,
      onComplete: () => {
        entry.dialog.classList.add('hidden');
        entry.dialog.classList.remove('flex');
        if (entry.dialog === menu) menuToggle.setAttribute('aria-expanded', 'false');
        stack.pop();
        if (!stack.length) {
          document.body.style.overflow = originalOverflow;
          lenis?.start();
        }
        if (afterClose) afterClose();
        else if (entry.dialog === menu && desktopNavigation.matches) get('navbar').querySelector('a').focus({ preventScroll: true });
        else entry.opener.focus({ preventScroll: true });
      },
    });
  }

  listen(menuToggle, 'click', () => {
    if (!stack.length) show(menu, menuToggle, menuClose, 0.25);
  });
  listen(menuClose, 'click', () => close(0.2));
  listen(desktopNavigation, 'change', () => {
    if (desktopNavigation.matches && stack.at(-1)?.dialog === menu) close(0);
  });
  listen(menu, 'click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    event.preventDefault();
    close(0.2, () => navigate(link, true));
  });

  listen(document, 'click', (event) => {
    const yearButton = event.target.closest('[data-year-open]');
    if (yearButton) {
      const value = yearButton.dataset.yearOpen;
      const collection = get(`collection-${value}`);
      get('ym-year').textContent = value;
      get('ym-title').textContent = collection.dataset.title;
      showYearBatch(Array.from(collection.children, (card) => card.cloneNode(true)));
      show(year, yearButton, get('ym-close'), 0.3);
      yearGrid.parentElement.scrollTop = 0;
      return;
    }

    const opener = event.target.closest('[data-photo-id]');
    const photo = photographs.get(opener?.dataset.photoId);
    if (!photo || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (stack.at(-1)?.dialog === lightbox) return;
    for (const field of ['tag', 'date', 'title', 'location', 'camera', 'lens', 'settings']) {
      get(`lb-${field}`).textContent = photo[field] || '';
    }
    description.textContent = photo.description || '';
    description.hidden = !photo.description;
    const entry = show(lightbox, opener, get('lb-close'), 0.25);
    showPhotoImage(img, photo, opener, () => stack.at(-1) === entry && !entry.closing);
    if (analyticsEnabled) trackPhotoOpen(photo.id);
    if (!reduced && desktopNavigation.matches) gsap.fromTo(img, { scale: 0.96, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.4, ease: 'power3.out', overwrite: true });
  });

  listen(get('ym-close'), 'click', () => close(0.22));
  listen(get('lb-close'), 'click', () => close(0.2));
  listen(lightbox, 'click', (event) => { if (event.target === lightbox) close(0.2); });
  listen(hudButton, 'click', () => {
    const on = hudButton.getAttribute('aria-pressed') === 'false';
    hudButton.setAttribute('aria-pressed', String(on));
    hudButton.textContent = on ? 'EXIF: ON' : 'EXIF: OFF';
    hud.style.opacity = on ? '1' : '0';
    hud.setAttribute('aria-hidden', String(!on));
  });
  listen(window, 'keydown', (event) => {
    const current = stack.at(-1)?.dialog;
    if (!current) return;
    if (event.key === 'Escape') {
      close(current === lightbox ? 0.2 : 0.22);
    } else if (event.key === 'Tab') {
      const controls = [...current.querySelectorAll('a[href], button:not([disabled])')];
      const first = controls[0];
      const last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  return () => {
    stack.length = 0;
    gsap.killTweensOf([menu, year, lightbox, img]);
    menuToggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = originalOverflow;
  };
}

function intro(reduced) {
  if (reduced || window.scrollY > 0 || performance.now() > 900) return;
  gsap.timeline()
    .from('.hero-reveal', { yPercent: 110, opacity: 0, duration: 0.85, stagger: 0.1, ease: 'power4.out' })
    .from('.hero-fade', { opacity: 0, y: 14, duration: 0.65, stagger: 0.08, ease: 'power2.out' }, '-=0.5');
}

export function GalleryMotion({ details, analyticsEnabled }) {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, Flip);
    // Refresh using the stable canvas height, so browser chrome movement doesn't re-pin the gallery.
    ScrollTrigger.config({ autoRefreshEvents: 'visibilitychange,DOMContentLoaded,load' });
    const controller = new AbortController();
    const { signal } = controller;
    const listen = (target, event, handler) => target.addEventListener(event, handler, { signal });
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const desktop = matchMedia(desktopPresentation);
    const lenis = reduced || !desktop.matches ? null : new Lenis({
      duration: 1.1,
      easing: (time) => Math.min(1, 1.001 - Math.pow(2, -10 * time)),
      smoothWheel: true,
    });
    const animateScroll = (time) => lenis.raf(time * 1000);
    if (lenis) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(animateScroll);
    }
    const scrollTo = (target, duration = 1.1) => {
      if (lenis) lenis.scrollTo(target, { duration });
      else if (typeof target === 'number') window.scrollTo(0, target);
      else target.scrollIntoView();
    };
    const stage = { scrollProgress: 0, isVisible: true, mouseX: 0, mouseY: 0, apertureOpen: 0.35 };
    const canvas = get('webgl-stage');
    const desktopMedia = gsap.matchMedia();
    let cleanDialogs;
    let cleanFilters;
    let resizeTimer;
    let viewportWidth = window.innerWidth;
    let viewportHeight = canvas.clientHeight || window.innerHeight;
    listen(window, 'resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const width = window.innerWidth;
        const height = canvas.clientHeight || window.innerHeight;
        if (width === viewportWidth && height === viewportHeight) return;
        viewportWidth = width;
        viewportHeight = height;
        ScrollTrigger.refresh();
      }, 200);
    });
    if (desktop.matches) textureGrain();

    const context = gsap.context(() => {
      const nav = get('navbar');
      const rail = get('main-rail');
      const firstPhoto = document.querySelector('.depth-slide img');
      const saveData = navigator.connection?.saveData;

      let lensRequested = false;
      function lensUnavailable() {
        if (signal.aborted) return;
        canvas.hidden = true;
        document.dispatchEvent(new Event('lleo:lens-unavailable'));
      }
      async function loadLens() {
        if (lensRequested || !stage.isVisible) return;
        lensRequested = true;
        if (saveData) {
          lensUnavailable();
          return;
        }
        try {
          const { initLens } = await import('./lens');
          const labelFont = desktop.matches ? '"Space Mono", monospace' : 'ui-monospace, monospace';
          if (desktop.matches) {
            const fonts = ['400 22px "Space Mono"', '700 24px "Space Mono"'];
            await Promise.allSettled(fonts.map((font) => document.fonts.load(font)));
          }
          if (signal.aborted) return;
          const started = initLens(canvas, stage, {
            signal,
            reducedMotion: reduced,
            labelFont,
            onFirstFrame() {
              canvas.dataset.ready = '';
              document.dispatchEvent(new Event('lleo:lens-ready'));
            },
          });
          if (!started) lensUnavailable();
        } catch {
          lensUnavailable();
        }
      }
      function updateLens(progress) {
        stage.scrollProgress = reduced ? 0 : progress;
        stage.isVisible = progress < 0.99;
        canvas.style.visibility = stage.isVisible ? 'visible' : 'hidden';
        if (!stage.isVisible) return;
        stage.wake?.();
        loadLens();
      }
      const heroTrigger = ScrollTrigger.create({
        trigger: '#hero', start: 'top top', end: 'bottom top',
        onUpdate: ({ progress }) => updateLens(progress),
      });
      updateLens(heroTrigger.progress);
      function loadChineseFonts() {
        if (desktop.matches && (!firstPhoto || firstPhoto.complete)) {
          import('./chinese-fonts').catch(() => {});
        }
      }
      listen(desktop, 'change', loadChineseFonts);
      if (firstPhoto && !firstPhoto.complete) {
        listen(firstPhoto, 'load', loadChineseFonts);
        listen(firstPhoto, 'error', loadChineseFonts);
      } else loadChineseFonts();
      initDepth({ listen, scrollTo, reduced, signal });
      const annual = get('annual-2026');
      const annualRange = annual.parentElement.classList.contains('pin-spacer') ? annual.parentElement : annual;
      function revealNavigation(visible) {
        for (const item of [nav, rail]) {
          item.classList.toggle('is-visible', visible);
          item.inert = !visible;
        }
      }
      ScrollTrigger.create({
        trigger: annualRange,
        start: 'top 1px',
        onEnter: () => revealNavigation(true),
        onLeaveBack: () => revealNavigation(false),
        onRefresh: (trigger) => revealNavigation(trigger.scroll() >= trigger.start),
      });
      const aura = get('ambient-aura');
      ScrollTrigger.create({
        trigger: annualRange, start: 'top 60%', end: 'bottom 20%',
        onToggle: ({ isActive }) => { aura.style.opacity = isActive ? '1' : '0'; },
      });
      const railItems = all('.rail-item');
      railItems.forEach(({ dataset: { section } }) => {
        ScrollTrigger.create({
          trigger: section === annual.id ? annualRange : get(section), start: 'top 50%', end: 'bottom 50%',
          onToggle: ({ isActive }) => {
            if (!isActive) return;
            railItems.forEach((item) => {
              const active = item.dataset.section === section;
              const dot = item.querySelector('.rail-dot');
              const label = item.querySelector('.rail-label');
              ['bg-brass', 'border-brass', 'scale-125'].forEach((style) => dot.classList.toggle(style, active));
              label.classList.toggle('text-ink', active);
              label.classList.toggle('text-dim', !active);
            });
          },
        });
      });

      if (!reduced && matchMedia(wideNavigation).matches) {
        for (const [selector, grid, y, duration, stagger, start] of [
          ['.past-year-card', '#past-years-grid', 40, 0.8, 0.14, 'top 84%'],
          ['#archive-grid .archive-card', '#archive-grid', 36, 0.7, 0.07, 'top 85%'],
        ]) {
          if (document.querySelector(selector)) gsap.from(selector, {
            y, opacity: 0, duration, stagger, ease: 'power3.out', force3D: true,
            scrollTrigger: { trigger: grid, start, once: true },
          });
        }
      }

      const { apply, cleanup } = initFilters({ listen, reduced });
      cleanFilters = cleanup;
      function navigate(link, focusTarget = false) {
        const target = get(link.hash.slice(1));
        if (!target) return;
        if (link.dataset.jumpFilter) apply(link.dataset.jumpFilter);
        if (focusTarget) target.focus({ preventScroll: true });
        scrollTo(target === annual ? annualRange : target);
      }
      all('.nav-link:not(#mobile-menu .nav-link)').forEach((link) => listen(link, 'click', (event) => {
        event.preventDefault();
        navigate(link);
      }));
      listen(get('back-top'), 'click', () => scrollTo(0, 1.2));
      cleanDialogs = initDialogs(details, { listen, lenis, reduced, navigate, analyticsEnabled });
      desktopMedia.add(desktopPointer, () => initDesktopPointer(stage, reduced));
      if (desktop.matches) intro(reduced);
    });
    document.dispatchEvent(new Event('lleo:gallery-ready'));

    return () => {
      controller.abort();
      delete canvas.dataset.ready;
      canvas.hidden = false;
      clearTimeout(resizeTimer);
      cleanDialogs?.();
      cleanFilters?.();
      desktopMedia.revert();
      context.revert();
      if (lenis) {
        gsap.ticker.remove(animateScroll);
        lenis.destroy();
      }
    };
  }, [details, analyticsEnabled]);

  return null;
}
