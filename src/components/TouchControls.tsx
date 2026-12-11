import React, { useRef, useState } from 'react';
import { Flame, Rocket, Shield, Wrench, Zap } from 'lucide-react';
import { SaveData } from '../game/types';

interface Props {
  onJoystickMove: (x: number, y: number) => void;
  onFireChange: (firing: boolean) => void;
  onFireRocket: () => void;
  onFireEmp: () => void;
  onUseRepair: () => void;
  onUseShield: () => void;
  save: SaveData;
  rocketReadyPct: number;
  empReadyPct: number;
}

export const TouchControls: React.FC<Props> = ({
  onJoystickMove,
  onFireChange,
  onFireRocket,
  onFireEmp,
  onUseRepair,
  onUseShield,
  save,
  rocketReadyPct,
  empReadyPct,
}) => {
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const joyPointerId = useRef<number | null>(null);
  const joyBaseRef = useRef<HTMLDivElement | null>(null);

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnob({ x: dx, y: dy, active: true });
    onJoystickMove(dx / maxR, dy / maxR);
  };

  const resetJoystick = () => {
    joyPointerId.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onJoystickMove(0, 0);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 pointer-events-none flex items-end justify-between p-4 sm:p-6">
      {/* Left Virtual Joystick */}
      <div
        ref={joyBaseRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          joyPointerId.current = e.pointerId;
          updateJoystick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (joyPointerId.current === e.pointerId) {
            updateJoystick(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (joyPointerId.current === e.pointerId) resetJoystick();
        }}
        onPointerCancel={resetJoystick}
        className="pointer-events-auto relative w-28 h-28 sm:w-32 sm:h-32 rounded-full border-2 border-slate-400/50 bg-slate-900/55 flex items-center justify-center touch-none"
        aria-label="Movement Joystick"
      >
        <div className="w-16 h-16 rounded-full border border-slate-500/40" />
        <div
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
          className={`absolute w-12 h-12 rounded-full border-2 shadow-lg transition-transform duration-75 ${
            knob.active
              ? 'bg-amber-400/90 border-amber-200'
              : 'bg-slate-600/85 border-slate-300'
          }`}
        />
      </div>

      {/* Right Action Cluster */}
      <div className="pointer-events-auto flex items-end gap-3">
        {/* Tactical Power-Ups & Abilities */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onUseRepair();
            }}
            disabled={(save.powerUps.repair_kit || 0) <= 0}
            className="rivet-btn btn-green w-12 h-12 rounded-full flex flex-col items-center justify-center text-white text-[10px] font-bold"
            aria-label="Use Repair Kit"
          >
            <Wrench className="w-4 h-4" />
            <span className="tabular-nums leading-none mt-0.5">{save.powerUps.repair_kit || 0}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onUseShield();
            }}
            disabled={(save.powerUps.shield_boost || 0) <= 0}
            className="rivet-btn btn-blue w-12 h-12 rounded-full flex flex-col items-center justify-center text-white text-[10px] font-bold"
            aria-label="Use Shield Boost"
          >
            <Shield className="w-4 h-4" />
            <span className="tabular-nums leading-none mt-0.5">{save.powerUps.shield_boost || 0}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onFireEmp();
            }}
            disabled={empReadyPct < 0.99}
            className="rivet-btn btn-purple w-12 h-12 rounded-full flex flex-col items-center justify-center text-white text-[10px] font-bold"
            aria-label="Fire EMP Shockwave (F)"
          >
            <Zap className="w-4 h-4" />
            <span className="tabular-nums leading-none mt-0.5">
              {empReadyPct >= 0.99 ? 'EMP' : `${Math.round(empReadyPct * 100)}%`}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onFireRocket();
            }}
            disabled={rocketReadyPct < 0.99}
            className="rivet-btn btn-amber w-12 h-12 rounded-full flex flex-col items-center justify-center text-white text-[10px] font-bold"
            aria-label="Fire Rocket (Q)"
          >
            <Rocket className="w-4 h-4" />
            <span className="tabular-nums leading-none mt-0.5">
              {rocketReadyPct >= 0.99 ? 'RKT' : `${Math.round(rocketReadyPct * 100)}%`}
            </span>
          </button>
        </div>

        {/* Main Cannon Fire Button */}
        <button
          type="button"
          tabIndex={-1}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            onFireChange(true);
          }}
          onPointerUp={() => onFireChange(false)}
          onPointerCancel={() => onFireChange(false)}
          className="rivet-btn btn-red w-20 h-20 sm:w-24 sm:h-24 rounded-full flex flex-col items-center justify-center text-white font-black tracking-wide touch-none"
          aria-label="Fire Cannon"
        >
          <Flame className="w-8 h-8" />
          <span className="text-xs mt-0.5">FIRE</span>
        </button>
      </div>
    </div>
  );
};
