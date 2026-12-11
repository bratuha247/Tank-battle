import React, { useState } from 'react';
import {
  Check,
  ChevronLeft,
  Coins,
  Gem,
  Palette,
  Shield,
  ShoppingCart,
  Tv,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  getAdCooldownRemainingMs,
  isAdPlacementReady,
  isDeviceOnline,
} from '../game/ads';
import {
  getUpgradePrice,
  POWERUPS,
  SKINS,
  TANKS,
  UPGRADES,
} from '../game/shop';
import { PowerUpDef, SaveData } from '../game/types';
import { TankPreviewSvg } from './TankPreviewSvg';

type ShopTab = 'tanks' | 'weapons' | 'armor' | 'skins' | 'powerups';

interface PendingConfirm {
  title: string;
  priceText: string;
  onConfirm: () => void;
}

interface Props {
  save: SaveData;
  onBack: () => void;
  onBuyTank: (tankId: string) => void;
  onBuyUpgrade: (upgradeId: string) => void;
  onBuySkin: (skinId: string) => void;
  onBuyPowerUp: (powerUpId: PowerUpDef['id']) => void;
  onWatchAdReward: (placement: 'bonus_coins' | 'free_repair' | 'free_shield') => void;
}

export const ShopModal: React.FC<Props> = ({
  save,
  onBack,
  onBuyTank,
  onBuyUpgrade,
  onBuySkin,
  onBuyPowerUp,
  onWatchAdReward,
}) => {
  const [tab, setTab] = useState<ShopTab>('tanks');
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);
  const online = isDeviceOnline();

  const coinsAdReady = isAdPlacementReady(save, 'bonus_coins');
  const repairAdReady = isAdPlacementReady(save, 'free_repair');
  const shieldAdReady = isAdPlacementReady(save, 'free_shield');

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/94 flex flex-col p-3 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="rivet-btn btn-slate px-3 py-2 rounded-lg text-sm font-bold text-white flex items-center gap-1.5"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-amber-400" />
            <span>ARMORY & GARAGE SHOP</span>
          </h2>
        </div>

        <div className="flex items-center gap-4 font-black text-sm sm:text-base tabular-nums">
          <span className="flex items-center gap-1.5 text-amber-400">
            <Coins className="w-5 h-5" />
            {save.coins}
          </span>
          <span className="flex items-center gap-1.5 text-sky-400">
            <Gem className="w-5 h-5" />
            {save.gems}
          </span>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto py-3 shrink-0">
        {(
          [
            ['tanks', 'Tanks (8)'],
            ['weapons', 'Weapons'],
            ['armor', 'Armor'],
            ['skins', 'Skins (5)'],
            ['powerups', 'Power-Ups'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rivet-btn px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap shrink-0 ${
              tab === id ? 'btn-amber text-slate-950' : 'btn-slate text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Free Rewarded Ad Offers Strip (Hidden/Disabled gracefully if offline) */}
      {online && (
        <div className="steel-panel rounded-xl p-3 mb-3 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
            <Tv className="w-4 h-4 text-emerald-400" />
            Optional Supply Drops (Rewarded Video)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!coinsAdReady}
              onClick={() => onWatchAdReward('bonus_coins')}
              className="rivet-btn btn-green px-3 py-1.5 rounded-lg text-xs font-bold text-white whitespace-nowrap"
            >
              {coinsAdReady
                ? 'Watch Ad: +500 Coins'
                : `Coins (${Math.ceil(getAdCooldownRemainingMs(save, 'bonus_coins') / 3600000)}h)`}
            </button>
            <button
              type="button"
              disabled={!repairAdReady}
              onClick={() => onWatchAdReward('free_repair')}
              className="rivet-btn btn-blue px-3 py-1.5 rounded-lg text-xs font-bold text-white whitespace-nowrap"
            >
              {repairAdReady ? 'Watch Ad: Free Repair Kit' : 'Repair Cooldown'}
            </button>
            <button
              type="button"
              disabled={!shieldAdReady}
              onClick={() => onWatchAdReward('free_shield')}
              className="rivet-btn btn-purple px-3 py-1.5 rounded-lg text-xs font-bold text-white whitespace-nowrap"
            >
              {shieldAdReady ? 'Watch Ad: Free Shield' : 'Shield Cooldown'}
            </button>
          </div>
        </div>
      )}

      {/* Shop Content */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        {tab === 'tanks' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 pb-4">
            {TANKS.map((t) => {
              const owned = save.ownedTanks.includes(t.id);
              const equipped = save.equippedTank === t.id;
              const canAfford = save.coins >= t.priceCoins && save.gems >= t.priceGems;
              return (
                <div key={t.id} className="steel-panel rounded-xl p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-400">{t.role}</span>
                      {equipped && (
                        <span className="text-xs font-black text-emerald-400 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> EQUIPPED
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-black text-white mt-0.5">{t.name}</h3>
                    <div className="my-2 flex justify-center bg-slate-900/70 rounded-lg py-2">
                      <TankPreviewSvg tank={t} size={110} />
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed min-h-[2.2rem]">
                      {t.description}
                    </p>
                    <div className="mt-3 space-y-1.5 text-xs tabular-nums">
                      <StatBar label="Armor" value={t.armor} max={360} color="bg-rose-500" />
                      <StatBar label="Damage" value={t.damage} max={80} color="bg-amber-500" />
                      <StatBar label="Speed" value={t.speed} max={250} color="bg-emerald-500" />
                      <StatBar label="Fire Rate" value={t.fireRate} max={3.5} color="bg-sky-500" suffix="/s" />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => {
                      if (owned) {
                        onBuyTank(t.id);
                      } else {
                        setConfirm({
                          title: `Purchase ${t.name}?`,
                          priceText: `${t.priceCoins} Coins${t.priceGems > 0 ? ` + ${t.priceGems} Gems` : ''}`,
                          onConfirm: () => {
                            onBuyTank(t.id);
                            setConfirm(null);
                          },
                        });
                      }
                    }}
                    className={`rivet-btn w-full py-2.5 rounded-lg font-black text-sm text-white mt-4 ${
                      equipped ? 'btn-slate' : owned ? 'btn-blue' : 'btn-green'
                    }`}
                  >
                    {equipped
                      ? 'EQUIPPED'
                      : owned
                      ? 'EQUIP TANK'
                      : `${t.priceCoins} Coins${t.priceGems > 0 ? ` + ${t.priceGems} Gems` : ''}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {(tab === 'weapons' || tab === 'armor') && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4">
            {UPGRADES.filter((u) => u.category === tab).map((u) => {
              const lvl = save.upgrades[u.id] || 0;
              const isMax = lvl >= u.maxLevel;
              const price = getUpgradePrice(u, lvl);
              const canAfford = save.coins >= price;

              return (
                <div key={u.id} className="steel-panel rounded-xl p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-black text-white flex items-center gap-2">
                        {tab === 'weapons' ? (
                          <Zap className="w-5 h-5 text-amber-400" />
                        ) : (
                          <Shield className="w-5 h-5 text-sky-400" />
                        )}
                        {u.name}
                      </h3>
                      <span className="text-sm font-black text-emerald-400 tabular-nums">
                        Lv.{lvl} / {u.maxLevel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-1.5">{u.description}</p>
                    <div className="mt-3 flex gap-1.5">
                      {Array.from({ length: u.maxLevel }, (_, i) => (
                        <div
                          key={i}
                          className={`h-2.5 flex-1 rounded-sm ${
                            i < lvl ? 'bg-amber-400' : 'bg-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs font-bold text-sky-300 mt-2">{u.statLabel}</p>
                  </div>

                  <button
                    type="button"
                    disabled={isMax || !canAfford}
                    onClick={() =>
                      setConfirm({
                        title: `Upgrade ${u.name} to Lv.${lvl + 1}?`,
                        priceText: `${price} Coins`,
                        onConfirm: () => {
                          onBuyUpgrade(u.id);
                          setConfirm(null);
                        },
                      })
                    }
                    className={`rivet-btn w-full py-2.5 rounded-lg font-black text-sm text-white mt-4 ${
                      isMax ? 'btn-slate' : 'btn-amber'
                    }`}
                  >
                    {isMax ? 'MAX LEVEL' : `UPGRADE · ${price} Coins`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'skins' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-4">
            {SKINS.map((s) => {
              const owned = save.ownedSkins.includes(s.id);
              const equipped = save.equippedSkin === s.id;
              const canAfford = save.coins >= s.priceCoins && save.gems >= s.priceGems;
              return (
                <div key={s.id} className="steel-panel rounded-xl p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-black text-white flex items-center gap-2">
                        <Palette className="w-4 h-4 text-amber-400" />
                        {s.name}
                      </h3>
                      {equipped && <span className="text-xs font-bold text-emerald-400">ACTIVE</span>}
                    </div>
                    <div className="my-3 h-14 rounded-lg border border-slate-600 flex overflow-hidden">
                      <div className="flex-1" style={{ backgroundColor: s.primaryColor }} />
                      <div className="w-1/3" style={{ backgroundColor: s.secondaryColor }} />
                    </div>
                    <p className="text-xs text-slate-300">{s.description}</p>
                  </div>

                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => {
                      if (owned) {
                        onBuySkin(s.id);
                      } else {
                        setConfirm({
                          title: `Unlock ${s.name} Camo?`,
                          priceText: `${s.priceCoins} Coins${s.priceGems > 0 ? ` + ${s.priceGems} Gems` : ''}`,
                          onConfirm: () => {
                            onBuySkin(s.id);
                            setConfirm(null);
                          },
                        });
                      }
                    }}
                    className={`rivet-btn w-full py-2.5 rounded-lg font-black text-sm text-white mt-4 ${
                      equipped ? 'btn-slate' : owned ? 'btn-blue' : 'btn-green'
                    }`}
                  >
                    {equipped
                      ? 'EQUIPPED'
                      : owned
                      ? 'APPLY SKIN'
                      : `${s.priceCoins} Coins${s.priceGems > 0 ? ` + ${s.priceGems} Gems` : ''}`}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'powerups' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pb-4">
            {POWERUPS.map((p) => {
              const count = save.powerUps[p.id] || 0;
              const canAfford = save.coins >= p.priceCoins;
              return (
                <div key={p.id} className="steel-panel rounded-xl p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-black text-white flex items-center gap-2">
                        <Wrench className="w-4 h-4" style={{ color: p.color }} />
                        {p.name}
                      </h3>
                      <span className="text-sm font-black text-amber-300 tabular-nums">
                        Owned: {count}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-2">{p.description}</p>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() =>
                      setConfirm({
                        title: `Buy 1x ${p.name}?`,
                        priceText: `${p.priceCoins} Coins`,
                        onConfirm: () => {
                          onBuyPowerUp(p.id);
                          setConfirm(null);
                        },
                      })
                    }
                    className="rivet-btn btn-green w-full py-2.5 rounded-lg font-black text-sm text-white mt-4"
                  >
                    BUY · {p.priceCoins} Coins
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Purchase Confirmation Popup */}
      {confirm && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="steel-panel rounded-2xl p-6 max-w-sm w-full text-center">
            <h3 className="text-xl font-black text-white">{confirm.title}</h3>
            <p className="text-amber-400 font-bold text-base mt-2 tabular-nums">
              Cost: {confirm.priceText}
            </p>
            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={() => setConfirm(null)}
                className="rivet-btn btn-slate flex-1 py-2.5 rounded-xl font-bold text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirm.onConfirm}
                className="rivet-btn btn-green flex-1 py-2.5 rounded-xl font-bold text-white"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const StatBar: React.FC<{
  label: string;
  value: number;
  max: number;
  color: string;
  suffix?: string;
}> = ({ label, value, max, color, suffix = '' }) => {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div>
      <div className="flex justify-between text-slate-300 mb-0.5">
        <span>{label}</span>
        <span>
          {value}
          {suffix}
        </span>
      </div>
      <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};
