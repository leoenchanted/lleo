export const FEATURED_YEAR = '2026';
export const photoBatchSize = 12;
export const count = (number) => String(number).padStart(2, '0');
const desktopFrame = '(min-width: 1024px)';
const annualFrameSizes = '(min-width: 1536px) min(802px, 83svh, 52vw), (min-width: 1024px) and (max-height: 760px) min(674px, 77svh, 52vw), (min-width: 1024px) min(674px, 82svh, 52vw), (min-width: 768px) min(526px, 64svh), min(calc(100vw - 54px), 51svh)';

export function responsiveSources(image) {
  return sourceSet(image.sources || []);
}

function sourceSet(sources) {
  return sources.map(({ url, width }) => `${url} ${width}w`).join(', ');
}

function previewSources(image) {
  const sources = image.sources || [];
  const compact = image.previews?.length ? image.previews : sources.filter(({ width }) => width <= 960);
  return compact.length ? compact : sources.slice(0, 1);
}

export function AnnualPhotoPreload({ photo }) {
  if (!photo) return null;
  const srcset = sourceSet(previewSources(photo.image));
  if (!srcset) return null;
  return <link rel="preload" as="image" media="(width < 1024px)" fetchPriority="high"
    imageSrcSet={srcset} imageSizes={annualFrameSizes} />;
}

function GalleryImage({ image, alt, sizes, className, eager = false, depth = false, deferred = false }) {
  const needsSource = depth || deferred;
  const previews = previewSources(image);
  const previewUrl = previews[0]?.url || image.url;
  const previewSrcset = sourceSet(previews) || undefined;
  const img = (
    <img src={needsSource ? undefined : previewUrl} data-src={needsSource ? previewUrl : undefined}
      srcSet={needsSource ? undefined : previewSrcset}
      data-srcset={needsSource ? previewSrcset : undefined}
      width={image.width} height={image.height} sizes={sizes} alt={alt}
      loading={eager || depth ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined}
      decoding="async" className={className} />
  );
  const previewMax = Math.max(960, previews.at(-1)?.width ?? 0);
  const frame = eager || depth;
  const larger = frame ? (image.sources || []).filter(({ width }) => width > previewMax && width <= 1600) : [];
  const source = larger.length ? sourceSet([...previews, ...larger]) : undefined;
  const phoneTile = !frame && previews.length > 1 && previews[0].width <= 480 ? previewUrl : undefined;
  if (!source && !phoneTile) return img;

  const srcset = source || phoneTile;
  const media = source ? desktopFrame : '(max-width: 639px)';
  return (
    <picture className="block h-full w-full">
      <source media={media} sizes={source ? sizes : undefined}
        srcSet={needsSource ? undefined : srcset} data-srcset={needsSource ? srcset : undefined} />
      {img}
    </picture>
  );
}

export function AnnualSlide({ photo, index }) {
  return (
    <div inert={index > 0} className="depth-slide px-5 sm:px-10 lg:px-16 xl:px-24 pt-[88px] pb-[68px] md:pt-24 md:pb-[76px]"
      data-index={index} data-date={photo.date} data-aura={photo.aura || 'radial-gradient(circle at 65% 45%, rgba(204, 169, 114, 0.16), transparent 65%)'}>
      <div className="w-full max-w-[1260px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-10 items-center">
        <div className="depth-visual lg:col-span-8 lg:order-2 flex justify-center lg:justify-end">
          <a href={photo.image.url} className="tilt-card frame-bezel depth-frame-size rounded-lg interactive group"
            data-cursor="view" data-cursor-text="EXIF" data-photo-id={photo.id} aria-label={photo.title} tabIndex={index ? -1 : 0}>
            <div className="relative w-full h-full overflow-hidden rounded-[4px] bg-panel">
              <GalleryImage image={photo.image} alt={photo.title}
                sizes={annualFrameSizes}
                eager={index === 0} depth={index > 0} className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent pointer-events-none" />
            </div>
          </a>
        </div>
        <div className="depth-meta w-full mx-auto lg:col-span-4 lg:order-1">
          <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] lg:grid-cols-[auto_1fr] items-baseline gap-x-2.5 lg:gap-x-3.5 lg:gap-y-2">
            <span className="font-display italic text-3xl sm:text-4xl xl:text-5xl font-light leading-none text-brass">{count(index + 1)}</span>
            <h3 className="min-w-0 break-words line-clamp-2 lg:line-clamp-none lg:row-start-2 lg:col-span-2 font-display text-xl sm:text-3xl xl:text-[2.6rem] leading-tight lg:leading-[1.35] font-light tracking-wider text-ink">{photo.title}</h3>
            <span className="max-w-[22vw] truncate font-mono text-[10px] md:text-[11px] tracking-[0.16em] text-dim">{photo.date}</span>
          </div>
          <div className="lg:hidden mt-2 pt-2 border-t border-white/10 flex items-baseline justify-between gap-2 font-mono text-[clamp(8px,2.5vw,10px)] tracking-[0.08em]">
            <span className="min-w-0 truncate text-ink/80">{[photo.location, photo.camera].filter(Boolean).join(' · ')}</span>
            <span className="max-w-[62%] shrink-0 truncate text-brass">{photo.settings}</span>
          </div>
          <div className="hidden lg:block mt-5 pt-4 border-t border-white/10 space-y-2 font-mono text-[10px] xl:text-[11px] tracking-[0.16em]">
            {[
              ['LOC', photo.location, 'text-ink/85'],
              ['GEAR', photo.camera, 'text-ink/85'],
              ['EXP', photo.settings, 'text-brass'],
            ].map(([label, value, color]) => (
              <div key={label} className={`flex justify-between gap-3 ${color}`}>
                <span className="text-dim">{label}</span><span className="min-w-0 break-words text-right">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CollectionCard({ collection, photos }) {
  const cover = photos.find(({ id }) => id === collection.coverId) || photos[0];
  return (
    <button type="button" className="past-year-card surface-card rounded-2xl overflow-hidden group interactive text-left"
      data-year-open={collection.year} data-cursor="view" data-cursor-text="OPEN" aria-label={collection.title}>
      <div className="relative aspect-[4/3] sm:aspect-[16/10] overflow-hidden bg-panel">
        {cover && <GalleryImage image={cover.image} alt={collection.title} sizes="(min-width: 640px) min(46vw, 630px), calc(100vw - 40px)"
          className="w-full h-full object-cover brightness-75 transition-all duration-700 ease-out group-hover:scale-105 group-hover:brightness-95" />}
        <div className="absolute inset-0 bg-gradient-to-t from-base/90 via-base/20 to-transparent" />
        <div className="absolute top-4 sm:top-6 left-5 sm:left-7 font-mono text-[10px] tracking-[0.26em] text-brass uppercase">{count(photos.length)} FRAMES</div>
        <div className="absolute bottom-4 sm:bottom-6 left-5 sm:left-7 right-5 sm:right-7 flex items-end justify-between gap-4">
          <div>
            <div className="font-display italic text-5xl md:text-6xl font-light leading-none text-ink group-hover:text-brass transition-colors">{collection.year}</div>
            <p className="mt-2 font-mono text-[10px] tracking-[0.22em] text-ink/75 uppercase">{collection.meta}</p>
          </div>
          <span className="font-mono text-xs tracking-[0.2em] text-ink/80 group-hover:translate-x-1 transition-transform">ENTER →</span>
        </div>
      </div>
    </button>
  );
}

export function PhotoCard({ photo, archive = false, category, deferred = false }) {
  const badgeClass = category?.id === 'motion' ? 'text-red-300 border-red-400/35'
    : category?.id === 'film' ? 'text-brass border-brass/35' : 'text-ink/80 border-white/15';
  const year = archive && /^\d{4}$/.test(photo.group) ? photo.group : '';
  const tag = year ? category?.label : photo.tag || category?.label;
  return (
    <a href={photo.image.url} className={`${archive ? 'archive-card ' : ''}surface-card rounded-xl overflow-hidden group interactive flex flex-col text-left`}
      data-type={photo.categoryId || ''} data-photo-id={photo.id} data-cursor="view"
      data-cursor-text={archive ? category?.id === 'motion' ? 'PLAY' : 'VIEW' : 'EXIF'}>
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-panel">
        {archive && (
          <div className="absolute inset-x-3.5 top-3.5 z-10 flex flex-wrap items-start gap-2 font-mono text-[9px] tracking-[0.2em]">
            {tag && <span className={`max-w-full truncate px-2.5 py-1 rounded-full bg-base/80 border ${badgeClass} uppercase`}>{tag}</span>}
            {year && <span className="shrink-0 ml-auto px-2.5 py-1 rounded-full bg-base/80 border border-brass/35 text-brass">{year} 年度</span>}
          </div>
        )}
        <GalleryImage image={photo.image} alt={photo.title} deferred={deferred} sizes="(min-width: 1024px) min(30vw, 450px), (min-width: 640px) 45vw, calc(100vw - 40px)"
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
      </div>
      <div className="p-5 w-full flex items-end justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl font-light tracking-wide text-ink group-hover:text-brass transition-colors">{photo.title}</h3>
          <p className="mt-1 font-mono text-[10px] tracking-[0.18em] text-dim">{[photo.camera, photo.location].filter(Boolean).join(' · ')}</p>
        </div>
        <span className="font-mono text-[10px] tracking-[0.2em] text-dim">{photo.date}</span>
      </div>
    </a>
  );
}
