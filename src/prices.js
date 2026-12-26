/* The prices that Stripe charges. Change them here, on the home page and in the portal together. */
export const SV = { site: ['Website', 129, 500], google: ['Google listing', 99, 200], booking: ['Booking and invoices', 229, 550], calls: ['Calls, texts and chat', 269, 600], follow: ['Quote and invoice follow-ups', 129, 200], reviews: ['Reminders and reviews', 129, 250], ads: ['Google Ads', 399, 600], social: ['Social and email', 249, 350], priority: ['Priority support', 129, 0] };
export const ALL = Object.keys(SV);
export const NEEDS = { calls: 'booking', follow: 'booking', reviews: 'booking' };
export const PL = [['Get Found', 199, 600, ['site', 'google']], ['Get Booked', 399, 1200, ['site', 'google', 'booking']], ['Never Miss a Call', 649, 1800, ['site', 'google', 'booking', 'calls', 'follow']], ['Front Office', 1299, 3000, ALL]];
/* The tap-to-review set is free with these two packages. */
export const DEAL = ['Never Miss a Call', 'Front Office'];
/* Opening offer: half off setup on any package for the first FIRST clients. The server counts them. */
export const FIRST = 5, half = (x) => Math.round(x / 2);
/* Contracts are a choice. Months: percent off every month. Month to month (0) is the standard. */
export const TERMS = { 0: 0, 3: 10, 6: 15, 12: 20 }, cut = (x, t) => Math.round(x * (100 - (TERMS[t] || 0)) / 100);
/* Tap-to-review set: one counter stand and two cards. */
export const TAP = 49;
/* o.half: one of the first clients, so package setup is half off. o.term: 0, 3, 6 or 12 months. base is the month to month price and full is the regular setup fee. */
export function price(ids, o = {}) {
  ids = ALL.filter((s) => Array.isArray(ids) && ids.includes(s));
  if (!ids.length || ids.some((s) => NEEDS[s] && !ids.includes(NEEDS[s]))) return null;
  /* A package inside the choice is charged as that package, with the extras added at their own price. */
  const fit = PL.filter((p) => p[3].every((s) => ids.includes(s))).pop(), extra = ids.filter((s) => !fit || !fit[3].includes(s)), add = (k) => extra.reduce((t, s) => t + SV[s][k], 0);
  /* Each line is rounded by itself, so the lines always add up to the total. */
  const base = (fit ? fit[1] : 0) + add(1), full = (fit ? fit[2] : 0) + add(2), low = (fit ? cut(fit[1], o.term) : 0) + extra.reduce((t, s) => t + cut(SV[s][1], o.term), 0);
  return { name: fit ? [fit[0], ...extra.map((s) => SV[s][0])].join(' plus ') : 'Single services', mo: low, base, fee: fit && o.half ? half(fit[2]) + add(2) : full, full, half: !!fit && !!o.half, tap: !!fit && DEAL.includes(fit[0]), svc: ids };
}
/* If a package covers everything chosen for less, or for no more than $10 extra, say so. */
export function better(ids, o = {}) {
  const now = price(ids, o); if (!now) return null; let best = null;
  PL.forEach((p) => { const all = ALL.filter((s) => ids.includes(s) || p[3].includes(s)), x = price(all, o); if (all.length > ids.length && x.mo <= now.mo + 10 && (!best || x.mo < best.mo)) best = { ...x, gain: all.filter((s) => !ids.includes(s)).map((s) => SV[s][0]), save: now.mo - x.mo }; });
  return best;
}
/* The one-time marketing checkup. The full price comes off the setup fee for 30 days after the report is sent. */
export const CHECKUP = 199, CREDIT_DAYS = 30;
