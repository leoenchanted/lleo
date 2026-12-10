import '@fontsource/cormorant-garamond/latin-300.css';
import '@fontsource/cormorant-garamond/latin-400.css';
import '@fontsource/cormorant-garamond/latin-300-italic.css';
import '@fontsource/inter/latin-300.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/space-mono/latin-400.css';
import '@fontsource/space-mono/latin-700.css';
import '@fontsource-variable/noto-serif-sc';
import '@fontsource-variable/noto-sans-sc';
import './gallery.css';

export const metadata = {
  title: 'lleo — Photography',
  description: 'lleo 摄影集 · 2026 年度影像精选、历年合集与分类档案。',
};

export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN" className="dark">
      <body className="font-sans selection:bg-brass/30 selection:text-ink">{children}</body>
    </html>
  );
}
