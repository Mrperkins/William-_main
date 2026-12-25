/* The prices that Stripe charges. Change them here, on the home page and in the portal together. */
export const SV = { site: ['Website', 99, 400], google: ['Google listing', 79, 150], booking: ['Booking and invoices', 179, 450], calls: ['Calls, texts and chat', 199, 500], follow: ['Quote and invoice follow-ups', 99, 150], reviews: ['Reminders and reviews', 99, 200], ads: ['Google Ads', 299, 500], social: ['Social and email', 199, 300], priority: ['Priority support', 99, 0] };
export const ALL = Object.keys(SV);
export const NEEDS = { calls: 'booking', follow: 'booking', reviews: 'booking' };
export const PL = [['Get Found', 149, 500, ['site', 'google']], ['Get Booked', 299, 1000, ['site', 'google', 'booking']], ['Never Miss a Call', 499, 1500, ['site', 'google', 'booking', 'calls', 'follow']], ['Front Office', 999, 2500, ALL]];
/* New Year offer: half off setup on these two packages until the end of January 31, 2027, Central time. */
export const DEAL = ['Never Miss a Call', 'Front Office'];
export const feeOf = (x, name) => DEAL.includes(name) && Date.now() < Date.UTC(2027, 1, 1, 6) ? x / 2 : x;
/* Tap-to-review set: one counter stand and two cards. Free with the DEAL packages. */
export const TAP = 49;
export function price(ids) {
  ids = ALL.filter((s) => Array.isArray(ids) && ids.includes(s));
  if (!ids.length || ids.some((s) => NEEDS[s] && !ids.includes(NEEDS[s]))) return null;
  /* A package inside the choice is charged as that package, with the extras added at their own price. */
  const fit = PL.filter((p) => p[3].every((s) => ids.includes(s))).pop(), extra = ids.filter((s) => !fit || !fit[3].includes(s)), add = (k) => extra.reduce((t, s) => t + SV[s][k], 0);
  return { name: fit ? [fit[0], ...extra.map((s) => SV[s][0])].join(' plus ') : 'Single services', mo: (fit ? fit[1] : 0) + add(1), fee: (fit ? feeOf(fit[2], fit[0]) : 0) + add(2), full: (fit ? fit[2] : 0) + add(2), tap: !!fit && DEAL.includes(fit[0]), svc: ids };
}
/* If a package covers everything chosen for less, or for no more than $10 extra, say so. */
export function better(ids) {
  const now = price(ids); if (!now) return null; let best = null;
  PL.forEach((p) => { const all = ALL.filter((s) => ids.includes(s) || p[3].includes(s)), x = price(all); if (all.length > ids.length && x.mo <= now.mo + 10 && (!best || x.mo < best.mo)) best = { ...x, gain: all.filter((s) => !ids.includes(s)).map((s) => SV[s][0]), save: now.mo - x.mo }; });
  return best;
}
/* The one-time marketing checkup. The full price comes off the setup fee for 30 days after the report is sent. */
export const CHECKUP = 149, CREDIT_DAYS = 30;
