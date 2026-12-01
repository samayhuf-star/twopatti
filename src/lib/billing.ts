// 2 Patti Pro plans. Display prices are the fallback used when the store cannot be reached.
// Live localized prices and the real introductory offer come from RevenueCat at runtime.
// Pro is room lighting and advanced stats. It never sells chips or changes a hand.

export const ENTITLEMENT = 'pro';

export const PRODUCT_IDS = {
  weekly: 'twopatti_pro_weekly',
  monthly: 'twopatti_pro_monthly',
  yearly: 'twopatti_pro_yearly',
  lifetime: 'twopatti_pro_lifetime',
} as const;

export type PlanKey = keyof typeof PRODUCT_IDS;

export interface Plan {
  key: PlanKey;
  packageId: '$rc_weekly' | '$rc_monthly' | '$rc_annual' | '$rc_lifetime';
  packageType: 'WEEKLY' | 'MONTHLY' | 'ANNUAL' | 'LIFETIME';
  title: string;
  /** Shown next to the price, for example "/week". */
  period: string;
  /** Used in the renewal sentence: "per week". */
  periodNoun: string;
  fallbackPrice: string;
  /** Trial length shown only when the store cannot be reached. Lifetime is never a trial. */
  fallbackTrialDays: number;
}

export const PLANS: Plan[] = [
  { key: 'weekly', packageId: '$rc_weekly', packageType: 'WEEKLY', title: 'Weekly', period: '/week', periodNoun: 'week', fallbackPrice: '$2.99', fallbackTrialDays: 7 },
  { key: 'monthly', packageId: '$rc_monthly', packageType: 'MONTHLY', title: 'Monthly', period: '/month', periodNoun: 'month', fallbackPrice: '$5.99', fallbackTrialDays: 7 },
  { key: 'yearly', packageId: '$rc_annual', packageType: 'ANNUAL', title: 'Yearly', period: '/year', periodNoun: 'year', fallbackPrice: '$29.99', fallbackTrialDays: 7 },
  { key: 'lifetime', packageId: '$rc_lifetime', packageType: 'LIFETIME', title: 'Lifetime', period: 'one-time', periodNoun: 'once', fallbackPrice: '$39.99', fallbackTrialDays: 0 },
];

export interface IntroOffer {
  price: number;
  periodUnit?: string | null;
  periodNumberOfUnits?: number | null;
}

export interface LiveOffer {
  priceString?: string | null;
  intro?: IntroOffer | null;
}

export interface OfferView {
  price: string;
  trialDays: number;
}

/** Free-trial length in days. A paid intro offer is not a free trial. Unknown units are not called a 7-day trial. */
export function trialDaysFromIntro(intro: IntroOffer | null | undefined): number {
  if (!intro || intro.price > 0) return 0;
  const units = intro.periodNumberOfUnits ?? 0;
  if (units <= 0) return 0;
  const unit = (intro.periodUnit ?? '').toUpperCase();
  if (unit === 'DAY' || unit === 'DAYS') return units;
  if (unit === 'WEEK' || unit === 'WEEKS') return units * 7;
  return 0;
}

/** Live store price and trial when RevenueCat returned a product; otherwise the fallback. */
export function offerView(plan: Plan, live?: LiveOffer | null): OfferView {
  if (!live) return { price: plan.fallbackPrice, trialDays: plan.fallbackTrialDays };
  const price = live.priceString?.trim() || plan.fallbackPrice;
  const trialDays = plan.key === 'lifetime' ? 0 : trialDaysFromIntro(live.intro);
  return { price, trialDays };
}

export function planSubtitle(plan: Plan, view: OfferView): string {
  if (plan.key === 'lifetime') return 'One-time purchase';
  if (view.trialDays > 0) return `${view.trialDays}-day free trial`;
  return `Billed every ${plan.periodNoun}`;
}

export function ctaLabel(plan: Plan, view: OfferView): string {
  if (plan.key === 'lifetime') return 'UNLOCK PRO FOREVER';
  if (view.trialDays > 0) return `START ${view.trialDays}-DAY FREE TRIAL`;
  return `SUBSCRIBE · ${view.price}${plan.period}`;
}

/** Apple subscription disclosure. States the trial, the price charged after it, and auto-renewal. */
export function renewalDisclosure(plan: Plan, view: OfferView): string {
  if (plan.key === 'lifetime') {
    return `One-time payment of ${view.price}. Lifetime Pro does not renew and does not include a free trial.`;
  }
  const renewal =
    'The subscription renews automatically unless you cancel at least 24 hours before the end of the current period. You can manage or cancel in your Apple ID subscription settings.';
  if (view.trialDays > 0) {
    return `Free for ${view.trialDays} days, then ${view.price} per ${plan.periodNoun}. Payment is charged to your Apple ID when the trial ends. ${renewal}`;
  }
  return `${view.price} per ${plan.periodNoun}, charged to your Apple ID. ${renewal}`;
}

export const PRO_NOTE =
  'Pro adds room lighting and advanced stats. It does not include chips and never changes a hand. Chips cannot be bought.';

export function matchesPackage(
  plan: Plan,
  pkg: { identifier: string; packageType: string; productIdentifier: string },
): boolean {
  return pkg.identifier === plan.packageId || pkg.packageType === plan.packageType || pkg.productIdentifier === PRODUCT_IDS[plan.key];
}

/**
 * OneSignal app id. Empty, missing, or the placeholder PENDING means push stays off.
 * The env var wins when it is set, so a build can supply the real id without editing config.
 */
export function resolveOneSignalAppId(envValue: string | undefined, extraValue: unknown): string {
  const env = (envValue ?? '').trim();
  const extra = typeof extraValue === 'string' ? extraValue.trim() : '';
  const raw = env || extra;
  if (!raw || raw.toUpperCase() === 'PENDING') return '';
  return raw;
}

/** Non-Pro players see the paywall after onboarding, before the lobby, once purchases have been checked. */
export function shouldGatePaywall(input: {
  ageConfirmed: boolean;
  onboarded: boolean;
  pendingPaywall: boolean;
  purchasesChecked: boolean;
  isPro: boolean;
}): boolean {
  return input.ageConfirmed && input.onboarded && input.pendingPaywall && input.purchasesChecked && !input.isPro;
}
