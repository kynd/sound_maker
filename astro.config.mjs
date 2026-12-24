import { defineConfig } from 'astro/config';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export default defineConfig({
  site: 'https://kynd.github.io',
  base: '/sound_maker',
  output: 'static',
  build: { assets: 'assets' },
  markdown: { remarkPlugins: [remarkMath], rehypePlugins: [rehypeKatex] },
  devToolbar: { enabled: false },
});
