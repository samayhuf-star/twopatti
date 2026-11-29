// 2 Patti Pro through RevenueCat. Pro is cosmetic and informational only (room lighting themes and
// advanced stats). It never adds chips or changes any game outcome. Chips cannot be bought.
// If EXPO_PUBLIC_RC_IOS_KEY is empty the SDK is skipped and the app runs as the free version.
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import type { CustomerInfo, PurchasesOffering, PurchasesPackage } from 'react-native-purchases';

export const ENTITLEMENT = 'pro';
export const PRODUCT_IDS = {
  weekly: 'twopatti_pro_weekly',
  monthly: 'twopatti_pro_monthly',
  annual: 'twopatti_pro_yearly',
  lifetime: 'twopatti_pro_lifetime',
} as const;

export type PlanKey = keyof typeof PRODUCT_IDS;

export interface Plan {
  key: PlanKey;
  packageId: '$rc_weekly' | '$rc_monthly' | '$rc_annual' | '$rc_lifetime';
  title: string;
  period: string;
  fallbackPrice: string;
  trial: boolean;
}

/** All four plans, with the prices shown when the store cannot be reached. */
export const PLANS: Plan[] = [
  { key: 'weekly', packageId: '$rc_weekly', title: 'Weekly', period: '/week', fallbackPrice: '$2.99', trial: true },
  { key: 'monthly', packageId: '$rc_monthly', title: 'Monthly', period: '/month', fallbackPrice: '$5.99', trial: true },
  { key: 'annual', packageId: '$rc_annual', title: 'Yearly', period: '/year', fallbackPrice: '$29.99', trial: true },
  { key: 'lifetime', packageId: '$rc_lifetime', title: 'Lifetime', period: 'one-time', fallbackPrice: '$39.99', trial: false },
];

type PurchasesModule = typeof import('react-native-purchases');
function sdk(): PurchasesModule['default'] | null {
  if (Platform.OS === 'web') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('react-native-purchases') as PurchasesModule).default;
  } catch {
    return null;
  }
}

function rcKey(): string {
  return (process.env.EXPO_PUBLIC_RC_IOS_KEY ?? '').trim();
}

export type PurchaseResult = 'ok' | 'cancelled' | 'unavailable' | 'error';

interface Pro {
  isPro: boolean;
  /** True when RevenueCat is configured on this build. */
  available: boolean;
  offering: PurchasesOffering | null;
  packageFor: (p: Plan) => PurchasesPackage | null;
  priceFor: (p: Plan) => string;
  purchase: (p: Plan) => Promise<PurchaseResult>;
  restore: () => Promise<boolean>;
}

const Ctx = createContext<Pro | null>(null);
let configured = false;

function hasPro(info: CustomerInfo | null | undefined) {
  return !!info?.entitlements.active[ENTITLEMENT];
}

export function ProProvider({ children }: { children: ReactNode }) {
  const [isPro, setIsPro] = useState(false);
  const [available, setAvailable] = useState(false);
  const [offering, setOffering] = useState<PurchasesOffering | null>(null);

  useEffect(() => {
    const Purchases = sdk();
    const key = rcKey();
    if (!Purchases || !key) return;
    let alive = true;
    const listener = (info: CustomerInfo) => alive && setIsPro(hasPro(info));
    (async () => {
      try {
        if (!configured) {
          Purchases.configure({ apiKey: key });
          configured = true;
        }
        if (!alive) return;
        setAvailable(true);
        Purchases.addCustomerInfoUpdateListener(listener);
        const info = await Purchases.getCustomerInfo();
        if (alive) setIsPro(hasPro(info));
        const offs = await Purchases.getOfferings();
        if (alive) setOffering(offs.all['default'] ?? offs.current ?? null);
      } catch {
        // store unreachable: fallback prices are shown
      }
    })();
    return () => {
      alive = false;
      try {
        Purchases.removeCustomerInfoUpdateListener(listener);
      } catch {
        // ignore
      }
    };
  }, []);

  const packageFor = useCallback(
    (p: Plan) => offering?.availablePackages.find(x => x.identifier === p.packageId || x.product.identifier === PRODUCT_IDS[p.key]) ?? null,
    [offering],
  );
  const priceFor = useCallback((p: Plan) => packageFor(p)?.product.priceString ?? p.fallbackPrice, [packageFor]);

  const purchase = useCallback(
    async (p: Plan): Promise<PurchaseResult> => {
      const Purchases = sdk();
      const pkg = packageFor(p);
      if (!Purchases || !available || !pkg) return 'unavailable';
      try {
        const { customerInfo } = await Purchases.purchasePackage(pkg);
        const ok = hasPro(customerInfo);
        setIsPro(ok);
        return ok ? 'ok' : 'error';
      } catch (e) {
        return (e as { userCancelled?: boolean })?.userCancelled ? 'cancelled' : 'error';
      }
    },
    [available, packageFor],
  );

  const restore = useCallback(async () => {
    const Purchases = sdk();
    if (!Purchases || !available) return false;
    try {
      const ok = hasPro(await Purchases.restorePurchases());
      setIsPro(ok);
      return ok;
    } catch {
      return false;
    }
  }, [available]);

  const value = useMemo<Pro>(
    () => ({ isPro, available, offering, packageFor, priceFor, purchase, restore }),
    [isPro, available, offering, packageFor, priceFor, purchase, restore],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePro(): Pro {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePro outside ProProvider');
  return v;
}
