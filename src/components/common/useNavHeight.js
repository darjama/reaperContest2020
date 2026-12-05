import * as React from 'react';

// Height of the navbar pinned to the top of the window, for things that stick
// beneath it. It changes as the links wrap.
export default function useNavHeight() {
  const [height, setHeight] = React.useState(0);
  React.useEffect(() => {
    const nav = document.querySelector('.site-nav');
    if (!nav) return;
    const measure = () => setHeight(nav.offsetHeight);
    measure();
    if (window.ResizeObserver) {
      const observer = new window.ResizeObserver(measure);
      observer.observe(nav);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  return height;
}
