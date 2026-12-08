// Scheduled automatic hunt launch: 11:00 AM Oman time (UTC+4) on 8 Dec 2026.
export const DEFAULT_HUNT_OPEN_AT = '2026-12-08T11:00:00+04:00';
export const HUNT_OPEN_LABEL = '11:00 AM';

export function getHuntOpenAtIso(): string {
 const configured = typeof process !== 'undefined' ? process.env.HUNT_OPEN_AT?.trim() : '';
 if (configured && !Number.isNaN(Date.parse(configured))) {
  return new Date(configured).toISOString();
 }
 return new Date(DEFAULT_HUNT_OPEN_AT).toISOString();
}

export function isHuntOpen(now = Date.now(), openAtIso = getHuntOpenAtIso()): boolean {
 const openMs = Date.parse(openAtIso);
 if (Number.isNaN(openMs)) return true;
 return now >= openMs;
}
