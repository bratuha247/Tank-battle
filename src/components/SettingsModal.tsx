import React, { useState } from 'react';
import {
  ChevronLeft,
  Gift,
  Music,
  RotateCcw,
  Settings,
  Smartphone,
  Volume2,
} from 'lucide-react';
import { canClaimDailyReward, getDailyRewardRemainingMs } from '../game/save';
import { GameSettings, SaveData } from '../game/types';

interface Props {
  save: SaveData;
  onBack: () => void;
  onUpdateSettings: (next: GameSettings) => void;
  onClaimDaily: () => void;
  onResetProgress: () => void;
}

export const SettingsModal: React.FC<Props> = ({
  save,
  onBack,
  onUpdateSettings,
  onClaimDaily,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const dailyReady = canClaimDailyReward(save);
  const remHours = Math.ceil(getDailyRewardRemainingMs(save) / 3600000);

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/94 flex flex-col p-3 sm:p-6">
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-700">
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
            <Settings className="w-6 h-6 text-slate-300" />
            <span>SETTINGS & SYSTEM</span>
          </h2>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pt-4 max-w-2xl w-full mx-auto space-y-4 pb-6">
        {/* Audio & Haptics */}
        <div className="steel-panel rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-black text-amber-400 uppercase tracking-wider">
            Audio & Controls
          </h3>

          <ToggleRow
            icon={<Volume2 className="w-5 h-5 text-emerald-400" />}
            label="Sound Effects"
            checked={save.settings.sound}
            onToggle={() =>
              onUpdateSettings({ ...save.settings, sound: !save.settings.sound })
            }
          />
          <ToggleRow
            icon={<Music className="w-5 h-5 text-sky-400" />}
            label="Battle Music"
            checked={save.settings.music}
            onToggle={() =>
              onUpdateSettings({ ...save.settings, music: !save.settings.music })
            }
          />
          <ToggleRow
            icon={<Smartphone className="w-5 h-5 text-amber-400" />}
            label="Vibration Feedback"
            checked={save.settings.vibration}
            onToggle={() =>
              onUpdateSettings({
                ...save.settings,
                vibration: !save.settings.vibration,
              })
            }
          />
        </div>

        {/* Daily Supply Reward */}
        <div className="steel-panel rounded-xl p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <Gift className="w-5 h-5 text-amber-400" />
              <span>Daily Supply Drop</span>
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              Claim +300 Coins & +2 Gems once every 24 hours (100% offline).
            </p>
          </div>
          <button
            type="button"
            disabled={!dailyReady}
            onClick={onClaimDaily}
            className="rivet-btn btn-amber px-4 py-2 rounded-lg text-sm font-black text-slate-950 whitespace-nowrap"
          >
            {dailyReady ? 'CLAIM +300' : `Ready in ${remHours}h`}
          </button>
        </div>

        {/* Android APK Project Info & Credits */}
        <div className="steel-panel rounded-xl p-5 space-y-2">
          <h3 className="text-sm font-black text-sky-400 uppercase tracking-wider">
            Android APK Project Included
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            The complete standalone Capacitor Android APK source project is bundled in{' '}
            <code className="text-amber-300">/tank-battle-2d-apk/</code> with{' '}
            <code className="text-amber-300">AndroidManifest.xml</code>, Gradle build files,
            offline <code className="text-amber-300">www/</code> scripts, AdMob test IDs, and
            full step-by-step APK build instructions.
          </p>
          <p className="text-xs text-slate-400">
            Tank Battle 2D · 100-Mission Offline Campaign · LocalStorage Save
          </p>
        </div>

        {/* Reset Progress */}
        <div className="steel-panel rounded-xl p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-black text-rose-400 flex items-center gap-2">
              <RotateCcw className="w-5 h-5" />
              <span>Reset Campaign Progress</span>
            </h3>
            <p className="text-xs text-slate-300 mt-1">
              Erase all unlocked missions, tanks, coins, gems, and achievements.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="rivet-btn btn-red px-4 py-2 rounded-lg text-sm font-black text-white whitespace-nowrap"
          >
            RESET DATA
          </button>
        </div>
      </div>

      {confirmReset && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="steel-panel rounded-2xl p-6 max-w-sm w-full text-center">
            <h3 className="text-xl font-black text-white">Reset All Progress?</h3>
            <p className="text-sm text-slate-300 mt-2">
              This will permanently clear your 100-mission save data and reset coins to 250.
            </p>
            <div className="flex gap-3 mt-6">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rivet-btn btn-slate flex-1 py-2.5 rounded-xl font-bold text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="rivet-btn btn-red flex-1 py-2.5 rounded-xl font-bold text-white"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const ToggleRow: React.FC<{
  icon: React.ReactNode;
  label: string;
  checked: boolean;
  onToggle: () => void;
}> = ({ icon, label, checked, onToggle }) => (
  <div className="flex items-center justify-between">
    <span className="flex items-center gap-2.5 font-bold text-white text-sm">
      {icon}
      {label}
    </span>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`rivet-btn px-4 py-1.5 rounded-lg text-xs font-black text-white ${
        checked ? 'btn-green' : 'btn-slate'
      }`}
    >
      {checked ? 'ON' : 'OFF'}
    </button>
  </div>
);
