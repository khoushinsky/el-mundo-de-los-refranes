import type { ReactNode } from 'react';

const paths: Record<string, ReactNode> = {
  book: <><path d="M3 5c3.8-1.2 6.2-.7 9 1.2C14.8 4.3 17.2 3.8 21 5v14c-3.8-1.2-6.2-.7-9 1.2C9.2 18.3 6.8 17.8 3 19Z"/><path d="M12 6.2V20m-6-11h3m-3 4h3m6-4h3m-3 4h3"/></>,
  map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"/></>,
  compass: <><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/></>,
  bag: <><path d="M7 6h10l2 4 1 10H4l1-10 2-4Zm2 0V4c0-2 6-2 6 0v2M4 12h16m-10-1v4h4v-4"/></>,
  gear: <><path d="m10 2-.7 3-1.4.6-2.7-1.4-2.6 2.6L4 9.5 3.4 11 .5 12l.5 3 3 .5.8 1.3-1.2 2.9 2.8 2 2.4-1.8 1.5.5 1 2.6 3.4-.3.5-2.8 1.4-.8 2.8 1.1 2.2-2.6-1.8-2.4.5-1.5 2.8-1V9.5l-2.8-.5-.8-1.4.9-2.8-2.5-2.1-2.4 1.8-1.5-.4L13 2Z" transform="translate(1.4 1.4) scale(.87)"/><circle cx="12" cy="12" r="3"/></>,
  sound: <><path d="M3 9h4l5-4v14l-5-4H3zM16 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14"/></>,
  muted: <><path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/></>,
  save: <><path d="M4 3h13l3 3v15H4Zm4 0v7h8V3M8 21v-7h8v7"/></>,
  key: <><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h1m4 0h1m4 0h1M6 13h1m4 0h1m4 0h1m-8 3h6"/></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  chevron: <path d="m9 6 6 6-6 6"/>,
  pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  flag: <><path d="M5 22V3m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/></>,
  sparkle: <><path d="M12 2c-.9 5.2-3 7.5-8 8.5 5 1 7.1 3.3 8 8.5.9-5.2 3-7.5 8-8.5-5-1-7.1-3.3-8-8.5ZM5 17v5m-2.5-2.5h5M19 2v5m-2.5-2.5h5"/></>,
  feather: <><path d="M4 21c5-8 9-9 14-16-8 0-12 3-12 10m0 2c7 1 11-4 14-12"/></>,
  tent: <><path d="m2 20 10-16 10 16Zm7 0 3-6 3 6m-6-17 3 3 3-3"/></>,
  moon: <path d="M20 15.5A9 9 0 1 1 8.5 4 7 7 0 0 0 20 15.5Z"/>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.5"/></>,
};

export function Icon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>{paths[name]}</svg>;
}

export function Pixel({ name }: { name: 'coin' | 'seal' | 'sparkle' | 'leaf' }) {
  if (name === 'coin') return <svg viewBox="0 0 16 16" width="17" height="17" aria-hidden="true" shapeRendering="crispEdges">
    <path fill="#906433" d="M5 1h6v2h2v2h2v6h-2v2h-2v2H5v-2H3v-2H1V5h2V3h2z"/>
    <path fill="#f6ce71" d="M5 3h6v2h2v6h-2v2H5v-2H3V5h2z"/>
    <path fill="#fff0b1" d="M5 4h5v2H5v4H4V6h1z"/><path fill="#c18642" d="M8 5h2v6H8z"/>
  </svg>;
  if (name === 'seal') return <svg width="23" height="23" viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
    <path d="M6 1h4v2h2v2h2v6h-2v2h-2v2H6v-2H4v-2H2V5h2V3h2z" fill="currentColor"/>
    <path d="M7 4h2v3h3v2H9v3H7V9H4V7h3z" fill="var(--seal-center, #f2e3bb)"/>
  </svg>;
  return <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" shapeRendering="crispEdges">
    {name === 'sparkle' ? <path d="M7 1h2v4h2v2h4v2h-4v2H9v4H7v-4H5V9H1V7h4V5h2z" fill="currentColor"/>
      : <path d="M13 2v6h-2v3H8v2H4v-2H2v-2h2V6h3V4h4V2zM3 12h2v2H3z" fill="currentColor"/>}
  </svg>;
}
