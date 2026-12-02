// 2 Patti Pro through RevenueCat. If the iOS or Android public SDK key is missing, the SDK is
// skipped and the paywall shows the fallback prices. Chips cannot be bought.
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import type { CustomerInfo, PurchasesOffering, PurchasesPackage } from 'react-native-purchases';
import { ENTITLEMENT, LiveOffer, OfferView, PLANS, Plan, matchesPackage, offerView } from './billing';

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
  if (Platform.OS === 'android') return (process.env.EXPO_PUBLIC_RC_ANDROID_KEY ?? '').trim();
  if (Platform.OS === 'ios') return (process.env.EXPO_PUBLIC_RC_IOS_KEY ?? '').trim();
  return '';
}

export type PurchaseResult = 'ok' | 'cancelled' | 'unavailable' | 'error';

interface Pro {
  isPro: boolean;
  /** True once we know whether this Apple ID has Pro, or that the store cannot be reached. */
  checked: boolean;
  /** True when RevenueCat is configured on this build. */
  available: boolean;
  offerFor: (p: Plan) => OfferView;
  purchase: (p: Plan) => Promise<PurchaseResult>;
  restore: () => Promise<boolean>;
}

const Ctx = createContext<Pro | null>(null);
let configured = false;

function hasPro(info: CustomerInfo | null | undefined) {
  return !!info?.entitlements.active[ENTITLEMENT];
}

function liveFrom(pkg: PurchasesPackage | null): LiveOffer | null {
  if (!pkg) return null;
  const intro = pkg.product.introPrice;
  return {
    priceString: pkg.product.priceString,
    intro: intro
      ? { price: intro.price, periodUnit: intro.periodUnit, periodNumberOfUnits: intro.periodNumberOfUnits }
      : null,
  };
}

function storeConfigured(): boolean {
  return Platform.OS !== 'web' && !!rcKey() && !!sdk();
}

export function ProProvider({ children }: { children: ReactNode }) {
  const [isPro, setIsPro] = useState(false);
  // No SDK key, web, or a missing native module: there is nothing to wait for.
  const [checked, setChecked] = useState(() => !storeConfigured());
  const [available, setAvailable] = useState(false);
  const [offering, setOffering] = useState<PurchasesOffering | null>(null);

  useEffect(() => {
    const Purchases = sdk();
    const key = rcKey();
    if (!Purchases || !key) return;
    let alive = true;
    const timer = setTimeout(() => {
      if (alive) setChecked(true);
    }, 2500);
    const listener = (info: CustomerInfo) => {
      if (alive) setIsPro(hasPro(info));
    };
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
        if (!alive) return;
        setIsPro(hasPro(info));
        const offs = await Purchases.getOfferings();
        if (alive) setOffering(offs.all['default'] ?? offs.current ?? null);
      } catch {
        // Store unreachable: the paywall keeps the fallback prices and the 7-day trial copy.
      } finally {
        if (alive) setChecked(true);
      }
    })();
    return () => {
      alive = false;
      clearTimeout(timer);
      try {
        Purchases.removeCustomerInfoUpdateListener(listener);
      } catch {
        // ignore
      }
    };
  }, []);

  const packageFor = useCallback(
    (p: Plan) =>
      offering?.availablePackages.find(x =>
        matchesPackage(p, { identifier: x.identifier, packageType: x.packageType, productIdentifier: x.product.identifier }),
      ) ?? null,
    [offering],
  );
  const offerFor = useCallback((p: Plan) => offerView(p, liveFrom(packageFor(p))), [packageFor]);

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
    () => ({ isPro, checked, available, offerFor, purchase, restore }),
    [isPro, checked, available, offerFor, purchase, restore],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePro(): Pro {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePro outside ProProvider');
  return v;
}

export { PLANS };
export type { Plan };
