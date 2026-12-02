import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function ScrollToTop() {
  const location = useLocation();

  useLayoutEffect(() => {
    const modalRoute = location.pathname === '/login' || location.pathname === '/register';
    if (!modalRoute && !location.state?.preserveScroll) window.scrollTo(0, 0);
  }, [location.pathname, location.key, location.state]);

  return null;
}
