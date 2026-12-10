const startup = `(() => {
  if (location.hash || scrollY || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const intro = document.getElementById('preloader');
  const number = document.getElementById('preloader-num');
  const bar = document.getElementById('preloader-bar');
  const controller = new AbortController();
  const { signal } = controller;
  let finished = 0;
  const deadline = setTimeout(() => leave(), 7500);
  intro.hidden = false;

  function leave(delay = 0) {
    clearTimeout(deadline);
    controller.abort();
    setTimeout(() => { intro.dataset.leaving = ''; }, delay);
    setTimeout(() => { intro.hidden = true; }, delay + 320);
  }

  function ready() {
    const percent = ++finished * 25;
    number.textContent = String(percent).padStart(2, '0') + '%';
    bar.style.width = percent + '%';
    if (percent === 100) leave(110);
  }

  document.addEventListener('lleo:gallery-ready', ready, { once: true, signal });
  document.addEventListener('lleo:lens-ready', ready, { once: true, signal });
  document.addEventListener('lleo:lens-unavailable', () => leave(), { once: true, signal });
  document.addEventListener('DOMContentLoaded', () => {
    ready();
    const first = document.querySelector('.depth-slide img');
    if (!first || (first.complete && first.naturalWidth)) ready();
    else if (first.complete) leave();
    else {
      first.addEventListener('load', ready, { once: true, signal });
      first.addEventListener('error', () => leave(), { once: true, signal });
    }
  }, { once: true, signal });
  document.getElementById('preloader-skip').addEventListener('click', () => leave(), { once: true, signal });
  window.addEventListener('pointerdown', () => leave(), { once: true, signal });
  window.addEventListener('scroll', () => leave(), { once: true, passive: true, signal });
})();`;

export function GalleryIntro() {
  return (
    <>
      <div id="preloader" hidden suppressHydrationWarning
        className="fixed inset-0 h-[100svh] z-[100] pointer-events-none bg-base flex-col items-center justify-center">
        <div aria-hidden="true" className="flex flex-col items-center">
          <div className="font-display italic text-2xl tracking-[0.25em] text-dim mb-3">lleo</div>
          <div id="preloader-num" suppressHydrationWarning className="font-display text-6xl font-light tabular-nums tracking-widest text-ink">00%</div>
          <div className="w-32 h-px bg-white/10 mt-5 overflow-hidden">
            <div id="preloader-bar" suppressHydrationWarning className="h-full w-0 bg-brass transition-[width] duration-150" />
          </div>
        </div>
        <button type="button" id="preloader-skip" className="absolute bottom-8 pointer-events-auto min-h-11 px-4 text-xs tracking-widest text-ink/75 hover:text-ink">跳过开场</button>
      </div>
      <script dangerouslySetInnerHTML={{ __html: startup }} />
    </>
  );
}
