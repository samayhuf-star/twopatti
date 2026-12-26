// Android is 100% free with ads: everyone has every Pro feature (room lighting, advanced stats)
// and there are no purchases. iOS keeps src/lib/pro.tsx (RevenueCat) unchanged.
import { ReactNode } from 'react';
import type { OfferView, Plan } from './billing';

export type PurchaseResult = 'ok' | 'cancelled' | 'unavailable' | 'error';

interface Pro {
  isPro: boolean;
  checked: boolean;
  available: boolean;
  offerFor: (p: Plan) => OfferView;
  purchase: (p: Plan) => Promise<PurchaseResult>;
  restore: () => Promise<boolean>;
}

const FREE: Pro = {
  isPro: true,
  checked: true,
  available: false,
  offerFor: () => ({ price: '', period: '', trialDays: 0 }) as unknown as OfferView,
  purchase: async () => 'unavailable',
  restore: async () => true,
};

export function ProProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function usePro(): Pro {
  return FREE;
}

export type { Plan };
