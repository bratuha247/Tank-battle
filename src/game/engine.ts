import { audioEngine } from './audio';
import { BulletPool } from './bullet';
import { createEnemyTank, EnemyTank, renderEnemyTank } from './enemy';
import { ArenaData, buildArena, Obstacle } from './map';
import { calculateMissionStars } from './missions';
import { ParticlePool } from './particle';
import { createPlayerTank, PlayerTank, renderPlayerTank } from './player';
import { ComputedPlayerStats } from './shop';
import { BiomeType, CombatResult, EnemyType, MissionDef, PowerUpDef } from './types';

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  ammo: number;
  maxAmmo: number;
  reloading: boolean;
  rocketReadyPct: number;
  empReadyPct: number;
  kills: number;
  totalEnemies: number;
  objectiveProgressText: string;
  timeText: string;
  waveText: string;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onMissionEnd: (result: CombatResult) => void;
  onUsePowerUpConsumed: (id: PowerUpDef['id']) => void;
}

const BIOME_PALETTES: Record<
  BiomeType,
  { ground: string; grid: string; patch: string; dust: string }
> = {
  forest: { ground: '#2a3a26', grid: 'rgba(255,255,255,0.035)', patch: '#22301f', dust: 'rgba(130, 120, 92, 0.45)' },
  desert: { ground: '#6d5736', grid: 'rgba(255,240,200,0.045)', patch: '#5d492c', dust: 'rgba(214, 184, 130, 0.5)' },
  urban: { ground: '#30363f', grid: 'rgba(255,255,255,0.04)', patch: '#262b33', dust: 'rgba(148, 163, 184, 0.4)' },
  arctic: { ground: '#6f8596', grid: 'rgba(255,255,255,0.08)', patch: '#5c7282', dust: 'rgba(226, 232, 240, 0.5)' },
  volcanic: { ground: '#2d2326', grid: 'rgba(249,115,22,0.05)', patch: '#23191c', dust: 'rgba(120, 90, 80, 0.45)' },
};

export class TankBattleEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private mission!: MissionDef;
  private stats!: ComputedPlayerStats;
  private arena!: ArenaData;
  private player!: PlayerTank;
  private enemies: EnemyTank[] = [];
  private bullets = new BulletPool();
  private particles = new ParticlePool();

  private rafId: number | null = null;
  private lastTime = 0;
  private running = false;
  private paused = false;
  private ended = false;
  private deathDelayTimer = 0;
  private pendingDefeat = false;

  private camX = 0;
  private camY = 0;
  private trauma = 0;
  private hitstopTimer = 0;
  private timeElapsed = 0;
  private waveIndex = 1;
  private pendingWaveQueue: EnemyType[] = [];
  private nextEnemyId = 1;

  private kills = 0;
  private bossesKilled = 0;
  private damageDealt = 0;
  private damageTaken = 0;
  private shotsFired = 0;
  private shotsHit = 0;
  private cratesDestroyed = 0;
  private totalMissionEnemies = 0;
  private revivedUsed = false;
  private hasEmergencyCore = false;

  // Input states
  private keys = new Set<string>();
  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private mouseActive = false;
  private mouseDown = false;
  private touchMoveVec = { x: 0, y: 0 };
  private touchFiring = false;
  private hudSyncTimer = 0;

  private resizeObserver: ResizeObserver | null = null;
  private viewportW = 1280;
  private viewportH = 720;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.callbacks = callbacks;
    this.bindEvents();
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.clearInputs);
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.canvas.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);

    this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
    this.resizeObserver.observe(this.canvas);
    this.resizeCanvas();
  }

  public destroy(): void {
    this.stop();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.clearInputs);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.resizeObserver?.disconnect();
  }

  private resizeCanvas(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    this.viewportW = Math.max(320, Math.round(rect.width));
    this.viewportH = Math.max(240, Math.round(rect.height));
    this.canvas.width = Math.round(this.viewportW * dpr);
    this.canvas.height = Math.round(this.viewportH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private clearInputs = (): void => {
    this.keys.clear();
    this.mouseDown = false;
    this.touchFiring = false;
    this.touchMoveVec = { x: 0, y: 0 };
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.clearInputs();
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (!this.running || this.paused || this.ended) return;
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }
    this.keys.add(code);
    if (code === 'KeyQ' || code === 'KeyE') {
      this.fireRocket();
    } else if (code === 'KeyF') {
      this.fireEmp();
    } else if (code === 'KeyR' && this.player.ammo < this.player.maxAmmo && this.player.reloadTimer <= 0) {
      this.player.reloadTimer = this.player.reloadDuration;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleMouseMove = (e: MouseEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
    this.mouseActive = true;
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.handleMouseMove(e);
      this.mouseDown = true;
    }
  };

  private handleMouseUp = (): void => {
    this.mouseDown = false;
  };

  public setJoystickVector(x: number, y: number): void {
    this.touchMoveVec.x = x;
    this.touchMoveVec.y = y;
  }

  public setFiringTouch(active: boolean): void {
    this.touchFiring = active;
  }

  public startMission(
    mission: MissionDef,
    stats: ComputedPlayerStats,
    hasExtraLifePowerUp: boolean
  ): void {
    this.mission = mission;
    this.stats = stats;
    this.arena = buildArena(mission);
    this.player = createPlayerTank(
      this.arena.playerSpawn.x,
      this.arena.playerSpawn.y,
      stats
    );
    this.bullets.clear();
    this.particles.clear();
    this.enemies = [];
    this.pendingWaveQueue = [];
    this.nextEnemyId = 1;

    this.timeElapsed = 0;
    this.waveIndex = 1;
    this.kills = 0;
    this.bossesKilled = 0;
    this.damageDealt = 0;
    this.damageTaken = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.cratesDestroyed = 0;
    this.revivedUsed = false;
    this.hasEmergencyCore = hasExtraLifePowerUp;
    this.ended = false;
    this.paused = false;
    this.pendingDefeat = false;
    this.deathDelayTimer = 0;
    this.hitstopTimer = 0;
    this.trauma = 0;

    this.camX = this.player.x - this.viewportW / 2;
    this.camY = this.player.y - this.viewportH / 2;

    this.spawnInitialEnemies();
    this.clearInputs();

    this.running = true;
    this.lastTime = performance.now();
    this.pushHud();
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame(this.loop);
  }

  private spawnInitialEnemies(): void {
    const queue: EnemyType[] = [];
    for (let i = 0; i < this.mission.enemies.light; i++) queue.push('light');
    for (let i = 0; i < this.mission.enemies.heavy; i++) queue.push('heavy');
    for (let i = 0; i < this.mission.enemies.sniper; i++) queue.push('sniper');
    for (let i = 0; i < this.mission.enemies.bomber; i++) queue.push('bomber');
    for (let i = 0; i < this.mission.enemies.boss; i++) queue.push('boss');

    this.totalMissionEnemies = queue.length;

    if (this.mission.type === 'defend_waves' || queue.length > 8) {
      const initialCount = Math.min(queue.length, 6);
      const firstBatch = queue.splice(0, initialCount);
      this.pendingWaveQueue = queue;
      firstBatch.forEach((type) => this.spawnEnemyAtEdge(type));
    } else {
      queue.forEach((type) => this.spawnEnemyAtEdge(type));
    }
  }

  private spawnEnemyAtEdge(type: EnemyType): void {
    for (let attempt = 0; attempt < 24; attempt++) {
      const side = attempt % 3;
      let x = this.arena.width - 140 - Math.random() * 480;
      let y = 130 + Math.random() * (this.arena.height - 260);
      if (side === 1) {
        x = 460 + Math.random() * (this.arena.width - 600);
        y = 120 + Math.random() * 160;
      } else if (side === 2) {
        x = 460 + Math.random() * (this.arena.width - 600);
        y = this.arena.height - 120 - Math.random() * 160;
      }

      if (Math.hypot(x - this.player.x, y - this.player.y) < 340) continue;
      if (this.collidesWithObstacles(x, y, type === 'boss' ? 42 : 24)) continue;
      this.enemies.push(
        createEnemyTank(this.nextEnemyId++, type, x, y, this.mission.id)
      );
      return;
    }
    // Fallback safe coordinate
    this.enemies.push(
      createEnemyTank(
        this.nextEnemyId++,
        type,
        this.arena.width - 160,
        this.arena.height * 0.5,
        this.mission.id
      )
    );
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.clearInputs();
    } else {
      this.lastTime = performance.now();
    }
  }

  public stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public canRevive(): boolean {
    return !this.revivedUsed;
  }

  public revivePlayer(): void {
    if (this.revivedUsed) return;
    this.revivedUsed = true;
    this.ended = false;
    this.pendingDefeat = false;
    this.deathDelayTimer = 0;
    this.player.hp = this.player.maxHp;
    this.player.shield = this.player.maxShield;
    this.player.invulnTimer = 3.0;
    this.player.ammo = this.player.maxAmmo;
    this.player.reloadTimer = 0;
    this.particles.emitExplosion(this.player.x, this.player.y, 1.3);
    audioEngine.playPowerUp();
    this.lastTime = performance.now();
    this.pushHud();
    if (!this.running) {
      this.running = true;
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  public usePowerUp(id: PowerUpDef['id']): boolean {
    if (!this.running || this.paused || this.ended) return false;
    if (id === 'repair_kit') {
      if (this.player.hp >= this.player.maxHp) return false;
      this.player.hp = Math.min(
        this.player.maxHp,
        this.player.hp + Math.round(this.player.maxHp * 0.6)
      );
    } else if (id === 'shield_boost') {
      this.player.shieldBoostTimer = 8.0;
    } else if (id === 'damage_boost') {
      this.player.damageBoostTimer = 10.0;
    } else if (id === 'speed_boost') {
      this.player.speedBoostTimer = 10.0;
    } else {
      return false;
    }
    audioEngine.playPowerUp();
    this.particles.emitImpactSparks(this.player.x, this.player.y, '#38bdf8');
    this.callbacks.onUsePowerUpConsumed(id);
    this.pushHud();
    return true;
  }

  public fireRocket(): void {
    if (!this.running || this.paused || this.ended) return;
    if (this.player.rocketCooldown > 0) return;
    this.player.rocketCooldown = this.player.rocketMaxCooldown;
    const muzzleX = this.player.x + Math.cos(this.player.turretAngle) * 32;
    const muzzleY = this.player.y + Math.sin(this.player.turretAngle) * 32;
    const dmgMult = this.player.damageBoostTimer > 0 ? 2 : 1;
    this.bullets.spawn({
      team: 'player',
      kind: 'rocket',
      x: muzzleX,
      y: muzzleY,
      angle: this.player.turretAngle,
      speed: 460,
      damage: this.stats.rocketDamage * dmgMult,
      radius: 7,
      splashRadius: 92,
      life: 2.0,
    });
    this.shotsFired += 1;
    this.player.recoilOffset = 7;
    this.trauma = Math.min(1, this.trauma + 0.28);
    this.particles.emitMuzzleFlash(muzzleX, muzzleY, this.player.turretAngle);
    audioEngine.playRocket();
    audioEngine.vibrate(25);
  }

  public fireEmp(): void {
    if (!this.running || this.paused || this.ended) return;
    if (this.player.empCooldown > 0) return;
    this.player.empCooldown = this.player.empMaxCooldown;
    const radius = 210;
    this.particles.spawn('ring', this.player.x, this.player.y, 0, 0, 20, radius, 0.38, '#38bdf8', 0.95);
    audioEngine.playPowerUp();
    this.trauma = Math.min(1, this.trauma + 0.25);

    for (const e of this.enemies) {
      if (e.koTimer > 0) continue;
      if (Math.hypot(e.x - this.player.x, e.y - this.player.y) <= radius) {
        e.empStunTimer = 2.6;
        this.damageEnemy(e, this.stats.empDamage);
      }
    }
  }

  private loop = (now: number): void => {
    if (!this.running) return;
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);

    if (!this.paused) {
      this.update(dt);
    }
    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    // Hitstop ticks real dt for shake/particles while pausing sim physics
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    this.particles.update(dt);

    if (this.pendingDefeat) {
      this.deathDelayTimer -= dt;
      if (this.deathDelayTimer <= 0 && !this.ended) {
        this.finishMission(false);
      }
      return;
    }

    if (this.ended) return;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    this.timeElapsed += dt;
    this.updatePlayer(dt);
    this.updateAlliedUnit(dt);
    this.updateEnemies(dt);
    this.bullets.update(dt, this.arena.width, this.arena.height);
    this.resolveCollisions();
    this.updateWavesAndObjectives(dt);

    // Smooth camera follow with slight lag
    const targetCamX = this.player.x - this.viewportW / 2;
    const targetCamY = this.player.y - this.viewportH / 2;
    const lerp = 1 - Math.exp(-8 * dt);
    this.camX += (targetCamX - this.camX) * lerp;
    this.camY += (targetCamY - this.camY) * lerp;
    this.camX = Math.max(0, Math.min(this.arena.width - this.viewportW, this.camX));
    this.camY = Math.max(0, Math.min(this.arena.height - this.viewportH, this.camY));

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.pushHud();
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.recoilOffset = Math.max(0, p.recoilOffset - dt * 36);
    p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    p.rocketCooldown = Math.max(0, p.rocketCooldown - dt);
    p.empCooldown = Math.max(0, p.empCooldown - dt);
    p.damageBoostTimer = Math.max(0, p.damageBoostTimer - dt);
    p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);
    p.shieldBoostTimer = Math.max(0, p.shieldBoostTimer - dt);
    p.shieldRegenDelay = Math.max(0, p.shieldRegenDelay - dt);

    if (this.stats.autoRepairPerSec > 0 && p.hp > 0 && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + this.stats.autoRepairPerSec * dt);
    }

    if (p.maxShield > 0 && p.shieldRegenDelay <= 0 && p.shield < p.maxShield) {
      p.shield = Math.min(p.maxShield, p.shield + 12 * dt);
    }

    if (p.reloadTimer > 0) {
      p.reloadTimer -= dt;
      if (p.reloadTimer <= 0) {
        p.ammo = p.maxAmmo;
      }
    }

    // Movement input
    let mx = this.touchMoveVec.x;
    let my = this.touchMoveVec.y;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;

    const mag = Math.hypot(mx, my);
    if (mag > 1) {
      mx /= mag;
      my /= mag;
    }

    const speedMult = p.speedBoostTimer > 0 ? 1.45 : 1;
    const speed = this.stats.speed * speedMult;
    p.vx = mx * speed;
    p.vy = my * speed;

    if (mag > 0.08) {
      const targetBody = Math.atan2(my, mx);
      p.bodyAngle = this.lerpAngle(p.bodyAngle, targetBody, 12 * dt);
      p.dustTimer -= dt;
      if (p.dustTimer <= 0) {
        p.dustTimer = 0.08;
        this.particles.emitTrackDust(
          p.x - Math.cos(p.bodyAngle) * 18,
          p.y - Math.sin(p.bodyAngle) * 18,
          BIOME_PALETTES[this.arena.biome].dust
        );
      }
    }

    this.moveCircleWithObstacles(p, p.vx * dt, p.vy * dt);

    // Turret aiming: mouse pointer or nearest enemy/movement direction for touch
    if (this.mouseActive && !this.touchFiring && Math.hypot(this.touchMoveVec.x, this.touchMoveVec.y) < 0.05) {
      const worldMouseX = this.mouseScreenX + this.camX;
      const worldMouseY = this.mouseScreenY + this.camY;
      p.turretAngle = Math.atan2(worldMouseY - p.y, worldMouseX - p.x);
    } else {
      const nearest = this.findNearestEnemy(p.x, p.y, 560);
      if (nearest && (this.touchFiring || this.keys.has('Space'))) {
        p.turretAngle = Math.atan2(nearest.y - p.y, nearest.x - p.x);
      } else if (mag > 0.15) {
        p.turretAngle = this.lerpAngle(p.turretAngle, p.bodyAngle, 14 * dt);
      }
    }

    const wantsFire = this.mouseDown || this.keys.has('Space') || this.touchFiring;
    if (wantsFire && p.fireCooldown <= 0 && p.reloadTimer <= 0) {
      this.firePlayerCannon();
    }
  }

  private firePlayerCannon(): void {
    const p = this.player;
    if (p.ammo <= 0) {
      p.reloadTimer = p.reloadDuration;
      return;
    }

    p.ammo -= 1;
    if (p.ammo === 0) {
      p.reloadTimer = p.reloadDuration;
    }
    p.fireCooldown = 1 / this.stats.fireRate;
    p.recoilOffset = 6;

    const dmgMult = p.damageBoostTimer > 0 ? 2 : 1;
    const shellSpeed = this.stats.tank.id === 'timberwolf' || this.stats.tank.id === 'frostbite' ? 660 : 560;

    if (this.stats.tank.turretStyle === 'twin') {
      p.twinSide *= -1;
      const perp = p.turretAngle + Math.PI / 2;
      const ox = Math.cos(perp) * 5.5 * p.twinSide;
      const oy = Math.sin(perp) * 5.5 * p.twinSide;
      const mx = p.x + Math.cos(p.turretAngle) * 30 + ox;
      const my = p.y + Math.sin(p.turretAngle) * 30 + oy;
      this.bullets.spawn({
        team: 'player',
        kind: 'shell',
        x: mx,
        y: my,
        angle: p.turretAngle,
        speed: shellSpeed,
        damage: this.stats.damage * dmgMult,
      });
      this.particles.emitMuzzleFlash(mx, my, p.turretAngle);
    } else {
      const mx = p.x + Math.cos(p.turretAngle) * 32;
      const my = p.y + Math.sin(p.turretAngle) * 32;
      this.bullets.spawn({
        team: 'player',
        kind: 'shell',
        x: mx,
        y: my,
        angle: p.turretAngle,
        speed: shellSpeed,
        damage: this.stats.damage * dmgMult,
      });
      this.particles.emitMuzzleFlash(mx, my, p.turretAngle);
    }

    this.shotsFired += 1;
    this.trauma = Math.min(1, this.trauma + 0.14);
    audioEngine.playCannon(this.stats.tank.turretStyle === 'heavy' || this.stats.tank.turretStyle === 'titan');
  }

  private updateAlliedUnit(dt: number): void {
    const ally = this.arena.alliedUnit;
    if (!ally) return;
    if (ally.isMobile && ally.hp > 0) {
      const dx = ally.targetX - ally.x;
      const dy = ally.targetY - ally.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 16) {
        const ang = Math.atan2(dy, dx);
        ally.angle = ang;
        ally.x += Math.cos(ang) * 44 * dt;
        ally.y += Math.sin(ang) * 44 * dt;
      }
    }
  }

  private updateEnemies(dt: number): void {
    let activeAttackers = 0;
    const maxAttackers = 4;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);

      if (e.koTimer > 0) {
        e.koTimer += dt;
        if (e.koTimer >= 0.35) {
          this.enemies.splice(i, 1);
        }
        continue;
      }

      if (e.empStunTimer > 0) {
        e.empStunTimer -= dt;
        continue;
      }

      const target =
        this.arena.alliedUnit &&
        (this.mission.type === 'protect_target' || this.mission.type === 'escort') &&
        Math.hypot(e.x - this.arena.alliedUnit.x, e.y - this.arena.alliedUnit.y) <
          Math.hypot(e.x - this.player.x, e.y - this.player.y) * 1.15
          ? this.arena.alliedUnit
          : this.player;

      const dx = target.x - e.x;
      const dy = target.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const angleToTarget = Math.atan2(dy, dx);

      e.turretAngle = this.lerpAngle(e.turretAngle, angleToTarget, 6 * dt);

      // Call reinforcements once when heavy/boss drops below 50% HP
      if (
        !e.calledReinforcements &&
        (e.type === 'heavy' || e.type === 'boss') &&
        e.hp < e.maxHp * 0.5
      ) {
        e.calledReinforcements = true;
        if (this.enemies.length < 14) {
          this.spawnEnemyAtEdge('light');
          this.totalMissionEnemies += 1;
        }
      }

      // Distinct AI behaviors
      let moveX = 0;
      let moveY = 0;
      if (e.type === 'bomber') {
        moveX = Math.cos(angleToTarget);
        moveY = Math.sin(angleToTarget);
        if (dist < e.radius + this.player.radius + 12) {
          this.detonateBomber(e);
          continue;
        }
      } else if (e.type === 'sniper') {
        if (dist < 260) {
          // Kite away
          moveX = -Math.cos(angleToTarget);
          moveY = -Math.sin(angleToTarget);
        } else if (dist > 440) {
          moveX = Math.cos(angleToTarget);
          moveY = Math.sin(angleToTarget);
        } else {
          // Strafe slowly
          moveX = Math.cos(angleToTarget + Math.PI / 2) * 0.5;
          moveY = Math.sin(angleToTarget + Math.PI / 2) * 0.5;
        }
      } else if (e.hp < e.maxHp * 0.25 && e.type !== 'boss') {
        // Retreat when low HP
        e.aiState = 'retreat';
        moveX = -Math.cos(angleToTarget) * 0.85;
        moveY = -Math.sin(angleToTarget) * 0.85;
      } else if (dist > 480) {
        // Patrol / advance
        e.patrolTimer -= dt;
        if (e.patrolTimer <= 0) {
          e.patrolTimer = 1.6 + Math.random() * 1.8;
          e.patrolAngle = angleToTarget + (Math.random() - 0.5) * 1.1;
        }
        moveX = Math.cos(e.patrolAngle);
        moveY = Math.sin(e.patrolAngle);
      } else if (dist > 220) {
        moveX = Math.cos(angleToTarget + (e.type === 'light' ? 0.35 : 0));
        moveY = Math.sin(angleToTarget + (e.type === 'light' ? 0.35 : 0));
      } else {
        // Strafe at combat range
        const dir = e.id % 2 === 0 ? 1 : -1;
        moveX = Math.cos(angleToTarget + dir * (Math.PI / 2)) * 0.75;
        moveY = Math.sin(angleToTarget + dir * (Math.PI / 2)) * 0.75;
      }

      if (Math.hypot(moveX, moveY) > 0.05) {
        e.bodyAngle = this.lerpAngle(e.bodyAngle, Math.atan2(moveY, moveX), 8 * dt);
        this.moveCircleWithObstacles(e, moveX * e.speed * dt, moveY * e.speed * dt);
        e.dustTimer -= dt;
        if (e.dustTimer <= 0) {
          e.dustTimer = 0.14;
          this.particles.emitTrackDust(e.x, e.y, BIOME_PALETTES[this.arena.biome].dust);
        }
      }

      // Attack with telegraph + token pool
      if (e.type !== 'bomber' && dist < 560) {
        if (e.isWindingUp) {
          e.windupTimer -= dt;
          if (e.windupTimer <= 0) {
            e.isWindingUp = false;
            this.fireEnemyWeapon(e);
            e.fireCooldown = e.fireInterval;
          }
        } else {
          e.fireCooldown -= dt;
          if (e.fireCooldown <= 0 && activeAttackers < maxAttackers) {
            activeAttackers += 1;
            if (e.type === 'sniper' || e.type === 'boss') {
              e.isWindingUp = true;
              e.windupTimer = e.type === 'boss' ? 0.45 : 0.55;
            } else {
              this.fireEnemyWeapon(e);
              e.fireCooldown = e.fireInterval;
            }
          }
        }
      }
    }
  }

  private fireEnemyWeapon(e: EnemyTank): void {
    const muzzleX = e.x + Math.cos(e.turretAngle) * (e.radius + 8);
    const muzzleY = e.y + Math.sin(e.turretAngle) * (e.radius + 8);

    if (e.type === 'boss') {
      // Spread 3-shot salvo
      for (const offset of [-0.2, 0, 0.2]) {
        this.bullets.spawn({
          team: 'enemy',
          kind: 'boss_orb',
          x: muzzleX,
          y: muzzleY,
          angle: e.turretAngle + offset,
          speed: 330,
          damage: e.damage,
          radius: 7.5,
        });
      }
      audioEngine.playCannon(true);
    } else if (e.type === 'sniper') {
      this.bullets.spawn({
        team: 'enemy',
        kind: 'sniper',
        x: muzzleX,
        y: muzzleY,
        angle: e.turretAngle,
        speed: 520,
        damage: e.damage,
        radius: 5,
      });
      audioEngine.playCannon(false);
    } else {
      this.bullets.spawn({
        team: 'enemy',
        kind: 'shell',
        x: muzzleX,
        y: muzzleY,
        angle: e.turretAngle,
        speed: e.type === 'heavy' ? 310 : 350,
        damage: e.damage,
      });
      audioEngine.playCannon(e.type === 'heavy');
    }
    this.particles.emitMuzzleFlash(muzzleX, muzzleY, e.turretAngle);
  }

  private detonateBomber(e: EnemyTank): void {
    e.koTimer = 0.01;
    this.kills += 1;
    this.particles.emitExplosion(e.x, e.y, 1.45);
    audioEngine.playExplosion(1.3);
    this.trauma = Math.min(1, this.trauma + 0.45);
    if (Math.hypot(e.x - this.player.x, e.y - this.player.y) <= 95) {
      this.damagePlayer(e.damage);
    }
  }

  private resolveCollisions(): void {
    for (const b of this.bullets.items) {
      if (!b.active) continue;

      // Bullet vs Obstacles
      let hitObstacle: Obstacle | null = null;
      for (const o of this.arena.obstacles) {
        if (o.hp <= 0) continue;
        if (
          b.x + b.radius > o.x &&
          b.x - b.radius < o.x + o.w &&
          b.y + b.radius > o.y &&
          b.y - b.radius < o.y + o.h
        ) {
          hitObstacle = o;
          break;
        }
      }

      if (hitObstacle) {
        b.active = false;
        this.particles.emitImpactSparks(b.x, b.y);
        if (b.splashRadius > 0) {
          this.applySplashDamage(b.x, b.y, b.splashRadius, b.damage);
        }
        if (hitObstacle.destructible) {
          hitObstacle.hp -= b.damage;
          hitObstacle.hitFlash = 0.08;
          if (hitObstacle.hp <= 0) {
            this.destroyObstacle(hitObstacle);
          }
        }
        continue;
      }

      if (b.team === 'player') {
        for (const e of this.enemies) {
          if (e.koTimer > 0) continue;
          if (Math.hypot(b.x - e.x, b.y - e.y) <= b.radius + e.radius) {
            b.active = false;
            this.shotsHit += 1;
            if (b.splashRadius > 0) {
              this.applySplashDamage(b.x, b.y, b.splashRadius, b.damage);
            } else {
              this.damageEnemy(e, b.damage);
            }
            break;
          }
        }
      } else {
        // Enemy bullet vs Player
        if (Math.hypot(b.x - this.player.x, b.y - this.player.y) <= b.radius + this.player.radius) {
          b.active = false;
          this.damagePlayer(b.damage);
          continue;
        }
        // Enemy bullet vs Allied Unit
        const ally = this.arena.alliedUnit;
        if (ally && ally.hp > 0 && Math.hypot(b.x - ally.x, b.y - ally.y) <= b.radius + ally.radius) {
          b.active = false;
          ally.hp = Math.max(0, ally.hp - b.damage);
          this.particles.emitImpactSparks(b.x, b.y, '#38bdf8');
          if (ally.hp <= 0) {
            this.particles.emitExplosion(ally.x, ally.y, 1.4);
            audioEngine.playExplosion(1.3);
            this.pendingDefeat = true;
            this.deathDelayTimer = 0.6;
          }
        }
      }
    }
  }

  private destroyObstacle(o: Obstacle): void {
    this.cratesDestroyed += 1;
    const cx = o.x + o.w / 2;
    const cy = o.y + o.h / 2;
    if (o.explosive) {
      this.particles.emitExplosion(cx, cy, 1.5);
      audioEngine.playExplosion(1.3);
      this.trauma = Math.min(1, this.trauma + 0.45);
      this.applySplashDamage(cx, cy, 125, 85);
    } else {
      this.particles.emitExplosion(cx, cy, 0.7);
      audioEngine.playHitMetal();
    }
  }

  private applySplashDamage(x: number, y: number, radius: number, damage: number): void {
    this.particles.emitExplosion(x, y, 1.15);
    audioEngine.playExplosion(1.0);
    for (const e of this.enemies) {
      if (e.koTimer > 0) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d <= radius) {
        const falloff = 1 - (d / radius) * 0.45;
        this.damageEnemy(e, damage * falloff);
      }
    }
    for (const o of this.arena.obstacles) {
      if (!o.destructible || o.hp <= 0) continue;
      const d = Math.hypot(o.x + o.w / 2 - x, o.y + o.h / 2 - y);
      if (d <= radius) {
        o.hp -= damage * 0.8;
        if (o.hp <= 0) this.destroyObstacle(o);
      }
    }
  }

  private damageEnemy(e: EnemyTank, amount: number): void {
    e.hp -= amount;
    e.hitFlash = 0.08;
    this.damageDealt += amount;
    this.particles.emitImpactSparks(e.x, e.y);
    audioEngine.playHitMetal();

    if (e.hp <= 0 && e.koTimer <= 0) {
      e.koTimer = 0.01;
      this.kills += 1;
      if (e.type === 'boss') {
        this.bossesKilled += 1;
      }
      this.hitstopTimer = e.type === 'boss' ? 0.075 : 0.035;
      this.trauma = Math.min(1, this.trauma + (e.type === 'boss' ? 0.7 : 0.32));
      this.particles.emitExplosion(e.x, e.y, e.type === 'boss' ? 2.1 : 1.1);
      audioEngine.playExplosion(e.type === 'boss' ? 1.8 : 1.0);
      audioEngine.vibrate(e.type === 'boss' ? 60 : 25);
    }
  }

  private damagePlayer(amount: number): void {
    const p = this.player;
    if (p.invulnTimer > 0 || p.shieldBoostTimer > 0) {
      this.particles.emitImpactSparks(p.x, p.y, '#38bdf8');
      audioEngine.playHitMetal();
      return;
    }

    let remaining = amount;
    if (p.shield > 0) {
      const absorbed = Math.min(p.shield, remaining);
      p.shield -= absorbed;
      remaining -= absorbed;
    }
    p.shieldRegenDelay = 3.5;

    if (remaining > 0) {
      p.hp = Math.max(0, p.hp - remaining);
      this.damageTaken += remaining;
      p.hitFlash = 0.1;
      this.trauma = Math.min(1, this.trauma + 0.34);
      audioEngine.playHitMetal();
      audioEngine.vibrate(40);
    }

    if (p.hp <= 0) {
      if (this.hasEmergencyCore) {
        this.hasEmergencyCore = false;
        p.hp = Math.round(p.maxHp * 0.6);
        p.invulnTimer = 2.5;
        this.callbacks.onUsePowerUpConsumed('extra_life');
        this.particles.emitExplosion(p.x, p.y, 1.2);
        audioEngine.playPowerUp();
      } else {
        this.particles.emitExplosion(p.x, p.y, 1.6);
        audioEngine.playExplosion(1.5);
        this.hitstopTimer = 0.06;
        this.pendingDefeat = true;
        this.deathDelayTimer = 0.55;
      }
    }
  }

  private updateWavesAndObjectives(dt: number): void {
    // Spawn next wave when active enemies drop low
    const aliveEnemies = this.enemies.filter((e) => e.koTimer <= 0).length;
    if (this.pendingWaveQueue.length > 0 && aliveEnemies <= 2) {
      this.waveIndex += 1;
      const batch = this.pendingWaveQueue.splice(0, 6);
      batch.forEach((t) => this.spawnEnemyAtEdge(t));
    }

    // For survive / protect_target, keep pressure if cleared early
    if (
      (this.mission.type === 'survive' || this.mission.type === 'protect_target') &&
      this.timeElapsed < this.mission.targetDuration &&
      aliveEnemies === 0
    ) {
      const extra: EnemyType = this.mission.id > 15 && Math.random() > 0.6 ? 'heavy' : 'light';
      this.spawnEnemyAtEdge(extra);
      this.spawnEnemyAtEdge('light');
      this.totalMissionEnemies += 2;
    }

    // Check Win Conditions
    const type = this.mission.type;
    if (type === 'destroy_all' || type === 'boss' || type === 'defend_waves') {
      if (aliveEnemies === 0 && this.pendingWaveQueue.length === 0) {
        this.finishMission(true);
      }
    } else if (type === 'timed_elimination') {
      if (aliveEnemies === 0 && this.pendingWaveQueue.length === 0) {
        this.finishMission(true);
      } else if (this.mission.timeLimit > 0 && this.timeElapsed >= this.mission.timeLimit) {
        this.finishMission(false);
      }
    } else if (type === 'survive' || type === 'protect_target') {
      if (this.timeElapsed >= this.mission.targetDuration) {
        this.finishMission(true);
      }
    } else if (type === 'reach_extraction') {
      const zone = this.arena.extractionZone;
      if (zone && Math.hypot(this.player.x - zone.x, this.player.y - zone.y) <= zone.radius) {
        this.finishMission(true);
      } else if (this.mission.timeLimit > 0 && this.timeElapsed >= this.mission.timeLimit) {
        this.finishMission(false);
      }
    } else if (type === 'escort') {
      const ally = this.arena.alliedUnit;
      const zone = this.arena.extractionZone;
      if (ally && zone && Math.hypot(ally.x - zone.x, ally.y - zone.y) <= zone.radius) {
        this.finishMission(true);
      } else if (this.mission.timeLimit > 0 && this.timeElapsed >= this.mission.timeLimit) {
        this.finishMission(false);
      }
    }
    void dt;
  }

  private finishMission(victory: boolean): void {
    if (this.ended) return;
    this.ended = true;
    this.clearInputs();
    this.pushHud();

    const starsEarned = calculateMissionStars(this.mission, {
      victory,
      timeElapsed: this.timeElapsed,
      damageTaken: this.damageTaken,
      maxHp: this.player.maxHp,
      revivedUsed: this.revivedUsed,
    });

    const starMultiplier = starsEarned === 3 ? 1.25 : starsEarned === 2 ? 1.1 : 1;
    const coinsEarned = victory
      ? Math.round(this.mission.rewards.coins * starMultiplier + this.kills * 6)
      : Math.round(this.kills * 4);
    const gemsEarned = victory ? this.mission.rewards.gems : 0;

    if (victory) {
      audioEngine.playVictory();
    } else {
      audioEngine.playDefeat();
    }

    this.callbacks.onMissionEnd({
      missionId: this.mission.id,
      victory,
      timeElapsed: Number(this.timeElapsed.toFixed(1)),
      kills: this.kills,
      bossesKilled: this.bossesKilled,
      damageDealt: Math.round(this.damageDealt),
      damageTaken: Math.round(this.damageTaken),
      maxHp: this.player.maxHp,
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      cratesDestroyed: this.cratesDestroyed,
      revivedUsed: this.revivedUsed,
      starsEarned,
      coinsEarned,
      gemsEarned,
    });
  }

  private pushHud(): void {
    const alive = this.enemies.filter((e) => e.koTimer <= 0).length + this.pendingWaveQueue.length;
    let timeText = `${Math.floor(this.timeElapsed)}s`;
    let objectiveProgressText = `${this.kills}/${this.totalMissionEnemies} Destroyed`;

    if (this.mission.type === 'survive' || this.mission.type === 'protect_target') {
      const rem = Math.max(0, Math.ceil(this.mission.targetDuration - this.timeElapsed));
      timeText = `${rem}s left`;
      objectiveProgressText =
        this.mission.type === 'protect_target' && this.arena.alliedUnit
          ? `HQ ${Math.round(this.arena.alliedUnit.hp)} HP · ${rem}s`
          : `Survive ${rem}s`;
    } else if (this.mission.timeLimit > 0) {
      const rem = Math.max(0, Math.ceil(this.mission.timeLimit - this.timeElapsed));
      timeText = `${rem}s left`;
      if (this.mission.type === 'reach_extraction') {
        objectiveProgressText = 'Reach Extraction Zone';
      } else if (this.mission.type === 'escort' && this.arena.alliedUnit) {
        objectiveProgressText = `Convoy ${Math.round(this.arena.alliedUnit.hp)} HP`;
      }
    }

    this.callbacks.onHudUpdate({
      hp: Math.round(this.player.hp),
      maxHp: this.player.maxHp,
      shield: Math.round(this.player.shield),
      maxShield: this.player.maxShield,
      ammo: this.player.ammo,
      maxAmmo: this.player.maxAmmo,
      reloading: this.player.reloadTimer > 0,
      rocketReadyPct: 1 - this.player.rocketCooldown / this.player.rocketMaxCooldown,
      empReadyPct: 1 - this.player.empCooldown / this.player.empMaxCooldown,
      kills: this.kills,
      totalEnemies: alive + this.kills,
      objectiveProgressText,
      timeText,
      waveText: this.pendingWaveQueue.length > 0 ? `Wave ${this.waveIndex}` : `${alive} Hostiles`,
    });
  }

  private render(): void {
    const ctx = this.ctx;
    const palette = BIOME_PALETTES[this.arena.biome];

    // Camera shake
    const shakeMag = this.trauma * this.trauma * 14;
    const shakeX = (Math.random() * 2 - 1) * shakeMag;
    const shakeY = (Math.random() * 2 - 1) * shakeMag;

    ctx.save();
    ctx.fillStyle = palette.ground;
    ctx.fillRect(0, 0, this.viewportW, this.viewportH);

    ctx.translate(-this.camX + shakeX, -this.camY + shakeY);

    // Tactical terrain grid & organic biome patches/craters
    ctx.fillStyle = palette.patch;
    for (let i = 0; i < 18; i++) {
      const px = ((i * 397 + this.mission.mapSeed) % (this.arena.width - 180)) + 90;
      const py = ((i * 541 + this.mission.mapSeed * 3) % (this.arena.height - 180)) + 90;
      const rx = 38 + (i % 4) * 18;
      const ry = 24 + (i % 3) * 12;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, (i * 0.7) % Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    const startX = Math.floor(this.camX / 80) * 80;
    const startY = Math.floor(this.camY / 80) * 80;
    for (let x = startX; x < this.camX + this.viewportW + 80; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, this.camY);
      ctx.lineTo(x, this.camY + this.viewportH);
      ctx.stroke();
    }
    for (let y = startY; y < this.camY + this.viewportH + 80; y += 80) {
      ctx.beginPath();
      ctx.moveTo(this.camX, y);
      ctx.lineTo(this.camX + this.viewportW, y);
      ctx.stroke();
    }

    // Arena border hazard line
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, this.arena.width - 6, this.arena.height - 6);

    // Extraction Zone
    if (this.arena.extractionZone) {
      const z = this.arena.extractionZone;
      const pulse = 0.65 + 0.35 * Math.sin(performance.now() * 0.005);
      ctx.save();
      ctx.fillStyle = `rgba(16, 185, 129, ${0.15 * pulse})`;
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ecfdf5';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('EXTRACTION', z.x, z.y + 4);
      ctx.restore();
    }

    // Allied HQ or Escort Tank
    if (this.arena.alliedUnit) {
      const a = this.arena.alliedUnit;
      ctx.save();
      ctx.translate(a.x, a.y);
      if (a.isMobile) {
        ctx.rotate(a.angle);
        ctx.fillStyle = '#0284c7';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.fillRect(-24, -16, 48, 32);
        ctx.strokeRect(-24, -16, 48, 32);
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(-8, -8, 18, 16);
      } else {
        ctx.fillStyle = '#1e3a8a';
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-34, -34, 68, 68, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#dbeafe';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('HQ', 0, 5);
      }
      ctx.restore();
    }

    // Obstacles
    for (const o of this.arena.obstacles) {
      if (o.hp <= 0) continue;
      if (o.hitFlash > 0) o.hitFlash = Math.max(0, o.hitFlash - 0.016);
      this.renderObstacle(ctx, o);
    }

    // Enemies
    for (const e of this.enemies) {
      renderEnemyTank(ctx, e);
    }

    // Player
    renderPlayerTank(ctx, this.player, this.stats);

    // Projectiles & Particles
    this.bullets.render(ctx);
    this.particles.render(ctx);

    ctx.restore();

    // Minimap (top-right corner inside canvas so it stays zero-DOM-overhead)
    this.renderMinimap(ctx);
  }

  private renderObstacle(ctx: CanvasRenderingContext2D, o: Obstacle): void {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(o.x + 4, o.y + 5, o.w, o.h);

    if (o.hitFlash > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.restore();
      return;
    }

    if (o.kind === 'crate') {
      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeRect(o.x, o.y, o.w, o.h);
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(o.x + o.w, o.y + o.h);
      ctx.moveTo(o.x + o.w, o.y);
      ctx.lineTo(o.x, o.y + o.h);
      ctx.stroke();
    } else if (o.kind === 'barrel') {
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(o.x + o.w / 2, o.y + o.h / 2, o.w * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (o.kind === 'sandbag') {
      ctx.fillStyle = '#a18867';
      ctx.strokeStyle = '#5c4b37';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(o.x, o.y, o.w, o.h, 8);
      ctx.fill();
      ctx.stroke();
    } else if (o.kind === 'rock') {
      ctx.fillStyle = '#57534e';
      ctx.strokeStyle = '#292524';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(o.x, o.y, o.w, o.h, 16);
      ctx.fill();
      ctx.stroke();
    } else {
      // Concrete building
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeRect(o.x, o.y, o.w, o.h);
      ctx.fillStyle = '#334155';
      ctx.fillRect(o.x + 10, o.y + 10, o.w - 20, o.h - 20);
    }
    ctx.restore();
  }

  private renderMinimap(ctx: CanvasRenderingContext2D): void {
    const mw = 132;
    const mh = 95;
    const mx = this.viewportW - mw - 14;
    const my = 66;
    const sx = mw / this.arena.width;
    const sy = mh / this.arena.height;

    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeRect(mx, my, mw, mh);

    if (this.arena.extractionZone) {
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(
        mx + this.arena.extractionZone.x * sx,
        my + this.arena.extractionZone.y * sy,
        4,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    for (const e of this.enemies) {
      if (e.koTimer > 0) continue;
      ctx.fillStyle = e.type === 'boss' ? '#f97316' : '#ef4444';
      ctx.beginPath();
      ctx.arc(mx + e.x * sx, my + e.y * sy, e.type === 'boss' ? 4 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(mx + this.player.x * sx, my + this.player.y * sy, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private moveCircleWithObstacles(
    actor: { x: number; y: number; radius: number },
    dx: number,
    dy: number
  ): void {
    actor.x += dx;
    if (this.collidesWithObstacles(actor.x, actor.y, actor.radius)) {
      actor.x -= dx;
    }
    actor.y += dy;
    if (this.collidesWithObstacles(actor.x, actor.y, actor.radius)) {
      actor.y -= dy;
    }
    actor.x = Math.max(actor.radius + 8, Math.min(this.arena.width - actor.radius - 8, actor.x));
    actor.y = Math.max(actor.radius + 8, Math.min(this.arena.height - actor.radius - 8, actor.y));
  }

  private collidesWithObstacles(x: number, y: number, radius: number): boolean {
    for (const o of this.arena.obstacles) {
      if (o.hp <= 0) continue;
      const closestX = Math.max(o.x, Math.min(x, o.x + o.w));
      const closestY = Math.max(o.y, Math.min(y, o.y + o.h));
      if (Math.hypot(x - closestX, y - closestY) < radius) {
        return true;
      }
    }
    return false;
  }

  private findNearestEnemy(x: number, y: number, maxRange: number): EnemyTank | null {
    let best: EnemyTank | null = null;
    let bestDist = maxRange;
    for (const e of this.enemies) {
      if (e.koTimer > 0) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  private lerpAngle(a: number, b: number, t: number): number {
    let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return a + diff * Math.min(1, t);
  }
}
