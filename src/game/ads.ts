import { SaveData } from './types';

/**
 * Google AdMob Rewarded Video Ads Integration (Rewarded Ads ONLY — no banners or interstitials).
 * Official Google AdMob TEST IDs are pre-configured below.
 * Replace with your production AdMob App ID & Rewarded Ad Unit IDs before publishing to Google Play.
 */
export const ADMOB_CONFIG = {
  // Official Google Test App ID (also declared in AndroidManifest.xml):
  APP_ID: 'ca-app-pub-3940256099942544~3347511713',
  // Official Google Test Rewarded Video Ad Unit IDs:
  REWARDED_REVIVE_ID: 'ca-app-pub-3940256099942544/5224354917',
  REWARDED_COINS_ID: 'ca-app-pub-3940256099942544/5224354917',
  REWARDED_POWERUP_ID: 'ca-app-pub-3940256099942544/5224354917',
};

export type AdPlacement = 'revive' | 'bonus_coins' | 'free_repair' | 'free_shield';

const COOLDOWN_MS: Record<AdPlacement, number> = {
  revive: 0,
  bonus_coins: 12 * 60 * 60 * 1000, // 12h cooldown
  free_repair: 4 * 60 * 60 * 1000,  // 4h cooldown
  free_shield: 4 * 60 * 60 * 1000,  // 4h cooldown
};

export function isAdPlacementReady(save: SaveData, placement: AdPlacement, now = Date.now()): boolean {
  const last = save.adCooldowns[placement] || 0;
  return now - last >= COOLDOWN_MS[placement];
}

export function getAdCooldownRemainingMs(save: SaveData, placement: AdPlacement, now = Date.now()): number {
  const last = save.adCooldowns[placement] || 0;
  return Math.max(0, COOLDOWN_MS[placement] - (now - last));
}

export function isDeviceOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

export interface RewardedAdResult {
  rewarded: boolean;
  reason?: string;
}

interface CapacitorAdMobPlugin {
  initialize: (opts: { initializeForTesting?: boolean }) => Promise<void>;
  prepareRewardVideoAd: (opts: { adId: string; isTesting?: boolean }) => Promise<void>;
  showRewardVideoAd: () => Promise<{ type?: string; amount?: number }>;
}

function getNativeAdMobPlugin(): CapacitorAdMobPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as { Capacitor?: { Plugins?: { AdMob?: CapacitorAdMobPlugin } } }).Capacitor;
  return cap?.Plugins?.AdMob || null;
}

export async function initializeAdMob(): Promise<void> {
  const plugin = getNativeAdMobPlugin();
  if (!plugin || !isDeviceOnline()) return;
  try {
    await plugin.initialize({ initializeForTesting: true });
  } catch {
    // Graceful offline fallback — never block game startup
  }
}

export async function showRewardedAd(placement: AdPlacement): Promise<RewardedAdResult> {
  if (!isDeviceOnline()) {
    return { rewarded: false, reason: 'Ad not available offline' };
  }

  const adId =
    placement === 'revive'
      ? ADMOB_CONFIG.REWARDED_REVIVE_ID
      : placement === 'bonus_coins'
      ? ADMOB_CONFIG.REWARDED_COINS_ID
      : ADMOB_CONFIG.REWARDED_POWERUP_ID;

  const plugin = getNativeAdMobPlugin();
  if (plugin) {
    try {
      await plugin.prepareRewardVideoAd({ adId, isTesting: true });
      await plugin.showRewardVideoAd();
      return { rewarded: true };
    } catch {
      return { rewarded: false, reason: 'Ad not available right now' };
    }
  }

  // Web preview / test simulation when running outside Android Capacitor shell
  await new Promise((resolve) => setTimeout(resolve, 700));
  return { rewarded: true };
}
