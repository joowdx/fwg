// Markdown bodies for blog posts and services. Body images sit below the fold, so they load lazily.
import { Marked, Renderer } from 'marked';

const md = new Marked({
  renderer: {
    image(token) {
      return Renderer.prototype.image.call(this, token).replace('<img ', '<img loading="lazy" decoding="async" ');
    },
  },
});

export const renderMarkdown = (text: string) => md.parse(text, { async: false });
