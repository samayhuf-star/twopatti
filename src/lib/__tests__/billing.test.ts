import {
  PLANS,
  ctaLabel,
  matchesPackage,
  offerView,
  planSubtitle,
  renewalDisclosure,
  resolveOneSignalAppId,
  shouldGatePaywall,
  trialDaysFromIntro,
} from '../billing';

const weekly = PLANS[0];
const yearly = PLANS[2];
const lifetime = PLANS[3];

describe('four Pro plans', () => {
  test('fallback prices and 7-day trials match the standard', () => {
    expect(PLANS.map(p => [p.key, p.fallbackPrice, p.fallbackTrialDays])).toEqual([
      ['weekly', '$2.99', 7],
      ['monthly', '$5.99', 7],
      ['yearly', '$29.99', 7],
      ['lifetime', '$39.99', 0],
    ]);
  });

  test('store product ids and RevenueCat packages stay mapped', () => {
    expect(matchesPackage(weekly, { identifier: '$rc_weekly', packageType: 'UNKNOWN', productIdentifier: 'other' })).toBe(true);
    expect(matchesPackage(yearly, { identifier: 'custom', packageType: 'ANNUAL', productIdentifier: 'other' })).toBe(true);
    expect(matchesPackage(lifetime, { identifier: 'custom', packageType: 'UNKNOWN', productIdentifier: 'twopatti_pro_lifetime' })).toBe(true);
    expect(matchesPackage(weekly, { identifier: '$rc_monthly', packageType: 'MONTHLY', productIdentifier: 'twopatti_pro_monthly' })).toBe(false);
  });
});

describe('trial copy', () => {
  test('a one-week free intro is a 7-day trial', () => {
    expect(trialDaysFromIntro({ price: 0, periodUnit: 'WEEK', periodNumberOfUnits: 1 })).toBe(7);
    expect(trialDaysFromIntro({ price: 0, periodUnit: 'DAY', periodNumberOfUnits: 7 })).toBe(7);
  });

  test('a paid intro or a missing offer is not described as a free trial', () => {
    expect(trialDaysFromIntro({ price: 0.99, periodUnit: 'WEEK', periodNumberOfUnits: 1 })).toBe(0);
    expect(trialDaysFromIntro(null)).toBe(0);
    expect(trialDaysFromIntro({ price: 0, periodUnit: 'MONTH', periodNumberOfUnits: 1 })).toBe(0);
  });

  test('fallback copy uses the 7-day trial and the fallback price', () => {
    const view = offerView(weekly);
    expect(planSubtitle(weekly, view)).toBe('7-day free trial');
    expect(ctaLabel(weekly, view)).toBe('START 7-DAY FREE TRIAL');
    const fine = renewalDisclosure(weekly, view);
    expect(fine).toContain('Free for 7 days, then $2.99 per week');
    expect(fine).toContain('Apple ID');
    expect(fine).toContain('renews automatically');
    expect(fine).toContain('24 hours');
  });

  test('a live price replaces the fallback, and a product with no intro does not claim a trial', () => {
    const view = offerView(yearly, { priceString: '₹2,499', intro: null });
    expect(view).toEqual({ price: '₹2,499', trialDays: 0 });
    expect(planSubtitle(yearly, view)).toBe('Billed every year');
    expect(ctaLabel(yearly, view)).not.toContain('FREE TRIAL');
    expect(renewalDisclosure(yearly, view)).not.toContain('free trial');
    expect(renewalDisclosure(yearly, view)).toContain('₹2,499 per year');
  });

  test('lifetime is a one-time purchase with no trial and no renewal', () => {
    const view = offerView(lifetime, { priceString: '$39.99', intro: { price: 0, periodUnit: 'WEEK', periodNumberOfUnits: 1 } });
    expect(view.trialDays).toBe(0);
    const fine = renewalDisclosure(lifetime, view);
    expect(fine).toContain('One-time payment of $39.99');
    expect(fine).toContain('does not renew');
    expect(fine).not.toContain('renews automatically');
    expect(ctaLabel(lifetime, view)).toBe('UNLOCK PRO FOREVER');
  });

  test('plan copy does not make AI or medical claims', () => {
    const banned = /\bAI\b|artificial intelligence|diagnos|medical|treatment|doctor|wellness/i;
    for (const plan of PLANS) {
      const view = offerView(plan);
      expect(renewalDisclosure(plan, view)).not.toMatch(banned);
      expect(planSubtitle(plan, view)).not.toMatch(banned);
    }
  });
});

describe('post-onboarding paywall gate', () => {
  const base = { ageConfirmed: true, onboarded: true, pendingPaywall: true, purchasesChecked: true, isPro: false };
  test('non-Pro players are gated after onboarding', () => {
    expect(shouldGatePaywall(base)).toBe(true);
  });
  test('Pro players, and anyone still in onboarding, are not gated', () => {
    expect(shouldGatePaywall({ ...base, isPro: true })).toBe(false);
    expect(shouldGatePaywall({ ...base, onboarded: false })).toBe(false);
    expect(shouldGatePaywall({ ...base, purchasesChecked: false })).toBe(false);
    expect(shouldGatePaywall({ ...base, pendingPaywall: false })).toBe(false);
  });
});

describe('OneSignal app id', () => {
  const real = '11111111-2222-3333-4444-555555555555';
  test('missing and PENDING ids do nothing', () => {
    expect(resolveOneSignalAppId(undefined, undefined)).toBe('');
    expect(resolveOneSignalAppId('', 'PENDING')).toBe('');
    expect(resolveOneSignalAppId('pending', undefined)).toBe('');
    expect(resolveOneSignalAppId('  ', '  PENDING  ')).toBe('');
  });
  test('the env id wins over config extra', () => {
    expect(resolveOneSignalAppId('d989f8ac-72ea-454a-9bdc-15b3a2a7c559', 'PENDING')).toBe('d989f8ac-72ea-454a-9bdc-15b3a2a7c559');
    expect(resolveOneSignalAppId(undefined, real)).toBe(real);
  });
});
