const config = {
  output: 'export',
  devIndicators: false,
  poweredByHeader: false,
  ...(process.env.NODE_ENV === 'development' ? { distDir: '.next-local' } : {}),
};

export default config;
