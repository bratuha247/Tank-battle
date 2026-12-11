import React from 'react';
import { Award, CheckCircle2, ChevronLeft, Trophy } from 'lucide-react';
import {
  ACHIEVEMENTS,
  getAchievementProgress,
  isAchievementClaimable,
  isAchievementCompleted,
} from '../game/achievements';
import { SaveData } from '../game/types';

interface Props {
  save: SaveData;
  onBack: () => void;
  onClaim: (achievementId: string) => void;
}

export const AchievementsModal: React.FC<Props> = ({ save, onBack, onClaim }) => {
  const completedCount = ACHIEVEMENTS.filter((a) => isAchievementCompleted(save, a)).length;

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
            <Trophy className="w-6 h-6 text-purple-400" />
            <span>ACHIEVEMENTS</span>
          </h2>
        </div>

        <span className="text-sm font-black text-amber-400 tabular-nums">
          {completedCount} / {ACHIEVEMENTS.length} Unlocked
        </span>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pt-4 grid grid-cols-1 md:grid-cols-2 gap-3 pb-4">
        {ACHIEVEMENTS.map((a) => {
          const progress = Math.min(a.target, getAchievementProgress(save, a));
          const pct = Math.round((progress / a.target) * 100);
          const completed = isAchievementCompleted(save, a);
          const claimed = save.claimedAchievements.includes(a.id);
          const claimable = isAchievementClaimable(save, a);

          return (
            <div
              key={a.id}
              className={`steel-panel rounded-xl p-4 flex items-center justify-between gap-4 ${
                claimed ? 'opacity-75' : ''
              }`}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Award
                    className={`w-5 h-5 shrink-0 ${
                      completed ? 'text-amber-400' : 'text-slate-400'
                    }`}
                  />
                  <h3 className="font-black text-white text-base truncate">{a.name}</h3>
                </div>
                <p className="text-xs text-slate-300 mt-1">{a.description}</p>

                <div className="mt-2.5 flex items-center gap-2">
                  <div className="flex-1 h-2.5 bg-slate-900 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${completed ? 'bg-emerald-500' : 'bg-amber-400'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-slate-300 tabular-nums">
                    {progress}/{a.target}
                  </span>
                </div>

                <p className="text-xs font-bold text-amber-300 mt-1.5 tabular-nums">
                  Reward: +{a.rewardCoins} Coins · +{a.rewardGems} Gems
                </p>
              </div>

              <div className="shrink-0">
                {claimed ? (
                  <span className="text-xs font-black text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" />
                    CLAIMED
                  </span>
                ) : claimable ? (
                  <button
                    type="button"
                    onClick={() => onClaim(a.id)}
                    className="rivet-btn btn-green px-3.5 py-2 rounded-lg text-xs font-black text-white"
                  >
                    CLAIM
                  </button>
                ) : (
                  <span className="text-xs font-bold text-slate-400 tabular-nums">{pct}%</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
