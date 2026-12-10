import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AnnualSlide, CollectionCard, PhotoCard, FEATURED_YEAR, count, photoBatchSize } from '@/gallery/cards';
import { GalleryMotion } from '@/gallery/motion';
import { GalleryStats } from '@/analytics/stats';
import { analyticsConfigured, recordsVisits } from '@/analytics/store';
import { contactFields, getContacts } from '@/data/contacts';
import { getEquipment } from '@/data/equipment';

export default async function GalleryPage() {
  const hasAnalytics = analyticsConfigured();
  const trackingEnabled = hasAnalytics && recordsVisits();
  const { photos, categories, collections, contacts, equipment } = JSON.parse(
    await readFile(join(process.cwd(), 'src/data/photos.json'), 'utf8')
  );
  const byGroup = Object.groupBy(photos, (photo) => photo.group);
  const featured = byGroup[FEATURED_YEAR] || [];
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const archive = photos.filter(({ group, categoryId }) => group === 'archive' || categoryById.has(categoryId));
  const equipmentItems = getEquipment(equipment);
  const contactValues = getContacts(contacts);
  const contactLinks = contactFields.filter(({ key }) => contactValues[key]);
  const years = collections.map(({ year }) => year);
  const navCategories = ['film', 'motion'].map((id) => categoryById.get(id)).filter(Boolean);
  const details = photos.map(({ id, image, title, description, tag, date, location, camera, lens, settings, group, categoryId }) => ({
    id, image, title, description, date, location, camera, lens, settings,
    tag: tag || (group === 'archive' ? categoryById.get(categoryId)?.label || 'ARCHIVE' : `${group} ANNUAL`),
  }));

  return (
    <>
      <canvas id="webgl-stage" aria-hidden="true"></canvas>
      <div id="ambient-aura"></div>
      <div id="grain-layer"></div>
      <div id="cursor" aria-hidden="true"><span id="cursor-text">VIEW</span></div>

      {/* Preloader */}
      <div id="preloader" aria-hidden="true" className="fixed inset-0 h-[100svh] z-[100] bg-base flex flex-col items-center justify-center">
        <div className="font-display italic text-2xl tracking-[0.25em] text-dim mb-3">lleo</div>
        <div id="preloader-num" className="font-display text-6xl font-light tracking-widest text-ink">00</div>
        <div className="w-32 h-[1px] bg-white/10 mt-5 overflow-hidden">
          <div id="preloader-bar" className="h-full w-0 bg-brass"></div>
        </div>
      </div>

      {/* Top Navigation (Hidden on Hero, reveals on scroll) */}
      <header id="navbar" inert className="fixed top-0 left-0 right-0 z-50 px-5 sm:px-10 lg:px-16 xl:px-24 py-3 md:py-3.5 bg-base/90 border-b border-white/10 flex items-center justify-between">
        <a href="#hero" className="nav-link flex items-center gap-3" data-cursor="pointer">
          <span className="w-1.5 h-1.5 rounded-full bg-brass"></span>
          <span className="font-display italic text-2xl tracking-[0.14em] text-ink">lleo</span>
        </a>

        <nav className="hidden md:flex items-center gap-4 lg:gap-6 xl:gap-8 font-mono text-[11px] tracking-[0.2em] uppercase text-ink/70">
          <a href="#annual-2026" className="nav-link hover:text-ink transition-colors" data-cursor="pointer">2026 年度</a>
          <a href="#past-years" className="nav-link hover:text-ink transition-colors" data-cursor="pointer">历年合集</a>
          <a href="#archive" className="nav-link hover:text-ink transition-colors" data-cursor="pointer" data-jump-filter="all">分类档案</a>
          {navCategories.map(({ id, label }) => (
            <a key={id} href="#archive" className="nav-link hover:text-ink transition-colors truncate max-w-24" data-cursor="pointer" data-jump-filter={id}>{label}</a>
          ))}
          <a href="#info" className="nav-link hover:text-ink transition-colors" data-cursor="pointer">关于</a>
        </nav>

        <div className="flex items-center gap-3">
          <span className="hidden md:block font-mono text-[10px] tracking-[0.2em] text-dim">{[years.at(-1), FEATURED_YEAR].filter(Boolean).join(' — ')}</span>
          <button id="mobile-menu-toggle" type="button" aria-controls="mobile-menu" aria-expanded="false" className="md:hidden min-h-10 px-3.5 rounded-full border border-white/15 font-mono text-[10px] tracking-[0.22em] text-ink">
            MENU
          </button>
        </div>
      </header>

      <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="摄影集导航" data-lenis-prevent
        className="fixed inset-0 z-[80] h-[100svh] hidden opacity-0 flex-col overflow-y-auto bg-base px-6 py-7">
        <div className="flex shrink-0 items-center justify-between">
          <span className="font-display italic text-2xl tracking-[0.14em] text-ink">lleo</span>
          <button id="mobile-menu-close" type="button" className="min-h-10 px-3.5 rounded-full border border-white/20 font-mono text-[10px] tracking-[0.22em] text-ink">
            CLOSE
          </button>
        </div>
        <nav aria-label="移动端导航" className="my-auto flex flex-col py-8">
          {[
            ['01', 'annual-2026', '2026 年度精选'],
            ['02', 'past-years', '历年合集'],
            ['03', 'archive', '分类档案'],
            ['04', 'info', '关于与器材'],
          ].map(([number, section, label]) => (
            <div key={section} className="border-b border-white/10">
              <a href={`#${section}`} data-jump-filter={section === 'archive' ? 'all' : undefined}
                className="nav-link flex gap-4 items-baseline py-4 font-display text-[1.6rem] font-light text-ink">
                <span aria-hidden="true" className="font-mono text-[10px] tracking-[0.2em] text-brass">{number}</span>
                {label}
              </a>
              {section === 'archive' && navCategories.length > 0 && (
                <div className="flex flex-wrap gap-2 pl-8 pb-4">
                  {navCategories.map(({ id, label }) => (
                    <a key={id} href="#archive" data-jump-filter={id}
                      className="nav-link max-w-full rounded-full border border-white/15 px-3.5 py-2.5 text-xs text-ink/80">
                      {label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
      </div>

      {/* Left Mainline Rail (Reveals after Hero) */}
      <aside id="main-rail" inert aria-label="章节导航" className="hidden xl:flex fixed left-5 top-1/2 -translate-y-1/2 z-40 flex-col items-start gap-5">
        <div className="w-px h-9 bg-white/10 ml-[2.5px]"></div>
        <a href="#annual-2026" className="rail-item nav-link group flex items-center gap-3" data-section="annual-2026" aria-label="2026 年度精选" data-cursor="pointer">
          <span className="rail-dot w-1.5 h-1.5 rounded-full border border-white/30 transition-all"></span>
          <span className="rail-label font-mono text-[9px] tracking-[0.22em] text-dim group-hover:text-ink transition-colors">01</span>
        </a>
        <a href="#past-years" className="rail-item nav-link group flex items-center gap-3" data-section="past-years" aria-label="历年合集" data-cursor="pointer">
          <span className="rail-dot w-1.5 h-1.5 rounded-full border border-white/30 transition-all"></span>
          <span className="rail-label font-mono text-[9px] tracking-[0.22em] text-dim group-hover:text-ink transition-colors">02</span>
        </a>
        <a href="#archive" className="rail-item nav-link group flex items-center gap-3" data-section="archive" aria-label="分类档案" data-cursor="pointer">
          <span className="rail-dot w-1.5 h-1.5 rounded-full border border-white/30 transition-all"></span>
          <span className="rail-label font-mono text-[9px] tracking-[0.22em] text-dim group-hover:text-ink transition-colors">03</span>
        </a>
        <a href="#info" className="rail-item nav-link group flex items-center gap-3" data-section="info" aria-label="关于与器材" data-cursor="pointer">
          <span className="rail-dot w-1.5 h-1.5 rounded-full border border-white/30 transition-all"></span>
          <span className="rail-label font-mono text-[9px] tracking-[0.22em] text-dim group-hover:text-ink transition-colors">04</span>
        </a>
        <div className="w-px h-9 bg-white/10 ml-[2.5px]"></div>
      </aside>

      <main className="relative z-10">

        {/* 00 · HERO (Pure, No Status Bar) */}
        <section id="hero" className="relative min-h-[100svh] flex flex-col justify-between px-6 sm:px-10 lg:px-16 xl:px-24 pt-8 md:pt-10 pb-8 md:pb-10">
          <div className="hero-fade">
            <span className="font-display italic text-2xl md:text-[1.75rem] tracking-[0.16em] text-ink/90">lleo</span>
          </div>

          <div aria-hidden="true" className="h-[34svh] shrink-0 md:hidden pointer-events-none" />

          <div className="my-auto grid grid-cols-1 md:grid-cols-12 items-center pointer-events-none">
            <div className="md:col-span-6 lg:col-span-5 pointer-events-auto">
              <div className="inline-flex items-center gap-3 mb-3 md:mb-4 hero-fade">
                <span className="w-6 md:w-8 h-px bg-brass"></span>
                <span className="font-mono text-[10px] md:text-[11px] tracking-[0.28em] text-brass uppercase">lleo Photography</span>
              </div>

              <div className="overflow-hidden">
                <h1 className="hero-reveal hero-year font-display font-light tracking-[-0.03em] text-ink">
                  2026
                </h1>
              </div>

              <div className="overflow-hidden mt-2 md:mt-3">
                <p className="hero-reveal font-display text-xl sm:text-2xl lg:text-3xl font-light tracking-[0.24em] text-ink/90">
                  年度影像精选
                </p>
              </div>

              <div className="mt-7 md:mt-9 flex items-center gap-5 hero-fade">
                <a href="#annual-2026" className="nav-link surface-card px-6 py-2.5 md:px-7 md:py-3 rounded-full font-mono text-[10px] md:text-[11px] tracking-[0.22em] uppercase text-ink hover:border-brass/60 hover:text-brass transition-colors" data-cursor="pointer">
                  进入 2026 ↓
                </a>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-end gap-4 pt-4 font-mono text-[9px] md:text-[10px] tracking-[0.24em] text-dim uppercase hero-fade">
            <span>SCROLL</span>
            <span>{[FEATURED_YEAR, ...years].join(' · ')}</span>
          </div>
        </section>

        {/* 01 · 2026 ANNUAL DEPTH SHOWCASE */}
        <section id="annual-2026" tabIndex={-1} className="relative w-full h-[100svh] overflow-hidden">
          <div id="depth-header" className="absolute top-[4.25rem] md:top-[4.75rem] inset-x-0 mx-auto max-w-[1480px] px-5 sm:px-10 lg:px-16 xl:px-24 z-30 flex items-center justify-between gap-2 pointer-events-none">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
              <span className="shrink-0 font-mono text-[9px] sm:text-[10px] tracking-[0.22em] text-brass uppercase">01 / 2026 年度</span>
              <span className="w-4 sm:w-10 h-px shrink-0 bg-white/15"></span>
              <span id="depth-month-top" className="truncate font-mono text-[9px] sm:text-[10px] tracking-[0.16em] text-dim">{featured[0]?.date || ''}</span>
            </div>
            <div className="shrink-0 font-mono text-[10px] sm:text-xs tracking-[0.16em] text-dim">
              <span id="depth-idx" className="text-ink">{count(featured.length ? 1 : 0)}</span> / {count(featured.length)}
            </div>
          </div>

          <div id="depth-stage" className="relative w-full h-full">
            {featured.map((photo, index) => <AnnualSlide key={photo.id} photo={photo} index={index} />)}
            {!featured.length && <p className="absolute inset-0 grid place-items-center text-dim">暂无年度照片</p>}
          </div>

          <div hidden={!featured.length} className="depth-ruler-shell absolute bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 z-30 surface-card rounded-full px-3.5 sm:px-5 py-1.5 md:py-2 flex items-center gap-4 md:gap-6">
            <span className="font-mono text-[9px] tracking-[0.2em] text-dim hidden sm:inline">f/1.4</span>
            <div id="depth-ruler" data-lenis-prevent className="no-scrollbar flex items-center gap-1.5 sm:gap-2 md:gap-3 overflow-x-auto">
              {featured.map((photo, index) => (
                <button key={photo.id} type="button" className="ruler-btn shrink-0 font-mono text-[10px] tracking-[0.18em] px-2 sm:px-2.5 min-h-7 rounded-full text-dim hover:text-ink transition-colors" data-target-idx={index} data-cursor="pointer" aria-label={photo.title}>
                  {count(index + 1)}
                </button>
              ))}
            </div>
            <span className="font-mono text-[9px] tracking-[0.2em] text-dim hidden sm:inline">∞</span>
          </div>
        </section>

        {/* 02 · PAST ANNUAL COLLECTIONS (2025 / 2024) */}
        <section id="past-years" tabIndex={-1} className="relative py-20 md:py-24 lg:py-28 px-5 sm:px-10 lg:px-16 xl:px-24 max-w-[1480px] mx-auto border-t border-white/10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 md:mb-10">
            <div>
              <p className="font-mono text-[10px] tracking-[0.3em] text-brass uppercase mb-3">02 / Annual Collections</p>
              <h2 className="font-display text-4xl md:text-5xl font-light tracking-wider text-ink">历年年度合集</h2>
            </div>
            <div className="font-mono text-[11px] tracking-[0.22em] text-dim uppercase">
              {years.join(' · ')}
            </div>
          </div>

          <div id="past-years-grid" className="grid grid-cols-1 sm:grid-cols-2 gap-5 md:gap-7">
            {collections.map((collection) => <CollectionCard key={collection.year} collection={collection} photos={byGroup[collection.year] || []} />)}
          </div>
          {!collections.length && <p className="text-dim">暂无历年合集</p>}
        </section>

        {/* 03 · CATEGORY ARCHIVE (Daily / Film / Motion) */}
        <section id="archive" tabIndex={-1} className="relative py-20 md:py-24 lg:py-28 px-5 sm:px-10 lg:px-16 xl:px-24 max-w-[1480px] mx-auto border-t border-white/10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 md:gap-8 pb-5 md:pb-7 mb-7 md:mb-10 border-b border-white/10">
            <div className="shrink-0">
              <p className="font-mono text-[10px] tracking-[0.3em] text-brass uppercase mb-3">03 / Categories</p>
              <h2 className="font-display text-4xl md:text-5xl font-light tracking-wider text-ink">分类档案</h2>
            </div>

            <div id="filter-bar" data-lenis-prevent className="no-scrollbar flex min-w-0 max-w-full items-center gap-2 overflow-x-auto pb-1 md:pb-0">
              {[{ id: 'all', label: '全部' }, ...categories].map(({ id, label }) => (
                <button key={id} type="button" data-filter={id} aria-pressed={id === 'all'} className={`filter-btn shrink-0 px-4 sm:px-5 py-2 rounded-full font-mono text-[11px] tracking-[0.18em] uppercase transition-colors ${id === 'all' ? 'bg-ink text-base' : 'border border-white/15 text-ink/75 hover:border-white/40'}`} data-cursor="pointer">
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div id="archive-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6 lg:gap-7">
            {archive.slice(0, photoBatchSize).map((photo) => <PhotoCard key={photo.id} photo={photo} category={categoryById.get(photo.categoryId)} archive />)}
          </div>
          <div id="archive-reserve" hidden>
            {archive.slice(photoBatchSize).map((photo) => <PhotoCard key={photo.id} photo={photo} category={categoryById.get(photo.categoryId)} archive deferred />)}
          </div>
          <p id="archive-empty" className="text-dim" hidden={archive.length > 0}>此分类暂无照片</p>
          <div className="text-center">
            <button id="archive-more" type="button" hidden aria-controls="archive-grid" data-cursor="pointer"
              className="mt-8 rounded-full border border-white/15 px-5 py-2.5 text-xs tracking-widest text-ink/85 transition-colors hover:border-brass hover:text-brass">
              显示更多照片
            </button>
          </div>
        </section>

        {/* 04 · LLEO & EQUIPMENT */}
        <footer id="info" tabIndex={-1} className="relative border-t border-white/10 bg-base">
          <div className="py-20 md:py-24 lg:py-28 px-5 sm:px-10 lg:px-16 xl:px-24 max-w-[1480px] mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 pb-10 md:pb-14">
              <div className="md:col-span-5">
                <p className="font-mono text-[10px] tracking-[0.3em] text-brass uppercase mb-4">04 / About</p>
                <h3 className="font-display italic text-4xl md:text-5xl font-light tracking-wide text-ink">lleo</h3>
                <p className="mt-4 font-mono text-xs tracking-[0.18em] text-dim">PHOTOGRAPHY · 35MM FILM · MOTION</p>
              </div>

              <div className={`md:col-span-4 ${equipmentItems.length ? '' : 'hidden md:block'}`}>
                {equipmentItems.length > 0 && (
                  <>
                    <p className="font-mono text-[10px] tracking-[0.25em] text-dim uppercase mb-5">Equipment</p>
                    <ul className="space-y-3 font-mono text-xs tracking-wider text-ink/85" aria-label="设备">
                      {equipmentItems.map(({ name, label }, index) => (
                        <li key={`${index}-${name}`} className="flex justify-between gap-3 border-b border-white/10 pb-2">
                          <span className="min-w-0 break-words">{name}</span>
                          {label && <span className="max-w-[45%] shrink-0 break-words text-right text-dim">{label}</span>}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>

              <div className="md:col-span-3 flex flex-col justify-between">
                {contactLinks.length > 0 && (
                  <div>
                    <p className="font-mono text-[10px] tracking-[0.25em] text-dim uppercase mb-5">Contact</p>
                    <div className="flex flex-col gap-3 font-mono text-xs tracking-widest uppercase">
                      {contactLinks.map(({ key, label }) => {
                        const value = contactValues[key];
                        const isEmail = key === 'email';
                        const href = isEmail ? `mailto:${value.split('@').map(encodeURIComponent).join('@')}` : value;
                        return (
                          <a key={key} href={href} target={isEmail ? undefined : '_blank'} rel={isEmail ? undefined : 'noopener noreferrer'}
                            className="break-words text-dim hover:text-brass transition-colors" data-cursor="pointer">
                            {isEmail ? value : label} ↗
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}

                <button id="back-top" className="mt-10 md:mt-0 self-start font-mono text-[10px] tracking-[0.25em] uppercase px-4 py-2 rounded-full border border-white/15 hover:border-brass hover:text-brass transition-colors" data-cursor="pointer">
                  ↑ TOP
                </button>
              </div>
            </div>

            {hasAnalytics && <GalleryStats trackingEnabled={trackingEnabled} />}

            <div className="pt-6 border-t border-white/10 flex justify-between items-center font-mono text-[10px] tracking-[0.2em] text-dim">
              <span>© 2026 lleo</span>
              <span>PHOTOGRAPHY ARCHIVE</span>
            </div>
          </div>
        </footer>
      </main>

      {/* Annual Collection Modal (for 2025 / 2024) */}
      <div id="year-modal" role="dialog" aria-modal="true" aria-labelledby="ym-title" className="fixed inset-0 h-[100svh] z-[85] bg-base/[0.98] hidden opacity-0 flex-col">
        <div className="px-6 md:px-14 py-6 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-baseline gap-4">
            <span id="ym-year" className="font-display italic text-3xl md:text-4xl text-brass">2025</span>
            <span id="ym-title" className="font-display text-xl md:text-2xl font-light text-ink tracking-wider">年度合集</span>
          </div>
          <button id="ym-close" className="font-mono text-[10px] tracking-[0.22em] px-4 py-2 rounded-full border border-white/20 text-ink hover:border-brass hover:text-brass transition-colors" data-cursor="pointer">
            CLOSE [ESC]
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 md:px-14 py-10" data-lenis-prevent>
          <div id="ym-grid" className="max-w-[1480px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6 lg:gap-7"></div>
          <div className="text-center">
            <button id="ym-more" type="button" hidden aria-controls="ym-grid" data-cursor="pointer"
              className="mt-8 rounded-full border border-white/15 px-5 py-2.5 text-xs tracking-widest text-ink/85 transition-colors hover:border-brass hover:text-brass">
              显示更多照片
            </button>
          </div>
        </div>
      </div>

      {/* Lightbox */}
      <div id="lightbox" role="dialog" aria-modal="true" aria-labelledby="lb-title" className="fixed inset-0 h-[100svh] z-[95] bg-base/[0.98] hidden opacity-0 flex-col items-center justify-center px-4 py-3 md:p-8">
        <div className="w-full max-w-6xl flex shrink-0 items-center justify-between gap-2 mb-2 md:mb-4">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-3 font-mono text-[9px] sm:text-[10px] tracking-[0.13em] sm:tracking-[0.25em]">
            <span id="lb-tag" className="truncate text-brass uppercase">2026</span>
            <span className="text-white/20">/</span>
            <span id="lb-date" className="shrink-0 text-dim">2026.01</span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <button id="lb-hud-btn" aria-pressed="true" className="whitespace-nowrap font-mono text-[9px] sm:text-[10px] tracking-[0.1em] sm:tracking-[0.2em] px-2.5 sm:px-3 min-h-8 rounded-full border border-white/15 text-ink/80 hover:border-brass hover:text-brass transition-colors" data-cursor="pointer">EXIF: ON</button>
            <button id="lb-close" className="font-mono text-[9px] sm:text-[10px] tracking-[0.1em] sm:tracking-[0.2em] px-3 sm:px-4 min-h-8 rounded-full bg-ink text-base hover:bg-brass transition-colors" data-cursor="pointer">ESC</button>
          </div>
        </div>

        <div className="relative flex-1 w-full max-w-6xl flex items-center justify-center my-2">
          <div className="vf-corner top-2 left-2 border-t border-l"></div>
          <div className="vf-corner top-2 right-2 border-t border-r"></div>
          <div className="vf-corner bottom-2 left-2 border-b border-l"></div>
          <div className="vf-corner bottom-2 right-2 border-b border-r"></div>
          <img id="lb-img" alt="" decoding="async" className="max-w-full object-contain shadow-2xl" />
        </div>

        <p id="lb-description" data-lenis-prevent hidden className="w-full max-w-6xl mt-2 text-sm text-ink/85 whitespace-pre-wrap"></p>
        <div id="lb-hud" className="w-full max-w-6xl shrink-0 mt-2 pt-2.5 md:mt-4 md:pt-4 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-2 md:gap-4 transition-opacity duration-300">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <h4 id="lb-title" className="break-words min-w-0 font-display text-xl md:text-3xl font-light text-ink"></h4>
            <span id="lb-location" className="font-mono text-[10px] tracking-[0.22em] text-dim uppercase"></span>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 md:gap-x-6 font-mono text-[10px] md:text-[11px] tracking-[0.12em] md:tracking-[0.16em] text-ink/85">
            <span id="lb-camera"></span>
            <span id="lb-lens" className="text-dim"></span>
            <span id="lb-settings" className="text-brass"></span>
          </div>
        </div>
      </div>
      {collections.map(({ year, title }) => (
        <div hidden key={year} id={`collection-${year}`} data-title={title}>
          {byGroup[year]?.length
            ? byGroup[year].map((photo) => <PhotoCard key={photo.id} photo={photo} deferred />)
            : <p className="text-dim">此合集暂无照片</p>}
        </div>
      ))}
      <noscript><style>{'#preloader, #cursor { display: none } body, a, button { cursor: auto !important }'}</style></noscript>
      <GalleryMotion details={details} analyticsEnabled={trackingEnabled} />
    </>
  );
}
