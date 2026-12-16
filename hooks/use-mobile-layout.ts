import { useEffect, useState } from 'react';

// Narrow screens, plus phones held sideways: wide, but too short for the dashboard.
const MOBILE_LAYOUT_QUERY = '(max-width: 49.999rem), (max-width: 63.999rem) and (max-height: 30rem)';

/** Decides which of the two apps is rendered. This is the only place that breakpoint lives. */
export function useMobileLayout() {
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE_LAYOUT_QUERY).matches);

  useEffect(() => {
    const mediaQuery = window.matchMedia(MOBILE_LAYOUT_QUERY);
    let previousWidth = window.innerWidth;

    const updateLayout = () => {
      const widthChanged = window.innerWidth !== previousWidth;
      previousWidth = window.innerWidth;
      // An on-screen keyboard only shrinks the height. Switching apps then would
      // unmount the search field being typed in, so the dashboard scrolls instead.
      setIsMobile((current) => (
        mediaQuery.matches && !current && !widthChanged ? current : mediaQuery.matches
      ));
    };

    updateLayout();
    window.addEventListener('resize', updateLayout);
    return () => window.removeEventListener('resize', updateLayout);
  }, []);

  return isMobile;
}
