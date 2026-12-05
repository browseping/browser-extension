import { useEffect, useState } from 'react';
import { todayKey } from '@/core/time';

export type Route =
  | { view: 'today'; day: string }
  | { view: 'week'; day: string }
  | { view: 'month'; day: string }
  | { view: 'year'; year: number }
  | { view: 'sites' }
  | { view: 'site'; site: string }
  | { view: 'settings' };

export type Navigate = (path: string) => void;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export function parseRoute(hash: string): Route {
  const [view, arg] = hash.replace(/^#?\/?/, '').split('/');
  const day = arg && DAY.test(arg) ? arg : todayKey();
  switch (view) {
    case 'week':
    case 'month':
      return { view, day };
    case 'year':
      return { view: 'year', year: arg && /^\d{4}$/.test(arg) ? Number(arg) : new Date().getFullYear() };
    case 'sites':
      return { view: 'sites' };
    case 'site':
      return arg ? { view: 'site', site: decodeURIComponent(arg) } : { view: 'sites' };
    case 'settings':
      return { view: 'settings' };
    default:
      return { view: 'today', day };
  }
}

export function useHashRoute(): [Route, Navigate] {
  const [route, setRoute] = useState(() => parseRoute(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parseRoute(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return [route, (path) => (window.location.hash = `/${path}`)];
}
