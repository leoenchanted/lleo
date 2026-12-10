'use client';

import { useEffect, useRef, useState } from 'react';
import { trackPageView } from './browser';

const refreshInterval = 30_000;
const format = new Intl.NumberFormat('zh-CN');
const metrics = [
  ['todayVisitors', '今日访客'],
  ['todayViews', '今日浏览'],
  ['totalViews', '累计浏览'],
];

export function GalleryStats({ trackingEnabled }) {
  const section = useRef(null);
  const [stats, setStats] = useState(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (trackingEnabled) trackPageView();
    const controller = new AbortController();
    let visible = false;
    let pending = false;
    let lastRead = -Infinity;
    let timer;

    function schedule() {
      clearTimeout(timer);
      if (visible && !document.hidden && !controller.signal.aborted) {
        const delay = Math.max(0, refreshInterval - (performance.now() - lastRead));
        timer = setTimeout(refresh, delay);
      }
    }

    async function refresh() {
      if (!visible || document.hidden || pending || controller.signal.aborted) return;
      pending = true;
      lastRead = performance.now();
      try {
        const response = await fetch('/api/analytics', { credentials: 'omit', signal: controller.signal });
        if (!response.ok) throw new Error('Statistics unavailable');
        setStats(await response.json());
        setUnavailable(false);
      } catch {
        if (!controller.signal.aborted) setUnavailable(true);
      } finally {
        pending = false;
        schedule();
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }, { rootMargin: '120px 0px' });
    observer.observe(section.current);
    document.addEventListener('visibilitychange', schedule);
    return () => {
      controller.abort();
      observer.disconnect();
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [trackingEnabled]);

  return (
    <section ref={section} aria-label="访问统计"
      className="grid items-center gap-5 border-t border-white/10 py-7 sm:grid-cols-[minmax(7rem,1fr)_minmax(0,3fr)] sm:gap-8 md:py-8">
      <div>
        <h4 className="text-xs tracking-[0.16em] text-ink/85">访问统计</h4>
        {unavailable && <p className="mt-2 text-[10px] text-dim">暂时无法更新</p>}
      </div>
      <dl className="grid grid-cols-3 gap-3 sm:gap-5">
        {metrics.map(([key, label]) => (
          <div key={key} className="min-w-0 border-l border-white/10 pl-3 sm:pl-5">
            <dt className="text-[10px] tracking-wide text-dim sm:text-xs">{label}</dt>
            <dd className="mt-1 break-words font-display text-2xl font-light tabular-nums leading-tight text-brass sm:text-3xl">
              {stats ? format.format(stats[key]) : '—'}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
