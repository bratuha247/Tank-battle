window.TankAds = (function () {
  /**
   * =========================================================================
   * GOOGLE ADMOB REWARDED VIDEO ADS ONLY (NO BANNERS, NO INTERSTITIALS)
   * =========================================================================
   * Official Google AdMob TEST IDs are configured below.
   * BEFORE RELEASING YOUR APK:
   * 1) Replace APP_ID here and in android/app/src/main/AndroidManifest.xml
   * 2) Replace the three REWARDED_*_ID strings with your real AdMob Ad Unit IDs
   */
  var ADMOB_CONFIG = {
    APP_ID: 'ca-app-pub-3940256099942544~3347511713',
    REWARDED_REVIVE_ID: 'ca-app-pub-3940256099942544/5224354917',
    REWARDED_COINS_ID: 'ca-app-pub-3940256099942544/5224354917',
    REWARDED_POWERUP_ID: 'ca-app-pub-3940256099942544/5224354917',
    IS_TESTING: true
  };

  var COOLDOWNS = {
    revive: 0,
    bonus_coins: 12 * 3600 * 1000,
    free_repair: 4 * 3600 * 1000,
    free_shield: 4 * 3600 * 1000
  };

  var initialized = false;

  function getPlugin() {
    return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob
      ? window.Capacitor.Plugins.AdMob
      : null;
  }

  function isOnline() {
    return typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  }

  function isReady(save, placement) {
    var last = (save.adCooldowns && save.adCooldowns[placement]) || 0;
    return Date.now() - last >= (COOLDOWNS[placement] || 0);
  }

  async function init() {
    var plugin = getPlugin();
    if (!plugin || !isOnline() || initialized) return;
    try {
      await plugin.initialize({ initializeForTesting: ADMOB_CONFIG.IS_TESTING });
      initialized = true;
    } catch (e) {
      // Offline or plugin unavailable: fail silently, never block offline gameplay
    }
  }

  async function showRewarded(placement) {
    if (!isOnline()) {
      return { rewarded: false, reason: 'Ad not available offline' };
    }
    var adId = placement === 'revive'
      ? ADMOB_CONFIG.REWARDED_REVIVE_ID
      : placement === 'bonus_coins'
      ? ADMOB_CONFIG.REWARDED_COINS_ID
      : ADMOB_CONFIG.REWARDED_POWERUP_ID;

    var plugin = getPlugin();
    if (!plugin) {
      // Browser/emulator fallback when Capacitor native bridge is absent
      await new Promise(function (r) { setTimeout(r, 600); });
      return { rewarded: true };
    }

    try {
      await init();
      await plugin.prepareRewardVideoAd({
        adId: adId,
        isTesting: ADMOB_CONFIG.IS_TESTING
      });
      await plugin.showRewardVideoAd();
      return { rewarded: true };
    } catch (e) {
      return { rewarded: false, reason: 'Ad not available' };
    }
  }

  return {
    ADMOB_CONFIG: ADMOB_CONFIG,
    isOnline: isOnline,
    isReady: isReady,
    init: init,
    showRewarded: showRewarded
  };
})();
