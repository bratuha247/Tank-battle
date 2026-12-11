import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Coins,
  Gem,
  Gift,
  Heart,
  Map,
  Pause,
  Play,
  RotateCcw,
  Settings,
  Shield,
  ShoppingCart,
  Star,
  Trophy,
  Tv,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { AchievementsModal } from './components/AchievementsModal';
import { CampaignMapModal } from './components/CampaignMapModal';
import { IntroCanvas } from './components/IntroCanvas';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { TankPreviewSvg } from './components/TankPreviewSvg';
import { TouchControls } from './components/TouchControls';
import {
  claimAchievementReward,
  ACHIEVEMENTS,
  isAchievementClaimable,
} from './game/achievements';
import { initializeAdMob, isDeviceOnline, showRewardedAd } from './game/ads';
import { audioEngine } from './game/audio';
import { HudSnapshot, TankBattleEngine } from './game/engine';
import { getMissionById } from './game/missions';
import {
  applyCombatResultToSave,
  canClaimDailyReward,
  claimDailyReward,
  loadSaveData,
  persistSaveData,
  resetSaveData,
} from './game/save';
import {
  computePlayerStats,
  purchasePowerUp,
  purchaseSkin,
  purchaseTank,
  purchaseUpgrade,
} from './game/shop';
import {
  CombatResult,
  GameSettings,
  MissionDef,
  PowerUpDef,
  SaveData,
  ScreenState,
} from './game/types';

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<ScreenState>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1') {
      return 'playing';
    }
    return 'loading';
  });
  const [loadPct, setLoadPct] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [activeMission, setActiveMission] = useState<MissionDef>(() =>
    getMissionById(loadSaveData().highestUnlockedMission)
  );
  const [combatResult, setCombatResult] = useState<CombatResult | null>(null);
  const [adBusy, setAdBusy] = useState(false);
  const [adError, setAdError] = useState<string | null>(null);
  const [hud, setHud] = useState<HudSnapshot>({
    hp: 120,
    maxHp: 120,
    shield: 0,
    maxShield: 0,
    ammo: 12,
    maxAmmo: 12,
    reloading: false,
    rocketReadyPct: 1,
    empReadyPct: 1,
    kills: 0,
    totalEnemies: 3,
    objectiveProgressText: 'Eliminate all enemy armor',
    timeText: '0s',
    waveText: '3 Hostiles',
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<TankBattleEngine | null>(null);
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSaveData(next);
      return next;
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Sync audio settings & initialize AdMob gracefully
  useEffect(() => {
    audioEngine.setSettings(save.settings);
  }, [save.settings]);

  useEffect(() => {
    initializeAdMob().catch(() => {});
  }, []);

  // Mirror screen state to document.body.dataset.state for testability
  useEffect(() => {
    const mapped =
      screen === 'victory' || screen === 'gameover'
        ? 'gameover'
        : screen === 'loading' || screen === 'title'
        ? 'title'
        : screen;
    document.body.dataset.state = mapped;
    document.body.dataset.screen = screen;
  }, [screen]);

  // Loading bar animation before intro appears
  useEffect(() => {
    if (screen !== 'loading') return;
    let pct = 0;
    const timer = window.setInterval(() => {
      pct += 14 + Math.random() * 16;
      if (pct >= 100) {
        setLoadPct(100);
        window.clearInterval(timer);
        window.setTimeout(() => setScreen('title'), 180);
      } else {
        setLoadPct(Math.round(pct));
      }
    }, 80);
    return () => window.clearInterval(timer);
  }, [screen]);

  // Mount isolated simulation engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new TankBattleEngine(canvas, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onMissionEnd: (result) => {
        setCombatResult(result);
        setAdError(null);
        updateSave((prev) => applyCombatResultToSave(prev, result));
        setScreen(result.victory ? 'victory' : 'gameover');
      },
      onUsePowerUpConsumed: (id) => {
        updateSave((prev) => ({
          ...prev,
          powerUps: {
            ...prev.powerUps,
            [id]: Math.max(0, (prev.powerUps[id] || 0) - 1),
          },
          stats: {
            ...prev.stats,
            powerUpsUsed: prev.stats.powerUpsUsed + 1,
          },
        }));
      },
    });
    engineRef.current = engine;

    if (new URLSearchParams(window.location.search).get('autostart') === '1') {
      const s = saveRef.current;
      const mission = getMissionById(s.highestUnlockedMission);
      setActiveMission(mission);
      engine.startMission(mission, computePlayerStats(s), (s.powerUps.extra_life || 0) > 0);
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [updateSave]);

  const deployMission = useCallback((mission: MissionDef) => {
    audioEngine.unlock();
    audioEngine.playUiClick();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const currentSave = saveRef.current;
    const stats = computePlayerStats(currentSave);
    setActiveMission(mission);
    setCombatResult(null);
    setAdError(null);
    setScreen('playing');
    if (currentSave.settings.music) {
      audioEngine.startMusic();
    }
    engineRef.current?.startMission(
      mission,
      stats,
      (currentSave.powerUps.extra_life || 0) > 0
    );
  }, []);

  const handlePause = useCallback(() => {
    if (screen !== 'playing') return;
    audioEngine.playUiClick();
    engineRef.current?.setPaused(true);
    setScreen('paused');
  }, [screen]);

  const handleResume = useCallback(() => {
    if (screen !== 'paused') return;
    audioEngine.playUiClick();
    engineRef.current?.setPaused(false);
    setScreen('playing');
  }, [screen]);

  const handleReturnToMap = useCallback(() => {
    audioEngine.playUiClick();
    audioEngine.stopMusic();
    engineRef.current?.stop();
    setScreen('missions');
  }, []);

  // Global keyboard shortcuts (Enter/Space on Title, Esc/P for Pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        deployMission(getMissionById(saveRef.current.highestUnlockedMission));
      } else if (screen === 'playing' && (e.code === 'Escape' || e.code === 'KeyP')) {
        e.preventDefault();
        handlePause();
      } else if (screen === 'paused' && (e.code === 'Escape' || e.code === 'KeyP')) {
        e.preventDefault();
        handleResume();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, deployMission, handlePause, handleResume]);

  const handleWatchReviveAd = async () => {
    if (adBusy || !engineRef.current?.canRevive()) return;
    setAdBusy(true);
    setAdError(null);
    const res = await showRewardedAd('revive');
    setAdBusy(false);
    if (res.rewarded) {
      updateSave((prev) => ({
        ...prev,
        stats: { ...prev.stats, adsWatched: prev.stats.adsWatched + 1 },
      }));
      setCombatResult(null);
      setScreen('playing');
      engineRef.current?.revivePlayer();
    } else {
      setAdError(res.reason || 'Ad not available');
    }
  };

  const handleShopRewardedAd = async (
    placement: 'bonus_coins' | 'free_repair' | 'free_shield'
  ) => {
    if (adBusy) return;
    setAdBusy(true);
    const res = await showRewardedAd(placement);
    setAdBusy(false);
    if (!res.rewarded) {
      showToast(res.reason || 'Ad not available');
      return;
    }
    const now = Date.now();
    updateSave((prev) => {
      const next = {
        ...prev,
        adCooldowns: { ...prev.adCooldowns, [placement]: now },
        stats: { ...prev.stats, adsWatched: prev.stats.adsWatched + 1 },
      };
      if (placement === 'bonus_coins') {
        next.coins += 500;
        next.stats.totalCoinsEarned += 500;
      } else if (placement === 'free_repair') {
        next.powerUps = {
          ...next.powerUps,
          repair_kit: (next.powerUps.repair_kit || 0) + 1,
        };
      } else if (placement === 'free_shield') {
        next.powerUps = {
          ...next.powerUps,
          shield_boost: (next.powerUps.shield_boost || 0) + 1,
        };
      }
      return next;
    });
    audioEngine.playPowerUp();
    showToast(
      placement === 'bonus_coins'
        ? '+500 Coins Credited!'
        : placement === 'free_repair'
        ? '+1 Free Repair Kit!'
        : '+1 Free Shield Boost!'
    );
  };

  const totalStars = useMemo(
    () => Object.values(save.missionStars).reduce((a, b) => a + b, 0),
    [save.missionStars]
  );

  const claimableAchievementsCount = useMemo(
    () => ACHIEVEMENTS.filter((a) => isAchievementClaimable(save, a)).length,
    [save]
  );

  const playerStats = useMemo(() => computePlayerStats(save), [save]);
  const dailyReady = canClaimDailyReward(save);
  const canShowRevive = Boolean(engineRef.current?.canRevive()) && isDeviceOnline();

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950 select-none">
      {/* Isolated Combat Canvas (always mounted, zero React re-render tearing) */}
      <div
        className={`fixed inset-0 ${
          screen === 'playing' || screen === 'paused' || screen === 'gameover' || screen === 'victory'
            ? 'block'
            : 'hidden'
        }`}
      >
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          className="w-full h-full block"
        />
      </div>

      {/* LOADING SCREEN */}
      {screen === 'loading' && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center p-6">
          <IntroCanvas />
          <div className="relative z-10 flex flex-col items-center max-w-md w-full">
            <h1 className="text-3xl sm:text-4xl font-black tracking-wider text-amber-400 drop-shadow-lg mb-6">
              TANK BATTLE 2D
            </h1>
            <div className="steel-panel rounded-xl p-4 w-full">
              <div className="flex items-center justify-between text-xs font-black tracking-widest text-slate-200 mb-2">
                <span>LOADING ARMORY...</span>
                <span className="tabular-nums">{loadPct}%</span>
              </div>
              <div className="h-5 bg-slate-900 rounded-md overflow-hidden border border-slate-600 p-0.5">
                <div
                  className="h-full hazard-stripes rounded-sm transition-all duration-100"
                  style={{ width: `${loadPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ANIMATED INTRO / MAIN MENU */}
      {screen === 'title' && (
        <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-8">
          <IntroCanvas />

          {/* Top Bar: Equipped Tank + Currency Cluster */}
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="steel-panel rounded-xl px-3.5 py-2 flex items-center gap-3">
              <TankPreviewSvg tank={playerStats.tank} size={52} />
              <div>
                <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                  Active Unit
                </div>
                <div className="text-sm font-black text-white leading-tight">
                  {playerStats.tank.name}
                </div>
              </div>
            </div>

            <div className="steel-panel rounded-xl px-4 py-2 flex items-center gap-4 text-sm sm:text-base font-black tabular-nums">
              <span className="flex items-center gap-1.5 text-amber-400" title="Coins">
                <Coins className="w-5 h-5" />
                {save.coins}
              </span>
              <span className="flex items-center gap-1.5 text-sky-400" title="Gems">
                <Gem className="w-5 h-5" />
                {save.gems}
              </span>
              <span className="flex items-center gap-1.5 text-yellow-300" title="Stars">
                <Star className="w-5 h-5 fill-yellow-300" />
                {totalStars}
              </span>
            </div>
          </div>

          {/* Centerpiece Title Emblem + Menu Grid */}
          <div className="relative z-10 flex flex-col items-center text-center my-auto py-4">
            <svg
              viewBox="0 0 560 110"
              className="w-full max-w-xl logo-animate mb-6"
              role="img"
              aria-label="Tank Battle 2D"
            >
              <defs>
                <linearGradient id="metalText" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="50%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#b45309" />
                </linearGradient>
              </defs>
              <rect
                x="14"
                y="12"
                width="532"
                height="86"
                rx="14"
                fill="rgba(15, 23, 42, 0.84)"
                stroke="#f59e0b"
                strokeWidth="3"
              />
              <circle cx="30" cy="28" r="4" fill="#94a3b8" />
              <circle cx="530" cy="28" r="4" fill="#94a3b8" />
              <circle cx="30" cy="82" r="4" fill="#94a3b8" />
              <circle cx="530" cy="82" r="4" fill="#94a3b8" />
              <text
                x="280"
                y="68"
                textAnchor="middle"
                fill="url(#metalText)"
                stroke="#0f172a"
                strokeWidth="4"
                paintOrder="stroke"
                fontSize="48"
                fontWeight="900"
                letterSpacing="3"
              >
                TANK BATTLE 2D
              </text>
            </svg>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl w-full">
              <button
                type="button"
                data-start="true"
                onClick={() =>
                  deployMission(getMissionById(save.highestUnlockedMission))
                }
                className="rivet-btn btn-green col-span-2 py-4 px-6 rounded-xl font-black text-xl text-white flex items-center justify-center gap-2.5"
              >
                <Play className="w-6 h-6 fill-white" />
                <span>PLAY MISSION {save.highestUnlockedMission}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setScreen('missions');
                }}
                className="rivet-btn btn-blue py-3.5 px-4 rounded-xl font-black text-sm text-white flex items-center justify-center gap-2"
              >
                <Map className="w-5 h-5" />
                <span>MISSIONS</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setScreen('shop');
                }}
                className="rivet-btn btn-amber py-3.5 px-4 rounded-xl font-black text-sm text-slate-950 flex items-center justify-center gap-2"
              >
                <ShoppingCart className="w-5 h-5" />
                <span>SHOP</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setScreen('achievements');
                }}
                className="rivet-btn btn-purple py-3 px-4 rounded-xl font-black text-sm text-white flex items-center justify-center gap-2"
              >
                <Trophy className="w-5 h-5" />
                <span>
                  ACHIEVEMENTS
                  {claimableAchievementsCount > 0 ? ` (${claimableAchievementsCount})` : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setScreen('settings');
                }}
                className="rivet-btn btn-slate py-3 px-4 rounded-xl font-black text-sm text-white flex items-center justify-center gap-2"
              >
                <Settings className="w-5 h-5" />
                <span>SETTINGS</span>
              </button>

              <button
                type="button"
                disabled={!dailyReady}
                onClick={() => {
                  const res = claimDailyReward(save);
                  if (res.success) {
                    updateSave(() => res.save);
                    audioEngine.playPowerUp();
                    showToast(`Daily Reward: +${res.coins} Coins & +${res.gems} Gems!`);
                  }
                }}
                className="rivet-btn btn-amber col-span-2 py-3 px-4 rounded-xl font-black text-sm text-slate-950 flex items-center justify-center gap-2"
              >
                <Gift className="w-5 h-5" />
                <span>{dailyReady ? 'CLAIM DAILY REWARD (+300)' : 'DAILY REWARD CLAIMED'}</span>
              </button>
            </div>
          </div>

          {/* Control Hint Footer */}
          <div className="relative z-10 text-center text-xs text-slate-300 font-semibold tracking-wide">
            WASD / Joystick Move · Mouse / Fire Shoot · Q Rocket · F EMP · Esc Pause
          </div>
        </div>
      )}

      {/* SUB-SCREENS */}
      {screen === 'missions' && (
        <CampaignMapModal
          save={save}
          onBack={() => {
            audioEngine.playUiClick();
            setScreen('title');
          }}
          onStartMission={deployMission}
        />
      )}

      {screen === 'shop' && (
        <ShopModal
          save={save}
          onBack={() => {
            audioEngine.playUiClick();
            setScreen('title');
          }}
          onBuyTank={(tankId) => {
            const res = purchaseTank(save, tankId);
            if (res.success) {
              updateSave(() => res.save);
              audioEngine.playPowerUp();
            }
            showToast(res.message);
          }}
          onBuyUpgrade={(upgradeId) => {
            const res = purchaseUpgrade(save, upgradeId);
            if (res.success) {
              updateSave(() => res.save);
              audioEngine.playPowerUp();
            }
            showToast(res.message);
          }}
          onBuySkin={(skinId) => {
            const res = purchaseSkin(save, skinId);
            if (res.success) {
              updateSave(() => res.save);
              audioEngine.playPowerUp();
            }
            showToast(res.message);
          }}
          onBuyPowerUp={(powerUpId) => {
            const res = purchasePowerUp(save, powerUpId);
            if (res.success) {
              updateSave(() => res.save);
              audioEngine.playPowerUp();
            }
            showToast(res.message);
          }}
          onWatchAdReward={handleShopRewardedAd}
        />
      )}

      {screen === 'achievements' && (
        <AchievementsModal
          save={save}
          onBack={() => {
            audioEngine.playUiClick();
            setScreen('title');
          }}
          onClaim={(id) => {
            const res = claimAchievementReward(save, id);
            if (res.success) {
              updateSave(() => res.save);
              audioEngine.playPowerUp();
              showToast(`Claimed +${res.rewardCoins} Coins & +${res.rewardGems} Gems!`);
            }
          }}
        />
      )}

      {screen === 'settings' && (
        <SettingsModal
          save={save}
          onBack={() => {
            audioEngine.playUiClick();
            setScreen('title');
          }}
          onUpdateSettings={(next: GameSettings) => {
            updateSave((prev) => ({ ...prev, settings: next }));
            audioEngine.playUiClick();
          }}
          onClaimDaily={() => {
            const res = claimDailyReward(save);
            if (res.success) {
              updateSave(() => res.save);
              audioEngine.playPowerUp();
              showToast(`Daily Reward: +${res.coins} Coins & +${res.gems} Gems!`);
            }
          }}
          onResetProgress={() => {
            const fresh = resetSaveData();
            setSave(fresh);
            audioEngine.playUiClick();
            showToast('Campaign progress reset.');
          }}
        />
      )}

      {/* ACTIVE GAMEPLAY HUD */}
      {screen === 'playing' && (
        <>
          <div className="fixed inset-x-0 top-0 z-20 pointer-events-none p-3 flex items-start justify-between gap-3">
            {/* Top-Left Vitality & Ammo Cluster */}
            <div className="steel-panel rounded-xl px-3 py-2 w-52 sm:w-60 space-y-1.5">
              {/* HP Bar */}
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0" />
                <div className="flex-1 h-3 bg-slate-900 rounded-sm overflow-hidden border border-slate-700">
                  <div
                    className="h-full bg-rose-500 transition-all duration-100"
                    style={{ width: `${Math.max(0, Math.round((hud.hp / hud.maxHp) * 100))}%` }}
                  />
                </div>
                <span className="text-xs font-black text-white tabular-nums w-12 text-right">
                  {hud.hp}
                </span>
              </div>

              {/* Shield Bar (if tank/upgrades provide shield) */}
              {hud.maxShield > 0 && (
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-sky-400 fill-sky-400 shrink-0" />
                  <div className="flex-1 h-2.5 bg-slate-900 rounded-sm overflow-hidden border border-slate-700">
                    <div
                      className="h-full bg-sky-400 transition-all duration-100"
                      style={{
                        width: `${Math.max(0, Math.round((hud.shield / hud.maxShield) * 100))}%`,
                      }}
                    />
                  </div>
                  <span className="text-xs font-bold text-sky-300 tabular-nums w-12 text-right">
                    {hud.shield}
                  </span>
                </div>
              )}

              {/* Ammo / Reload Bar */}
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
                <div className="flex-1 h-2.5 bg-slate-900 rounded-sm overflow-hidden border border-slate-700">
                  <div
                    className={`h-full transition-all duration-75 ${
                      hud.reloading ? 'bg-orange-500 animate-pulse' : 'bg-amber-400'
                    }`}
                    style={{
                      width: `${hud.reloading ? 100 : Math.round((hud.ammo / hud.maxAmmo) * 100)}%`,
                    }}
                  />
                </div>
                <span className="text-xs font-bold text-amber-300 tabular-nums w-12 text-right">
                  {hud.reloading ? 'RLD' : `${hud.ammo}/${hud.maxAmmo}`}
                </span>
              </div>
            </div>

            {/* Top-Center Mission Objective */}
            <div className="steel-panel rounded-xl px-4 py-2 text-center hidden sm:block">
              <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                Mission {activeMission.id} · {activeMission.name}
              </div>
              <div className="text-sm font-black text-white tabular-nums">
                {hud.objectiveProgressText} · {hud.timeText}
              </div>
            </div>

            {/* Top-Right Utility Controls (Mute & Pause above Minimap) */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  updateSave((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, sound: !prev.settings.sound },
                  }));
                }}
                className="rivet-btn btn-slate w-10 h-10 rounded-lg flex items-center justify-center text-white"
                aria-label="Toggle Sound"
              >
                {save.settings.sound ? (
                  <Volume2 className="w-5 h-5" />
                ) : (
                  <VolumeX className="w-5 h-5 text-rose-400" />
                )}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handlePause();
                }}
                className="rivet-btn btn-slate w-10 h-10 rounded-lg flex items-center justify-center text-white"
                aria-label="Pause Game"
              >
                <Pause className="w-5 h-5" />
              </button>
            </div>
          </div>

          <TouchControls
            save={save}
            rocketReadyPct={hud.rocketReadyPct}
            empReadyPct={hud.empReadyPct}
            onJoystickMove={(x, y) => engineRef.current?.setJoystickVector(x, y)}
            onFireChange={(firing) => engineRef.current?.setFiringTouch(firing)}
            onFireRocket={() => engineRef.current?.fireRocket()}
            onFireEmp={() => engineRef.current?.fireEmp()}
            onUseRepair={() => engineRef.current?.usePowerUp('repair_kit')}
            onUseShield={() => engineRef.current?.usePowerUp('shield_boost')}
          />
        </>
      )}

      {/* PAUSE MODAL */}
      {screen === 'paused' && (
        <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4">
          <div className="steel-panel rounded-2xl p-6 max-w-sm w-full text-center space-y-3">
            <h2 className="text-2xl font-black text-white">MISSION PAUSED</h2>
            <p className="text-xs font-bold text-amber-400">
              Mission {activeMission.id}: {activeMission.name}
            </p>
            <div className="pt-2 space-y-2.5">
              <button
                type="button"
                onClick={handleResume}
                className="rivet-btn btn-green w-full py-3 rounded-xl font-black text-white flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5 fill-white" />
                <span>RESUME</span>
              </button>
              <button
                type="button"
                onClick={() => deployMission(activeMission)}
                className="rivet-btn btn-amber w-full py-3 rounded-xl font-black text-slate-950 flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-5 h-5" />
                <span>RESTART MISSION</span>
              </button>
              <button
                type="button"
                onClick={handleReturnToMap}
                className="rivet-btn btn-red w-full py-3 rounded-xl font-black text-white flex items-center justify-center gap-2"
              >
                <Map className="w-5 h-5" />
                <span>RETURN TO MAP</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MISSION FAILED / REVIVE MODAL */}
      {screen === 'gameover' && combatResult && (
        <div className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
          <div className="steel-panel rounded-2xl p-6 max-w-md w-full text-center">
            <h2 className="text-3xl font-black text-rose-500">MISSION FAILED</h2>
            <p className="text-sm text-slate-300 mt-1">
              Your tank was destroyed in Mission {combatResult.missionId}.
            </p>

            <div className="grid grid-cols-3 gap-2 my-5 bg-slate-900/80 rounded-xl p-3 text-center tabular-nums">
              <div>
                <div className="text-[11px] text-slate-400 font-bold">KILLS</div>
                <div className="text-lg font-black text-white">{combatResult.kills}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400 font-bold">SURVIVED</div>
                <div className="text-lg font-black text-white">{combatResult.timeElapsed}s</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400 font-bold">DAMAGE</div>
                <div className="text-lg font-black text-white">{combatResult.damageDealt}</div>
              </div>
            </div>

            {adError && (
              <p className="text-xs font-bold text-amber-400 mb-3">{adError}</p>
            )}

            <div className="space-y-2.5">
              {canShowRevive && (
                <button
                  type="button"
                  disabled={adBusy}
                  onClick={handleWatchReviveAd}
                  className="rivet-btn btn-green w-full py-3.5 rounded-xl font-black text-white flex items-center justify-center gap-2"
                >
                  <Tv className="w-5 h-5" />
                  <span>{adBusy ? 'LOADING AD...' : 'WATCH AD TO REVIVE (FULL HP)'}</span>
                </button>
              )}
              <button
                type="button"
                data-start="true"
                onClick={() => deployMission(activeMission)}
                className="rivet-btn btn-amber w-full py-3 rounded-xl font-black text-slate-950 flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-5 h-5" />
                <span>TRY AGAIN</span>
              </button>
              <button
                type="button"
                onClick={handleReturnToMap}
                className="rivet-btn btn-slate w-full py-3 rounded-xl font-black text-white"
              >
                RETURN TO MAP
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY MODAL */}
      {screen === 'victory' && combatResult && (
        <div className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
          <div className="steel-panel rounded-2xl p-6 max-w-md w-full text-center">
            <h2 className="text-3xl font-black text-emerald-400">MISSION COMPLETE</h2>
            <p className="text-sm text-slate-300 mt-1">
              Mission {combatResult.missionId}: {activeMission.name}
            </p>

            {/* Stars */}
            <div className="flex items-center justify-center gap-3 my-4">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-10 h-10 ${
                    combatResult.starsEarned >= s
                      ? 'text-amber-400 fill-amber-400 drop-shadow-lg'
                      : 'text-slate-700'
                  }`}
                />
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2 my-4 bg-slate-900/80 rounded-xl p-3 text-center tabular-nums">
              <div>
                <div className="text-[11px] text-slate-400 font-bold">TIME</div>
                <div className="text-lg font-black text-white">{combatResult.timeElapsed}s</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400 font-bold">KILLS</div>
                <div className="text-lg font-black text-white">{combatResult.kills}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400 font-bold">REWARD</div>
                <div className="text-sm font-black text-amber-400">
                  +{combatResult.coinsEarned}
                  {combatResult.gemsEarned > 0 ? ` · +${combatResult.gemsEarned}G` : ''}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {activeMission.id < 100 && (
                <button
                  type="button"
                  data-start="true"
                  onClick={() => deployMission(getMissionById(activeMission.id + 1))}
                  className="rivet-btn btn-green w-full py-3.5 rounded-xl font-black text-white flex items-center justify-center gap-2"
                >
                  <Play className="w-5 h-5 fill-white" />
                  <span>NEXT MISSION ({activeMission.id + 1})</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleReturnToMap}
                className="rivet-btn btn-blue w-full py-3 rounded-xl font-black text-white"
              >
                RETURN TO MAP
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 steel-panel px-5 py-2.5 rounded-xl text-sm font-black text-amber-300 shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}
