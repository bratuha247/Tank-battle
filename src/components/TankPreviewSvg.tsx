import React from 'react';
import { TankDef } from '../game/types';

interface Props {
  tank: TankDef;
  size?: number;
}

export const TankPreviewSvg: React.FC<Props> = ({ tank, size = 84 }) => {
  return (
    <svg
      width={size}
      height={size * 0.72}
      viewBox="0 0 120 86"
      fill="none"
      aria-hidden="true"
    >
      {/* Shadow */}
      <ellipse cx="60" cy="70" rx="44" ry="10" fill="rgba(0,0,0,0.45)" />
      {/* Rear Tread */}
      <rect x="18" y="48" width="76" height="18" rx="6" fill="#111827" stroke="#334155" strokeWidth="2" />
      {/* Road Wheels */}
      {[28, 42, 56, 70, 84].map((cx) => (
        <circle key={cx} cx={cx} cy="57" r="5.5" fill="#475569" stroke="#0f172a" strokeWidth="1.5" />
      ))}
      {/* Main Hull */}
      <path
        d="M20 48 L30 34 H86 L96 48 Z"
        fill={tank.hullColor}
        stroke="#0f172a"
        strokeWidth="2.5"
      />
      {/* Accent Armor Plate */}
      <rect x="34" y="38" width="38" height="7" rx="2" fill={tank.accentColor} opacity="0.85" />
      {/* Barrel(s) */}
      {tank.turretStyle === 'twin' ? (
        <>
          <rect x="64" y="21" width="46" height="5" rx="1.5" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
          <rect x="64" y="28" width="46" height="5" rx="1.5" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
        </>
      ) : (
        <rect
          x="64"
          y={tank.turretStyle === 'titan' ? 21 : 24}
          width={tank.turretStyle === 'rail' ? 50 : 44}
          height={tank.turretStyle === 'heavy' || tank.turretStyle === 'titan' ? 10 : 7}
          rx="2"
          fill="#1e293b"
          stroke="#0f172a"
          strokeWidth="1.8"
        />
      )}
      {/* Muzzle Brake for Heavy/Titan */}
      {(tank.turretStyle === 'heavy' || tank.turretStyle === 'titan') && (
        <rect x="103" y="21" width="8" height="12" rx="1.5" fill={tank.accentColor} stroke="#0f172a" strokeWidth="1.5" />
      )}
      {/* Turret Dome */}
      <path
        d="M36 34 L43 18 H72 L78 34 Z"
        fill={tank.accentColor}
        stroke="#0f172a"
        strokeWidth="2.4"
      />
      {/* Star Emblem */}
      <circle cx="56" cy="26" r="4" fill="#fef08a" />
      {/* Headlight */}
      <circle cx="91" cy="43" r="3" fill="#fef08a" />
    </svg>
  );
};
