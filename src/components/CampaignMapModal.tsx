import React, { useMemo, useState } from 'react';
import { ChevronLeft, Lock, Play, Skull, Star } from 'lucide-react';
import { MISSIONS } from '../game/missions';
import { MissionDef, SaveData } from '../game/types';

interface Props {
  save: SaveData;
  onBack: () => void;
  onStartMission: (mission: MissionDef) => void;
}

export const CampaignMapModal: React.FC<Props> = ({ save, onBack, onStartMission }) => {
  const initialChapter = Math.floor((save.highestUnlockedMission - 1) / 10) + 1;
  const [selectedChapter, setSelectedChapter] = useState(initialChapter);
  const [selectedMission, setSelectedMission] = useState<MissionDef>(
    () => MISSIONS.find((m) => m.id === save.highestUnlockedMission) || MISSIONS[0]
  );

  const chapterMissions = useMemo(
    () => MISSIONS.filter((m) => m.chapter === selectedChapter),
    [selectedChapter]
  );

  const totalStars = Object.values(save.missionStars).reduce((acc, s) => acc + s, 0);

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/92 flex flex-col p-3 sm:p-6">
      {/* Top Bar */}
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
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-wide text-white">
              CAMPAIGN MAP · 100 MISSIONS
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-4 text-sm font-bold tabular-nums">
          <span className="flex items-center gap-1 text-amber-400">
            <Star className="w-4 h-4 fill-amber-400" />
            {totalStars} / 300
          </span>
          <span className="text-slate-300">
            Unlocked: {save.highestUnlockedMission}/100
          </span>
        </div>
      </div>

      {/* Chapter Tabs (10 Chapters x 10 Missions) */}
      <div className="flex items-center gap-2 overflow-x-auto py-3 shrink-0">
        {Array.from({ length: 10 }, (_, idx) => {
          const ch = idx + 1;
          const firstMissionId = idx * 10 + 1;
          const chapterUnlocked = save.highestUnlockedMission >= firstMissionId;
          const active = selectedChapter === ch;
          return (
            <button
              key={ch}
              type="button"
              onClick={() => {
                setSelectedChapter(ch);
                const firstInChapter = MISSIONS[idx * 10];
                setSelectedMission(firstInChapter);
              }}
              className={`rivet-btn px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 ${
                active ? 'btn-amber text-slate-950' : chapterUnlocked ? 'btn-slate text-white' : 'btn-slate text-slate-400'
              }`}
            >
              Ch.{ch} ({firstMissionId}-{firstMissionId + 9})
            </button>
          );
        })}
      </div>

      {/* Mission Grid + Briefing Panel */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2">
        <div className="lg:col-span-2 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-5 gap-3 content-start">
          {chapterMissions.map((m) => {
            const unlocked = m.id <= save.highestUnlockedMission;
            const stars = save.missionStars[m.id] || 0;
            const isSelected = selectedMission.id === m.id;
            const isBoss = m.type === 'boss';

            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMission(m)}
                className={`steel-panel rounded-xl p-3 flex flex-col items-center justify-between text-center transition-transform ${
                  isSelected ? 'ring-2 ring-amber-400 scale-[1.02]' : ''
                } ${!unlocked ? 'opacity-60' : 'hover:brightness-110'}`}
              >
                <div className="w-full flex items-center justify-between text-xs font-bold">
                  <span className={isBoss ? 'text-orange-400' : 'text-slate-300'}>
                    #{m.id}
                  </span>
                  {isBoss && <Skull className="w-4 h-4 text-orange-400" />}
                </div>

                <div className="my-2 text-xs font-bold text-white line-clamp-2 min-h-[2rem] flex items-center">
                  {m.name}
                </div>

                {unlocked ? (
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          stars >= s ? 'text-amber-400 fill-amber-400' : 'text-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                ) : (
                  <Lock className="w-4 h-4 text-slate-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Mission Briefing */}
        <div className="steel-panel rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-amber-400 uppercase tracking-wider">
              <span>
                Chapter {selectedMission.chapter} · {selectedMission.chapterName}
              </span>
              <span>{selectedMission.biome}</span>
            </div>

            <h3 className="text-2xl font-black text-white mt-1">
              Mission {selectedMission.id}: {selectedMission.name}
            </h3>

            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              {selectedMission.description}
            </p>

            <div className="mt-4 pt-4 border-t border-slate-700 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Objective</span>
                <span className="font-bold text-emerald-400 text-right">
                  {selectedMission.objectiveText}
                </span>
              </div>
              <div className="flex justify-between tabular-nums">
                <span className="text-slate-400">Hostile Armor</span>
                <span className="font-bold text-white">
                  {selectedMission.enemies.light +
                    selectedMission.enemies.heavy +
                    selectedMission.enemies.sniper +
                    selectedMission.enemies.bomber +
                    selectedMission.enemies.boss}{' '}
                  Units
                </span>
              </div>
              <div className="flex justify-between tabular-nums">
                <span className="text-slate-400">Reward</span>
                <span className="font-bold text-amber-300">
                  +{selectedMission.rewards.coins} Coins
                  {selectedMission.rewards.gems > 0 ? ` · +${selectedMission.rewards.gems} Gems` : ''}
                </span>
              </div>
              {save.missionBestTimes[selectedMission.id] && (
                <div className="flex justify-between tabular-nums">
                  <span className="text-slate-400">Best Time</span>
                  <span className="font-bold text-sky-300">
                    {save.missionBestTimes[selectedMission.id]}s
                  </span>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={selectedMission.id > save.highestUnlockedMission}
            onClick={() => onStartMission(selectedMission)}
            className="rivet-btn btn-green w-full py-3.5 rounded-xl font-black text-lg text-white flex items-center justify-center gap-2 mt-5"
          >
            {selectedMission.id > save.highestUnlockedMission ? (
              <>
                <Lock className="w-5 h-5" />
                <span>MISSION LOCKED</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-white" />
                <span>DEPLOY MISSION {selectedMission.id}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
