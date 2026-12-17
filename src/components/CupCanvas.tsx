import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import Matter from 'matter-js';
import { getFlavourById } from '../config/menu';
import { soundEngine } from '../audio/soundEngine';
import { ActiveAction, DrinkConfig, StepIndex } from '../types/drink';

export interface CupCanvasHandle {
  spawnPearls: (hasBrownSugar: boolean, hasPoppingBoba: boolean, hasLycheeJelly: boolean) => void;
  startTeaPour: (iceCount: number) => void;
  startMilkPour: (hasCheeseFoam: boolean) => void;
  triggerSeal: () => void;
  pulseShake: (intensity: number) => void;
  setStrawHover: (hovering: boolean, pushProgress?: number) => void;
  triggerPop: () => void;
  resetCup: () => void;
}

interface CupCanvasProps {
  drink: DrinkConfig;
  step: StepIndex;
  activeAction: ActiveAction;
  mixProgress: number;
  onMixProgressChange: (pct: number) => void;
  onShakeComplete: () => void;
  onSealClick?: () => void;
  onPopTriggered?: () => void;
  onCupEmpty?: () => void;
  reducedMotion: boolean;
  isCupEmpty: boolean;
  cupDragToSealer?: boolean;
  onDragCupNearSealer?: (near: boolean) => void;
  onDropCupIntoSealer?: () => void;
}

type IngredientKind = 'pearl' | 'boba' | 'jelly' | 'ice';

interface IngredientMeta {
  kind: IngredientKind;
  radius: number;
  rotationOffset: number;
  sucked?: boolean;
  suckProgress?: number; // 0..1 ascending straw
}

interface MilkPlume {
  x: number; // local cup x
  y: number; // local cup y
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  seed: number;
}

interface Droplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  alpha: number;
}

interface FoamBubble {
  x: number;
  yOffset: number;
  r: number;
  alpha: number;
}

// Logical canvas size
const CANVAS_W = 340;
const CANVAS_H = 440;

// Cup geometry in cup-local space (center = 0, 0)
const CUP_H = 276;
const CUP_TOP_Y = -CUP_H / 2; // -138
const CUP_BOT_Y = CUP_H / 2; // +138
const CUP_TOP_HW = 82;
const CUP_BOT_HW = 57;
const BASE_CX = CANVAS_W / 2; // 170
const BASE_CY = 252; // leaves room above for straw hover & below for coaster

function cupHalfWidthAt(ly: number): number {
  const t = Math.max(0, Math.min(1, (ly - CUP_TOP_Y) / CUP_H));
  return CUP_TOP_HW * (1 - t) + CUP_BOT_HW * t;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const c = Math.max(0, Math.min(1, t));
  const r = Math.round(r1 + (r2 - r1) * c);
  const g = Math.round(g1 + (g2 - g1) * c);
  const b = Math.round(b1 + (b2 - b1) * c);
  return `rgb(${r}, ${g}, ${b})`;
}

export const CupCanvas = React.forwardRef<CupCanvasHandle, CupCanvasProps>(
  (
    {
      drink,
      step,
      activeAction,
      mixProgress,
      onMixProgressChange,
      onShakeComplete,
      onPopTriggered,
      onCupEmpty,
      reducedMotion,
      isCupEmpty,
      onDragCupNearSealer,
      onDropCupIntoSealer,
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [isSipping, setIsSipping] = useState(false);

    // Keep latest props in refs for the 60fps animation loop
    const propsRef = useRef({
      drink,
      step,
      activeAction,
      mixProgress,
      reducedMotion,
      isCupEmpty,
      onMixProgressChange,
      onShakeComplete,
      onPopTriggered,
      onCupEmpty,
      onDragCupNearSealer,
      onDropCupIntoSealer,
    });
    propsRef.current = {
      drink,
      step,
      activeAction,
      mixProgress,
      reducedMotion,
      isCupEmpty,
      onMixProgressChange,
      onShakeComplete,
      onPopTriggered,
      onCupEmpty,
      onDragCupNearSealer,
      onDropCupIntoSealer,
    };

    // Mutable simulation state inside ref
    const simRef = useRef({
      engine: null as Matter.Engine | null,
      walls: {
        floor: null as Matter.Body | null,
        left: null as Matter.Body | null,
        right: null as Matter.Body | null,
        lid: null as Matter.Body | null,
      },
      bodies: [] as Array<{ body: Matter.Body; meta: IngredientMeta }>,
      // Cup transform in canvas space
      cupX: BASE_CX,
      cupY: BASE_CY,
      prevCupX: BASE_CX,
      prevCupY: BASE_CY,
      cupVx: 0,
      cupVy: 0,
      cupAngle: 0,
      cupSquashY: 1,
      cupSquashX: 1,
      cupJoltY: 0,
      // Dragging the cup (Step 4 seal drag or Step 5 shake)
      draggingCup: false,
      dragStartPointerX: 0,
      dragStartPointerY: 0,
      dragTargetX: BASE_CX,
      dragTargetY: BASE_CY,
      shakeMixAccum: 0,
      shakeDoneFired: false,
      // Liquid state
      liquidFill: 0, // 0..0.82
      targetLiquidFill: 0,
      milkFill: 0, // 0..1 of milk added
      targetMilkFill: 0,
      hasBrownSugarStripes: false,
      hasCheeseFoam: false,
      cheeseFoamAlpha: 0,
      pouringStream: null as null | { type: 'tea' | 'milk'; progress: number; wobblePhase: number },
      // 32 spring-connected wave points
      waveY: new Float32Array(32),
      waveVy: new Float32Array(32),
      // Milk swirling plumes
      plumes: [] as MilkPlume[],
      // Foam bubbles beneath seal
      foamBubbles: [] as FoamBubble[],
      // Seal & Pop state
      sealed: false,
      sealPopped: false,
      sealDimple: 0, // 0..1 when pushing straw
      strawHovering: false,
      strawPush: 0, // 0..1
      strawPlunged: false,
      strawY: -220, // local cup Y of straw tip
      flapOpenProgress: 0, // 0..1 torn flaps
      droplets: [] as Droplet[],
      // Sticker
      stickerVisible: false,
      // Sipping
      sipping: false,
      sipSuckTimer: 0,
      slurpSoundTimer: 0,
      // Spawn queue for staggered pearl/extra drops
      pendingSpawns: [] as Array<{ delay: number; kind: IngredientKind }>,
      time: 0,
    });

    // Helper to build/rebuild Matter.js engine & walls
    const initPhysics = () => {
      const sim = simRef.current;
      const engine = Matter.Engine.create({
        gravity: { x: 0, y: 1.1, scale: 0.001 },
        positionIterations: 8,
        velocityIterations: 6,
      });

      const wallOpts: Matter.IChamferableBodyDefinition = {
        isStatic: true,
        restitution: 0.35,
        friction: 0.2,
      };
      const wallAngle = Math.atan2(CUP_TOP_HW - CUP_BOT_HW, CUP_H);
      const floor = Matter.Bodies.rectangle(BASE_CX, BASE_CY + CUP_BOT_Y + 18, 220, 36, wallOpts);
      const left = Matter.Bodies.rectangle(
        BASE_CX - (CUP_TOP_HW + CUP_BOT_HW) / 2 - 18,
        BASE_CY,
        36,
        CUP_H + 60,
        { ...wallOpts, angle: -wallAngle }
      );
      const right = Matter.Bodies.rectangle(
        BASE_CX + (CUP_TOP_HW + CUP_BOT_HW) / 2 + 18,
        BASE_CY,
        36,
        CUP_H + 60,
        { ...wallOpts, angle: wallAngle }
      );
      const lid = Matter.Bodies.rectangle(BASE_CX, BASE_CY + CUP_TOP_Y - 18, 220, 36, {
        ...wallOpts,
        collisionFilter: { mask: 0 }, // inactive until sealed
      });

      Matter.Composite.add(engine.world, [floor, left, right, lid]);
      sim.engine = engine;
      sim.walls = { floor, left, right, lid };
      sim.bodies = [];
    };

    const spawnIngredientBody = (kind: IngredientKind) => {
      const sim = simRef.current;
      if (!sim.engine) return;

      const lx = (Math.random() - 0.5) * 86;
      const ly = CUP_TOP_Y - 22 - Math.random() * 18;
      const cos = Math.cos(sim.cupAngle);
      const sin = Math.sin(sim.cupAngle);
      const wx = sim.cupX + lx * cos - ly * sin;
      const wy = sim.cupY + lx * sin + ly * cos;

      let body: Matter.Body;
      let radius = 9;
      if (kind === 'pearl') {
        radius = 8.4 + Math.random() * 1.4;
        body = Matter.Bodies.circle(wx, wy, radius, {
          restitution: 0.36,
          friction: 0.14,
          frictionAir: 0.015,
          density: 0.0022,
        });
      } else if (kind === 'boba') {
        radius = 7.6 + Math.random() * 1.1;
        body = Matter.Bodies.circle(wx, wy, radius, {
          restitution: 0.45,
          friction: 0.12,
          frictionAir: 0.016,
          density: 0.0019,
        });
      } else if (kind === 'jelly') {
        radius = 9.5;
        body = Matter.Bodies.rectangle(wx, wy, 17, 17, {
          chamfer: { radius: 4 },
          restitution: 0.28,
          friction: 0.2,
          frictionAir: 0.02,
          density: 0.0018,
          angle: Math.random() * Math.PI,
        });
      } else {
        // Ice cube: floats in liquid
        radius = 15;
        const iceY = CUP_TOP_Y + 40;
        const ix = sim.cupX + (Math.random() - 0.5) * 84;
        const iy = sim.cupY + iceY - Math.random() * 20;
        body = Matter.Bodies.rectangle(ix, iy, 28, 26, {
          chamfer: { radius: 5 },
          restitution: 0.25,
          friction: 0.12,
          frictionAir: 0.04,
          density: 0.0009,
          angle: (Math.random() - 0.5) * 0.8,
        });
      }

      Matter.Body.setVelocity(body, {
        x: (Math.random() - 0.5) * 1.4,
        y: 1.5 + Math.random() * 1.5,
      });

      Matter.Composite.add(sim.engine.world, body);
      sim.bodies.push({
        body,
        meta: {
          kind,
          radius,
          rotationOffset: Math.random() * Math.PI * 2,
        },
      });
    };

    useImperativeHandle(ref, () => ({
      spawnPearls(hasBrownSugar, hasPoppingBoba, hasLycheeJelly) {
        const sim = simRef.current;
        sim.hasBrownSugarStripes = hasBrownSugar;
        const queue: Array<{ delay: number; kind: IngredientKind }> = [];
        for (let i = 0; i < 40; i++) {
          queue.push({ delay: i * 18, kind: 'pearl' });
        }
        if (hasPoppingBoba) {
          for (let i = 0; i < 12; i++) {
            queue.push({ delay: 40 * 18 + i * 26, kind: 'boba' });
          }
        }
        if (hasLycheeJelly) {
          for (let i = 0; i < 9; i++) {
            queue.push({ delay: 40 * 18 + (hasPoppingBoba ? 320 : 0) + i * 32, kind: 'jelly' });
          }
        }
        sim.pendingSpawns.push(...queue);
      },

      startTeaPour(iceCount) {
        const sim = simRef.current;
        sim.targetLiquidFill = 0.55;
        sim.pouringStream = { type: 'tea', progress: 0, wobblePhase: 0 };
        // Add ice cubes staggered slightly after tea starts
        for (let i = 0; i < iceCount; i++) {
          sim.pendingSpawns.push({ delay: 220 + i * 110, kind: 'ice' });
        }
      },

      startMilkPour(hasCheeseFoam) {
        const sim = simRef.current;
        sim.targetLiquidFill = 0.8;
        sim.targetMilkFill = 1;
        sim.hasCheeseFoam = hasCheeseFoam;
        sim.pouringStream = { type: 'milk', progress: 0, wobblePhase: 0 };
        // Seed initial milk plumes
        for (let i = 0; i < 28; i++) {
          sim.plumes.push({
            x: (Math.random() - 0.5) * 90,
            y: CUP_BOT_Y - 195 + Math.random() * 60,
            vx: (Math.random() - 0.5) * 0.7,
            vy: 0.4 + Math.random() * 0.9,
            r: 14 + Math.random() * 18,
            alpha: 0.25 + Math.random() * 0.35,
            seed: Math.random() * 100,
          });
        }
      },

      triggerSeal() {
        const sim = simRef.current;
        sim.sealed = true;
        sim.cupJoltY = 6;
        if (sim.walls.lid) {
          sim.walls.lid.collisionFilter.mask = 0xffffffff;
        }
        // Generate subtle foam bubble positions for shake phase
        sim.foamBubbles = Array.from({ length: 28 }, () => ({
          x: (Math.random() - 0.5) * (CUP_TOP_HW * 1.75),
          yOffset: Math.random() * 11,
          r: 1.6 + Math.random() * 2.8,
          alpha: 0.4 + Math.random() * 0.45,
        }));
      },

      pulseShake(intensity) {
        const sim = simRef.current;
        if (propsRef.current.reducedMotion) {
          sim.shakeMixAccum = 1;
          onMixProgressChange(100);
          if (!sim.shakeDoneFired) {
            sim.shakeDoneFired = true;
            onShakeComplete();
          }
          return;
        }
        const angle = (Math.random() - 0.5) * 0.35;
        sim.cupX = BASE_CX + Math.sin(sim.time * 18) * 32 * intensity;
        sim.cupY = BASE_CY + Math.cos(sim.time * 22) * 24 * intensity;
        sim.cupAngle = angle * intensity;
        for (const item of sim.bodies) {
          Matter.Body.applyForce(item.body, item.body.position, {
            x: (Math.random() - 0.5) * 0.018 * intensity,
            y: (-0.014 - Math.random() * 0.014) * intensity,
          });
        }
        sim.waveVy[Math.floor(Math.random() * 32)] += (Math.random() - 0.5) * 14 * intensity;
        sim.shakeMixAccum = Math.min(1, sim.shakeMixAccum + 0.032 * intensity);
        const pct = Math.min(100, Math.round(sim.shakeMixAccum * 100));
        onMixProgressChange(pct);
        soundEngine.playShakeRattle(intensity);
        if (pct >= 100 && !sim.shakeDoneFired) {
          sim.shakeDoneFired = true;
          onShakeComplete();
        }
      },

      setStrawHover(hovering, pushProgress = 0) {
        const sim = simRef.current;
        sim.strawHovering = hovering;
        sim.strawPush = Math.max(0, Math.min(1, pushProgress));
        sim.sealDimple = sim.strawPush;
        if (hovering && !sim.strawPlunged) {
          sim.cupSquashY = 1 - sim.strawPush * 0.03;
          sim.cupSquashX = 1 + sim.strawPush * 0.022;
        }
      },

      triggerPop() {
        const sim = simRef.current;
        if (sim.sealPopped) return;
        sim.sealPopped = true;
        sim.sealDimple = 0;
        sim.strawHovering = false;
        sim.strawPlunged = true;
        sim.strawY = CUP_BOT_Y - 12;
        sim.flapOpenProgress = 1;
        sim.cupJoltY = 11;
        sim.cupSquashY = 0.94;
        sim.cupSquashX = 1.045;
        sim.stickerVisible = true;

        // Big splash ripple across liquid surface
        for (let i = 0; i < 32; i++) {
          const distFromCenter = Math.abs(i - 15.5);
          sim.waveVy[i] += (distFromCenter < 6 ? 12 : -5) * (Math.random() * 0.5 + 0.75);
        }

        // Droplets jumping out of the puncture!
        const flavour = getFlavourById(propsRef.current.drink.flavourId);
        for (let i = 0; i < 14; i++) {
          const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.1;
          const speed = 4 + Math.random() * 6.5;
          sim.droplets.push({
            x: (Math.random() - 0.5) * 14,
            y: CUP_TOP_Y - 4,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            r: 2.2 + Math.random() * 2.5,
            color: flavour.mixedColor,
            alpha: 0.95,
          });
        }

        // Scatter nearby pearls gently
        for (const item of sim.bodies) {
          Matter.Body.applyForce(item.body, item.body.position, {
            x: (Math.random() - 0.5) * 0.008,
            y: -0.006,
          });
        }

        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(45);
          } catch {
            // ignore
          }
        }
        soundEngine.playPop();
      },

      resetCup() {
        const sim = simRef.current;
        if (sim.engine) {
          for (const item of sim.bodies) {
            Matter.Composite.remove(sim.engine.world, item.body);
          }
        }
        sim.bodies = [];
        sim.pendingSpawns = [];
        sim.cupX = BASE_CX;
        sim.cupY = BASE_CY;
        sim.prevCupX = BASE_CX;
        sim.prevCupY = BASE_CY;
        sim.cupVx = 0;
        sim.cupVy = 0;
        sim.cupAngle = 0;
        sim.cupSquashY = 1;
        sim.cupSquashX = 1;
        sim.cupJoltY = 0;
        sim.draggingCup = false;
        sim.shakeMixAccum = 0;
        sim.shakeDoneFired = false;
        sim.liquidFill = 0;
        sim.targetLiquidFill = 0;
        sim.milkFill = 0;
        sim.targetMilkFill = 0;
        sim.hasBrownSugarStripes = false;
        sim.hasCheeseFoam = false;
        sim.cheeseFoamAlpha = 0;
        sim.pouringStream = null;
        sim.waveY.fill(0);
        sim.waveVy.fill(0);
        sim.plumes = [];
        sim.foamBubbles = [];
        sim.sealed = false;
        sim.sealPopped = false;
        sim.sealDimple = 0;
        sim.strawHovering = false;
        sim.strawPush = 0;
        sim.strawPlunged = false;
        sim.strawY = -220;
        sim.flapOpenProgress = 0;
        sim.droplets = [];
        sim.stickerVisible = false;
        sim.sipping = false;
        if (sim.walls.lid) {
          sim.walls.lid.collisionFilter.mask = 0;
        }
      },
    }));

    useEffect(() => {
      initPhysics();
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let rafId = 0;
      let lastTime = performance.now();

      const updatePhysicsAndSim = (dtMs: number) => {
        const sim = simRef.current;
        const { drink: curDrink, step: curStep, activeAction: curAction, mixProgress: curMix, isCupEmpty: curEmpty } =
          propsRef.current;
        const dtSec = Math.min(0.033, dtMs / 1000);
        sim.time += dtSec;

        // 1. Process staggered ingredient spawns
        if (sim.pendingSpawns.length > 0) {
          const remaining: typeof sim.pendingSpawns = [];
          for (const item of sim.pendingSpawns) {
            item.delay -= dtMs;
            if (item.delay <= 0) {
              spawnIngredientBody(item.kind);
              if (item.kind === 'pearl' && Math.random() < 0.45) {
                soundEngine.playPearlClick(0.08 + Math.random() * 0.06);
              }
            } else {
              remaining.push(item);
            }
          }
          sim.pendingSpawns = remaining;
        }

        // 2. Cup spring motion (returns to coaster when not dragging)
        if (!sim.draggingCup && curAction !== 'shaking-auto') {
          sim.cupX += (BASE_CX - sim.cupX) * 0.16;
          sim.cupY += (BASE_CY - sim.cupY) * 0.16;
          sim.cupAngle += (0 - sim.cupAngle) * 0.16;
        } else if (sim.draggingCup) {
          sim.cupX += (sim.dragTargetX - sim.cupX) * 0.48;
          sim.cupY += (sim.dragTargetY - sim.cupY) * 0.48;
          const vx = sim.cupX - sim.prevCupX;
          const targetAngle = Math.max(-0.28, Math.min(0.28, vx * 0.012));
          sim.cupAngle += (targetAngle - sim.cupAngle) * 0.25;
        }

        // Measure cup velocity & acceleration for shaking + sloshing
        const newVx = sim.cupX - sim.prevCupX;
        const newVy = sim.cupY - sim.prevCupY;
        const ax = newVx - sim.cupVx;
        const ay = newVy - sim.cupVy;
        sim.cupVx = newVx;
        sim.cupVy = newVy;
        sim.prevCupX = sim.cupX;
        sim.prevCupY = sim.cupY;

        // Recover squash & jolt
        sim.cupJoltY += (0 - sim.cupJoltY) * 0.2;
        if (!sim.strawHovering) {
          sim.cupSquashY += (1 - sim.cupSquashY) * 0.18;
          sim.cupSquashX += (1 - sim.cupSquashX) * 0.18;
        }

        // Manual shaking accumulation (Step 4 -> step === 4 means Shake is active!)
        if (curStep === 4 && sim.draggingCup && !sim.shakeDoneFired) {
          const accelMag = Math.hypot(ax, ay);
          if (accelMag > 2.2) {
            const gain = Math.min(0.036, accelMag * 0.0021);
            sim.shakeMixAccum = Math.min(1, sim.shakeMixAccum + gain);
            const pct = Math.min(100, Math.round(sim.shakeMixAccum * 100));
            propsRef.current.onMixProgressChange(pct);
            soundEngine.playShakeRattle(Math.min(1, accelMag / 18));
            if (pct >= 100) {
              sim.shakeDoneFired = true;
              sim.draggingCup = false;
              propsRef.current.onShakeComplete();
            }
          }
        }

        // 3. Liquid level & pouring stream
        if (sim.pouringStream) {
          sim.pouringStream.progress += dtSec * 0.9;
          sim.pouringStream.wobblePhase += dtSec * 14;
          // Ripple center of wave surface
          const hitIdx = 15 + Math.round(Math.sin(sim.pouringStream.wobblePhase * 0.5) * 2);
          sim.waveVy[hitIdx] += 1.9;
          if (sim.pouringStream.progress >= 1) {
            sim.pouringStream = null;
          }
        }

        if (!sim.sipping) {
          sim.liquidFill += (sim.targetLiquidFill - sim.liquidFill) * 0.08;
        }
        sim.milkFill += (sim.targetMilkFill - sim.milkFill) * 0.07;
        if (sim.hasCheeseFoam && sim.milkFill > 0.35) {
          sim.cheeseFoamAlpha = Math.min(1, sim.cheeseFoamAlpha + dtSec * 1.4);
        }

        // 4. Bonus Sipping logic
        if (sim.sipping && curStep === 6 && !curEmpty) {
          sim.liquidFill = Math.max(0, sim.liquidFill - dtSec * 0.17);
          sim.targetLiquidFill = sim.liquidFill;

          sim.slurpSoundTimer -= dtSec;
          if (sim.slurpSoundTimer <= 0) {
            soundEngine.playSlurp();
            sim.slurpSoundTimer = 0.24;
          }

          // Gently suck pearls near the bottom of the straw
          sim.sipSuckTimer -= dtSec;
          if (sim.sipSuckTimer <= 0 && sim.liquidFill > 0.02) {
            const candidate = sim.bodies.find(
              (b) => (b.meta.kind === 'pearl' || b.meta.kind === 'boba') && !b.meta.sucked
            );
            if (candidate) {
              candidate.meta.sucked = true;
              candidate.meta.suckProgress = 0;
              sim.sipSuckTimer = 0.14;
            }
          }

          if (sim.liquidFill <= 0.005) {
            sim.liquidFill = 0;
            sim.sipping = false;
            setIsSipping(false);
            propsRef.current.onCupEmpty?.();
          }
        }

        // Advance sucked pearls up the straw
        for (let i = sim.bodies.length - 1; i >= 0; i--) {
          const item = sim.bodies[i];
          if (item.meta.sucked) {
            item.meta.suckProgress = (item.meta.suckProgress ?? 0) + dtSec * 2.4;
            if (item.meta.suckProgress >= 1) {
              if (sim.engine) {
                Matter.Composite.remove(sim.engine.world, item.body);
              }
              sim.bodies.splice(i, 1);
            }
          }
        }

        // 5. Update 32-point spring liquid surface
        const nWaves = 32;
        const sloshDrive = -ax * 0.28 + Math.sin(sim.cupAngle) * 1.4;
        for (let i = 0; i < nWaves; i++) {
          const norm = (i / (nWaves - 1)) * 2 - 1; // -1..1
          const springF = -0.14 * sim.waveY[i] - 0.08 * sim.waveVy[i];
          sim.waveVy[i] += springF + norm * sloshDrive;
          sim.waveY[i] += sim.waveVy[i];
        }
        // Neighbor spreading
        for (let pass = 0; pass < 2; pass++) {
          for (let i = 0; i < nWaves; i++) {
            if (i > 0) {
              const d = 0.18 * (sim.waveY[i] - sim.waveY[i - 1]);
              sim.waveVy[i - 1] += d;
            }
            if (i < nWaves - 1) {
              const d = 0.18 * (sim.waveY[i] - sim.waveY[i + 1]);
              sim.waveVy[i + 1] += d;
            }
          }
        }

        // 6. Milk swirling plumes
        const liquidTopLocalY = CUP_BOT_Y - CUP_H * sim.liquidFill;
        if (sim.plumes.length > 0 && sim.liquidFill > 0.05) {
          for (const p of sim.plumes) {
            const curlX = Math.sin(p.y * 0.045 + sim.time * 1.7 + p.seed) * 0.45;
            const curlY = Math.cos(p.x * 0.045 + sim.time * 1.3 + p.seed) * 0.35;
            p.vx = p.vx * 0.96 + curlX * 0.12 + ax * -0.04;
            p.vy = p.vy * 0.96 + curlY * 0.12 + 0.02;
            p.x += p.vx;
            p.y += p.vy;
            const hw = cupHalfWidthAt(p.y) - 6;
            if (p.x < -hw) {
              p.x = -hw;
              p.vx *= -0.5;
            } else if (p.x > hw) {
              p.x = hw;
              p.vx *= -0.5;
            }
            if (p.y < liquidTopLocalY + 8) {
              p.y = liquidTopLocalY + 8;
              p.vy = Math.abs(p.vy) * 0.5;
            } else if (p.y > CUP_BOT_Y - 12) {
              p.y = CUP_BOT_Y - 12;
              p.vy = -Math.abs(p.vy) * 0.4;
            }
          }
        }

        // 7. Droplets
        for (let i = sim.droplets.length - 1; i >= 0; i--) {
          const d = sim.droplets[i];
          d.vy += 0.32;
          d.x += d.vx;
          d.y += d.vy;
          d.alpha -= 0.018;
          if (d.alpha <= 0) {
            sim.droplets.splice(i, 1);
          }
        }

        // 8. Sync Matter.js walls with cup transform & apply buoyancy/containment
        if (sim.engine) {
          const wallAngle = Math.atan2(CUP_TOP_HW - CUP_BOT_HW, CUP_H);
          const cos = Math.cos(sim.cupAngle);
          const sin = Math.sin(sim.cupAngle);
          const toWorld = (lx: number, ly: number) => ({
            x: sim.cupX + lx * cos - ly * sin,
            y: sim.cupY + lx * sin + ly * cos,
          });

          if (sim.walls.floor) {
            Matter.Body.setPosition(sim.walls.floor, toWorld(0, CUP_BOT_Y + 18));
            Matter.Body.setAngle(sim.walls.floor, sim.cupAngle);
            Matter.Body.setVelocity(sim.walls.floor, { x: sim.cupVx, y: sim.cupVy });
          }
          if (sim.walls.lid) {
            Matter.Body.setPosition(sim.walls.lid, toWorld(0, CUP_TOP_Y - 18));
            Matter.Body.setAngle(sim.walls.lid, sim.cupAngle);
            Matter.Body.setVelocity(sim.walls.lid, { x: sim.cupVx, y: sim.cupVy });
          }
          if (sim.walls.left) {
            Matter.Body.setPosition(
              sim.walls.left,
              toWorld(-(CUP_TOP_HW + CUP_BOT_HW) / 2 - 18, 0)
            );
            Matter.Body.setAngle(sim.walls.left, sim.cupAngle - wallAngle);
            Matter.Body.setVelocity(sim.walls.left, { x: sim.cupVx, y: sim.cupVy });
          }
          if (sim.walls.right) {
            Matter.Body.setPosition(
              sim.walls.right,
              toWorld((CUP_TOP_HW + CUP_BOT_HW) / 2 + 18, 0)
            );
            Matter.Body.setAngle(sim.walls.right, sim.cupAngle + wallAngle);
            Matter.Body.setVelocity(sim.walls.right, { x: sim.cupVx, y: sim.cupVy });
          }

          // Apply inertial shake force + water drag + ice buoyancy
          for (const item of sim.bodies) {
            if (item.meta.sucked) continue;
            const b = item.body;
            // Inertial push from cup acceleration
            if (Math.abs(ax) > 0.2 || Math.abs(ay) > 0.2) {
              Matter.Body.applyForce(b, b.position, {
                x: -ax * 0.00055 * b.mass,
                y: -ay * 0.00055 * b.mass,
              });
            }

            // Local coords
            const dx = b.position.x - sim.cupX;
            const dy = b.position.y - sim.cupY;
            const ly = -dx * sin + dy * cos;

            // Submerged in liquid?
            if (sim.liquidFill > 0.05 && ly > liquidTopLocalY) {
              // Fluid drag
              Matter.Body.setVelocity(b, {
                x: b.velocity.x * 0.94,
                y: b.velocity.y * 0.94,
              });
              if (item.meta.kind === 'ice') {
                // Buoyancy pulls ice to float right under liquid surface
                const targetFloatY = liquidTopLocalY + 14;
                const depth = ly - targetFloatY;
                Matter.Body.applyForce(b, b.position, {
                  x: 0,
                  y: -0.0014 * b.mass - depth * 0.00008,
                });
              }
            }
          }

          Matter.Engine.update(sim.engine, 1000 / 60);

          // Exact trapezoidal cup-interior containment safety pass (zero pearls ever escape!)
          for (const item of sim.bodies) {
            if (item.meta.sucked) continue;
            const b = item.body;
            const dx = b.position.x - sim.cupX;
            const dy = b.position.y - sim.cupY;
            let lx = dx * cos + dy * sin;
            let ly = -dx * sin + dy * cos;
            const r = item.meta.radius;
            let clamped = false;

            const topBound = sim.sealed ? CUP_TOP_Y + r + 3 : CUP_TOP_Y - 50;
            if (ly + r > CUP_BOT_Y - 2) {
              ly = CUP_BOT_Y - 2 - r;
              clamped = true;
            }
            if (ly < topBound) {
              ly = topBound;
              clamped = true;
            }
            const maxHalf = cupHalfWidthAt(ly) - r - 2;
            if (lx > maxHalf) {
              lx = maxHalf;
              clamped = true;
            } else if (lx < -maxHalf) {
              lx = -maxHalf;
              clamped = true;
            }

            if (clamped) {
              Matter.Body.setPosition(b, {
                x: sim.cupX + lx * cos - ly * sin,
                y: sim.cupY + lx * sin + ly * cos,
              });
              Matter.Body.setVelocity(b, {
                x: sim.cupVx + (b.velocity.x - sim.cupVx) * 0.45,
                y: sim.cupVy + (b.velocity.y - sim.cupVy) * 0.45,
              });
            }
          }
        }

        // unused ref check suppression
        void curDrink;
        void curMix;
      };

      const drawScene = () => {
        const sim = simRef.current;
        const { drink: curDrink, step: curStep, mixProgress: curMix } = propsRef.current;
        const flavour = getFlavourById(curDrink.flavourId);

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = CANVAS_W * dpr;
        const targetH = CANVAS_H * dpr;
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

        // 0. Round Paper Coaster at base
        const coasterY = BASE_CY + CUP_BOT_Y + 6;
        ctx.save();
        ctx.translate(BASE_CX, coasterY);
        ctx.fillStyle = 'rgba(58, 34, 24, 0.10)';
        ctx.beginPath();
        ctx.ellipse(0, 6, 94, 17, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fffaf3';
        ctx.strokeStyle = '#d7c3ae';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 92, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 111, 145, 0.35)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 82, 12.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Subtle cup shadow on coaster
        ctx.save();
        const shadowScale = Math.max(0.5, 1 - Math.abs(sim.cupY - BASE_CY) / 140);
        ctx.fillStyle = `rgba(42, 26, 18, ${0.14 * shadowScale})`;
        ctx.beginPath();
        ctx.ellipse(sim.cupX, coasterY - 1, 56 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Enter cup-local transform
        ctx.save();
        ctx.translate(sim.cupX, sim.cupY + sim.cupJoltY);
        ctx.rotate(sim.cupAngle);
        ctx.scale(sim.cupSquashX, sim.cupSquashY);

        const traceCupPath = () => {
          ctx.beginPath();
          ctx.moveTo(-CUP_TOP_HW, CUP_TOP_Y);
          ctx.lineTo(CUP_TOP_HW, CUP_TOP_Y);
          ctx.lineTo(CUP_BOT_HW, CUP_BOT_Y);
          ctx.quadraticCurveTo(0, CUP_BOT_Y + 9, -CUP_BOT_HW, CUP_BOT_Y);
          ctx.closePath();
        };

        // Subtle back glass tint
        traceCupPath();
        ctx.fillStyle = 'rgba(255, 250, 243, 0.34)';
        ctx.fill();

        // Clip inside cup for layers 1..5
        ctx.save();
        traceCupPath();
        ctx.clip();

        const mixT = Math.max(0, Math.min(1, curMix / 100));
        const liquidTopY = CUP_BOT_Y - CUP_H * sim.liquidFill;

        // Build wave path helper
        const buildLiquidClip = () => {
          ctx.beginPath();
          const nWaves = 32;
          for (let i = 0; i < nWaves; i++) {
            const x = -CUP_TOP_HW - 8 + ((CUP_TOP_HW * 2 + 16) * i) / (nWaves - 1);
            const y = liquidTopY + sim.waveY[i];
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.lineTo(CUP_TOP_HW + 10, CUP_BOT_Y + 20);
          ctx.lineTo(-CUP_TOP_HW - 10, CUP_BOT_Y + 20);
          ctx.closePath();
        };

        // LAYER 1: Drink body
        if (sim.liquidFill > 0.005) {
          ctx.save();
          buildLiquidClip();
          ctx.clip();

          const baseBottomColor = lerpColor(flavour.teaColor, flavour.mixedColor, mixT);
          const unmixedTopColor =
            sim.milkFill > 0.05
              ? lerpColor(flavour.teaColor, '#f7efe5', Math.min(0.82, sim.milkFill * 0.78))
              : flavour.teaColor;
          const topColor = lerpColor(unmixedTopColor, flavour.mixedColor, mixT);

          const grad = ctx.createLinearGradient(0, liquidTopY, 0, CUP_BOT_Y);
          grad.addColorStop(0, topColor);
          grad.addColorStop(0.45, lerpColor(topColor, baseBottomColor, 0.55));
          grad.addColorStop(1, baseBottomColor);
          ctx.fillStyle = grad;
          ctx.fillRect(-CUP_TOP_HW - 10, liquidTopY - 30, CUP_TOP_HW * 2 + 20, CUP_H + 50);

          // LAYER 2: Milk swirls (curling plumes fading as drink mixes)
          if (sim.plumes.length > 0 && mixT < 0.98) {
            const plumeOpacityScale = 1 - mixT * 0.95;
            for (const p of sim.plumes) {
              const pGrad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r);
              const a = p.alpha * plumeOpacityScale;
              pGrad.addColorStop(0, `rgba(255, 251, 245, ${a})`);
              pGrad.addColorStop(0.65, `rgba(255, 248, 238, ${a * 0.45})`);
              pGrad.addColorStop(1, 'rgba(255, 248, 238, 0)');
              ctx.fillStyle = pGrad;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Cheese foam cap (thick cream cap floating on top!)
          if (sim.hasCheeseFoam && sim.cheeseFoamAlpha > 0.02) {
            ctx.save();
            ctx.globalAlpha = sim.cheeseFoamAlpha * (1 - mixT * 0.25);
            ctx.fillStyle = '#fff9ee';
            ctx.beginPath();
            const nWaves = 32;
            for (let i = 0; i < nWaves; i++) {
              const x = -CUP_TOP_HW - 8 + ((CUP_TOP_HW * 2 + 16) * i) / (nWaves - 1);
              const y = liquidTopY + sim.waveY[i];
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            for (let i = nWaves - 1; i >= 0; i--) {
              const x = -CUP_TOP_HW - 8 + ((CUP_TOP_HW * 2 + 16) * i) / (nWaves - 1);
              const drip = Math.sin(i * 0.9) * 4 + 22;
              const y = liquidTopY + sim.waveY[i] + drip;
              ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          ctx.restore();
        }

        // LAYER 3: Brown sugar tiger stripes along inner cup walls
        if (sim.hasBrownSugarStripes) {
          ctx.save();
          const stripeAlpha = 0.72 * (1 - mixT * 0.62);
          ctx.strokeStyle = `rgba(68, 26, 8, ${stripeAlpha})`;
          ctx.lineCap = 'round';
          const stripePaths = [
            [-64, -20, -56, 36, -50, 95, -45, 130],
            [-36, 12, -31, 58, -38, 98, -28, 132],
            [18, 26, 22, 68, 14, 102, 20, 132],
            [56, -12, 48, 42, 44, 90, 40, 128],
            [-10, 44, -6, 88, -12, 124, -4, 136],
          ];
          for (let i = 0; i < stripePaths.length; i++) {
            const [x0, y0, x1, y1, x2, y2, x3, y3] = stripePaths[i];
            ctx.lineWidth = (i % 2 === 0 ? 7 : 5) + mixT * 5;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.bezierCurveTo(x1, y1, x2, y2, x3, y3);
            ctx.stroke();
          }
          ctx.restore();
        }

        // LAYER 4: Pearls, Popping Boba, Lychee Jelly, Ice Cubes
        const cos = Math.cos(-sim.cupAngle);
        const sin = Math.sin(-sim.cupAngle);
        for (const item of sim.bodies) {
          const b = item.body;
          const meta = item.meta;

          let lx: number;
          let ly: number;
          if (meta.sucked) {
            const p = meta.suckProgress ?? 0;
            lx = 0;
            ly = (CUP_BOT_Y - 12) * (1 - p) + (CUP_TOP_Y - 70) * p;
          } else {
            const dx = b.position.x - sim.cupX;
            const dy = b.position.y - sim.cupY;
            lx = dx * cos - dy * sin;
            ly = dx * sin + dy * cos;
          }

          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(b.angle - sim.cupAngle + meta.rotationOffset);

          if (meta.kind === 'pearl') {
            const r = meta.radius;
            ctx.fillStyle = '#2b170e';
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fill();

            // Warm chewy caramel rim
            const pGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 1, 0, 0, r);
            pGrad.addColorStop(0, '#5a3626');
            pGrad.addColorStop(0.65, '#331c12');
            pGrad.addColorStop(1, '#1d0f09');
            ctx.fillStyle = pGrad;
            ctx.beginPath();
            ctx.arc(0, 0, r - 0.6, 0, Math.PI * 2);
            ctx.fill();

            // Glossy highlight
            ctx.fillStyle = 'rgba(255, 250, 243, 0.55)';
            ctx.beginPath();
            ctx.arc(-r * 0.34, -r * 0.34, r * 0.24, 0, Math.PI * 2);
            ctx.fill();
          } else if (meta.kind === 'boba') {
            const r = meta.radius;
            ctx.fillStyle = 'rgba(235, 52, 85, 0.85)';
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(156, 20, 48, 0.65)';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
            ctx.beginPath();
            ctx.arc(-r * 0.34, -r * 0.34, r * 0.26, 0, Math.PI * 2);
            ctx.fill();
          } else if (meta.kind === 'jelly') {
            const s = 15;
            ctx.fillStyle = 'rgba(255, 250, 240, 0.78)';
            ctx.strokeStyle = 'rgba(218, 202, 182, 0.8)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.roundRect(-s / 2, -s / 2, s, s, 4);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
            ctx.fillRect(-s / 2 + 2.5, -s / 2 + 2.5, 5, 2.5);
          } else if (meta.kind === 'ice') {
            const s = 26;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(-s / 2, -s / 2, s, s - 2, 5);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-s / 2 + 4, -s / 2 + 4);
            ctx.lineTo(-s / 2 + 12, -s / 2 + 4);
            ctx.restore();
            continue;
          }

          ctx.restore();
        }

        // LAYER 5: Liquid Surface meniscus & Shake Foam Band
        if (sim.liquidFill > 0.005) {
          ctx.save();
          ctx.beginPath();
          for (let i = 0; i < 32; i++) {
            const x = -CUP_TOP_HW + ((CUP_TOP_HW * 2) * i) / 31;
            const y = liquidTopY + sim.waveY[i];
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = 'rgba(255, 250, 243, 0.55)';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();
        }

        // Tiny foam bubbles band formed underneath seal during Shake
        if (sim.sealed && mixT > 0.12 && sim.foamBubbles.length > 0 && sim.liquidFill > 0.1) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, mixT * 1.1);
          const bandY = Math.min(liquidTopY + 2, CUP_TOP_Y + 12);
          ctx.fillStyle = 'rgba(255, 250, 243, 0.55)';
          ctx.fillRect(-CUP_TOP_HW, bandY - 5, CUP_TOP_HW * 2, 10);
          for (const fb of sim.foamBubbles) {
            ctx.fillStyle = `rgba(255, 250, 243, ${fb.alpha})`;
            ctx.beginPath();
            ctx.arc(fb.x, bandY + fb.yOffset - 4, fb.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Submerged Straw (drawn clipped inside cup, shifted + tinted through liquid!)
        if (sim.strawPlunged) {
          const strawW = 14;
          // Above liquid portion
          ctx.save();
          ctx.fillStyle = '#ff6f91';
          ctx.strokeStyle = '#2a1a12';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.rect(-strawW / 2, CUP_TOP_Y - 2, strawW, Math.max(0, liquidTopY - (CUP_TOP_Y - 2)));
          ctx.fill();
          ctx.stroke();
          ctx.restore();

          // Submerged portion (refracted +3px right & tinted with drink!)
          if (sim.liquidFill > 0.02) {
            ctx.save();
            buildLiquidClip();
            ctx.clip();
            const refractedX = 3;
            ctx.fillStyle = lerpColor('#ff6f91', flavour.mixedColor, 0.42);
            ctx.strokeStyle = 'rgba(42, 26, 18, 0.58)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(refractedX - strawW / 2, liquidTopY - 2);
            ctx.lineTo(refractedX + strawW / 2, liquidTopY - 2);
            ctx.lineTo(refractedX + strawW / 2, sim.strawY - 8);
            ctx.lineTo(refractedX - strawW / 2, sim.strawY);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }

        // Close cup interior clip
        ctx.restore();

        // LAYER 6: Front glass highlights, ridges, rim & reflections
        // Two thin ridges near base
        ctx.save();
        ctx.strokeStyle = 'rgba(42, 26, 18, 0.16)';
        ctx.lineWidth = 1.4;
        for (const offset of [16, 24]) {
          const ry = CUP_BOT_Y - offset;
          const rhw = cupHalfWidthAt(ry);
          ctx.beginPath();
          ctx.moveTo(-rhw + 2, ry);
          ctx.quadraticCurveTo(0, ry + 5, rhw - 2, ry);
          ctx.stroke();
        }

        // Vertical glass highlight streaks
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-CUP_TOP_HW + 14, CUP_TOP_Y + 18);
        ctx.lineTo(-CUP_BOT_HW + 11, CUP_BOT_Y - 20);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(CUP_TOP_HW - 12, CUP_TOP_Y + 24);
        ctx.lineTo(CUP_BOT_HW - 10, CUP_BOT_Y - 24);
        ctx.stroke();

        // Crisp cup silhouette
        traceCupPath();
        ctx.strokeStyle = 'rgba(42, 26, 18, 0.34)';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Thin rolled plastic rim at top
        ctx.fillStyle = '#fffaf3';
        ctx.strokeStyle = 'rgba(42, 26, 18, 0.38)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-CUP_TOP_HW - 5, CUP_TOP_Y - 5, (CUP_TOP_HW + 5) * 2, 10, 5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // PLASTIC SEAL FILM (Step 4 & Step 5 & denting/tearing in Step 6)
        if (sim.sealed) {
          ctx.save();
          const dent = sim.sealDimple * 26;
          if (!sim.sealPopped) {
            // Intact film (domed slightly up, or dented deep down when straw pushes!)
            ctx.beginPath();
            ctx.moveTo(-CUP_TOP_HW - 3, CUP_TOP_Y - 3);
            if (dent > 0.5) {
              ctx.bezierCurveTo(
                -26,
                CUP_TOP_Y - 3,
                -18,
                CUP_TOP_Y - 3 + dent,
                0,
                CUP_TOP_Y - 3 + dent
              );
              ctx.bezierCurveTo(
                18,
                CUP_TOP_Y - 3 + dent,
                26,
                CUP_TOP_Y - 3,
                CUP_TOP_HW + 3,
                CUP_TOP_Y - 3
              );
            } else {
              ctx.quadraticCurveTo(0, CUP_TOP_Y - 12, CUP_TOP_HW + 3, CUP_TOP_Y - 3);
            }
            ctx.lineTo(CUP_TOP_HW + 3, CUP_TOP_Y + 3);
            ctx.lineTo(-CUP_TOP_HW - 3, CUP_TOP_Y + 3);
            ctx.closePath();

            ctx.fillStyle = 'rgba(255, 250, 243, 0.88)';
            ctx.fill();
            ctx.strokeStyle = '#ff6f91';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Tiny pink pearl pattern & Pop & Pearl print bending with dent
            const bendY = CUP_TOP_Y - 5 + dent * 0.7;
            ctx.fillStyle = '#ff6f91';
            for (const px of [-56, -34, 34, 56]) {
              ctx.beginPath();
              ctx.arc(px, bendY + (Math.abs(px) < 40 ? dent * 0.25 : 0), 2.3, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#2a1a12';
            ctx.font = 'italic 11px "Instrument Serif", Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('Pop & Pearl', 0, bendY + 3);
          } else {
            // TORN FILM: 6 curled plastic flaps around the straw!
            const flapPositions = [-34, -20, -10, 10, 20, 34];
            ctx.fillStyle = 'rgba(255, 250, 243, 0.9)';
            ctx.strokeStyle = '#ff6f91';
            ctx.lineWidth = 1.5;
            for (let i = 0; i < flapPositions.length; i++) {
              const fx = flapPositions[i];
              const dir = fx < 0 ? -1 : 1;
              ctx.beginPath();
              ctx.moveTo(fx, CUP_TOP_Y - 2);
              ctx.quadraticCurveTo(fx + dir * 7, CUP_TOP_Y - 14, fx + dir * 13, CUP_TOP_Y - 9);
              ctx.lineTo(fx + dir * 6, CUP_TOP_Y + 1);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            }
            // Rim edge film
            ctx.strokeStyle = '#ff6f91';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-CUP_TOP_HW - 3, CUP_TOP_Y - 2);
            ctx.lineTo(-14, CUP_TOP_Y - 2);
            ctx.moveTo(14, CUP_TOP_Y - 2);
            ctx.lineTo(CUP_TOP_HW + 3, CUP_TOP_Y - 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        // STRAW ABOVE CUP (Hovering in Step 6, or protruding top after POP)
        if (sim.strawHovering && !sim.strawPlunged) {
          const tipY = CUP_TOP_Y - 24 + sim.strawPush * 26;
          ctx.save();
          ctx.fillStyle = '#ff6f91';
          ctx.strokeStyle = '#2a1a12';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-7, tipY - 82);
          ctx.lineTo(7, tipY - 82);
          ctx.lineTo(7, tipY - 10);
          ctx.lineTo(-7, tipY); // Angled sharp bevel tip!
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#ffb3c6';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-2.5, tipY - 76);
          ctx.lineTo(-2.5, tipY - 8);
          ctx.stroke();
          ctx.restore();
        } else if (sim.strawPlunged) {
          // Protruding top of straw above the torn seal
          ctx.save();
          ctx.fillStyle = '#ff6f91';
          ctx.strokeStyle = '#2a1a12';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.rect(-7, CUP_TOP_Y - 74, 14, 72);
          ctx.fill();
          ctx.stroke();
          ctx.ellipse(0, CUP_TOP_Y - 74, 7, 2.5, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#ff94ae';
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#ffb3c6';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-2.5, CUP_TOP_Y - 68);
          ctx.lineTo(-2.5, CUP_TOP_Y - 6);
          ctx.stroke();
          ctx.restore();
        }

        // POURING STREAM (Tea or Milk pouring into cup!)
        if (sim.pouringStream) {
          ctx.save();
          const s = sim.pouringStream;
          const streamColor = s.type === 'tea' ? flavour.teaColor : '#fffdf8';
          const targetY = Math.min(CUP_BOT_Y - 10, liquidTopY + 8);
          ctx.strokeStyle = streamColor;
          ctx.lineCap = 'round';
          ctx.lineWidth = s.type === 'tea' ? 11 : 10;
          ctx.beginPath();
          const steps = 16;
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const sy = CUP_TOP_Y - 78 + (targetY - (CUP_TOP_Y - 78)) * t;
            const sx = Math.sin(t * 7 + s.wobblePhase) * (3.5 * t) + (1 - t) * -14;
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          }
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255,255,255,0.4)';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.restore();
        }

        // Droplets jumping out on POP
        for (const d of sim.droplets) {
          ctx.save();
          ctx.globalAlpha = d.alpha;
          ctx.fillStyle = d.color;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.restore(); // exit cup-local transform

        // Unused step guard
        void curStep;
        ctx.restore();
      };

      const loop = (now: number) => {
        const dt = now - lastTime;
        lastTime = now;
        updatePhysicsAndSim(dt);
        drawScene();
        rafId = requestAnimationFrame(loop);
      };

      rafId = requestAnimationFrame(loop);

      return () => {
        cancelAnimationFrame(rafId);
        if (simRef.current.engine) {
          Matter.Engine.clear(simRef.current.engine);
        }
      };
    }, []);

    // Pointer interaction on cup canvas (Step 3->4 drag cup to sealer, Step 4->5 Shake, Step 6->Sip)
    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const sim = simRef.current;
      const curStep = propsRef.current.step;

      // Step 4 (index 3): Allow dragging cup to sealing machine on the right!
      // Step 5 (index 4): Shake cup!
      if (curStep === 3 || curStep === 4) {
        e.currentTarget.setPointerCapture(e.pointerId);
        sim.draggingCup = true;
        sim.dragStartPointerX = e.clientX;
        sim.dragStartPointerY = e.clientY;
        sim.dragTargetX = BASE_CX;
        sim.dragTargetY = BASE_CY;
        return;
      }

      // Step 6 finished (index 6): Hold to sip!
      if (curStep === 6 && !propsRef.current.isCupEmpty) {
        e.currentTarget.setPointerCapture(e.pointerId);
        sim.sipping = true;
        setIsSipping(true);
      }
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const sim = simRef.current;
      if (!sim.draggingCup) return;
      const curStep = propsRef.current.step;

      const rect = e.currentTarget.getBoundingClientRect();
      const scale = rect.width > 0 ? CANVAS_W / rect.width : 1;
      const dx = (e.clientX - sim.dragStartPointerX) * scale;
      const dy = (e.clientY - sim.dragStartPointerY) * scale;

      if (curStep === 3) {
        // Dragging toward sealing machine on right
        sim.dragTargetX = Math.max(BASE_CX - 30, Math.min(BASE_CX + 125, BASE_CX + dx));
        sim.dragTargetY = Math.max(BASE_CY - 30, Math.min(BASE_CY + 30, BASE_CY + dy));
        propsRef.current.onDragCupNearSealer?.(dx > 65);
      } else if (curStep === 4) {
        // Free shaking inside stage bounds
        sim.dragTargetX = Math.max(75, Math.min(CANVAS_W - 75, BASE_CX + dx));
        sim.dragTargetY = Math.max(150, Math.min(CANVAS_H - 130, BASE_CY + dy));
      }
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const sim = simRef.current;
      const curStep = propsRef.current.step;
      if (sim.draggingCup) {
        if (curStep === 3 && sim.dragTargetX - BASE_CX > 65) {
          propsRef.current.onDropCupIntoSealer?.();
        }
        propsRef.current.onDragCupNearSealer?.(false);
        sim.draggingCup = false;
        sim.dragTargetX = BASE_CX;
        sim.dragTargetY = BASE_CY;
      }
      if (sim.sipping) {
        sim.sipping = false;
        setIsSipping(false);
      }
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    const flavour = getFlavourById(drink.flavourId);
    const showSticker = step === 6;

    return (
      <div className="relative flex items-center justify-center select-none">
        {/* Soft white glow behind the central cup */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background:
              'radial-gradient(circle at 50% 52%, rgba(255, 250, 243, 0.94) 0%, rgba(255, 250, 243, 0.45) 45%, rgba(255, 250, 243, 0) 72%)',
            transform: 'scale(1.12)',
          }}
        />

        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label={
            step === 4
              ? 'Draggable bubble tea cup. Drag back and forth to shake and mix your drink.'
              : step === 6
              ? 'Finished bubble tea cup. Press and hold to sip.'
              : 'Interactive bubble tea cup.'
          }
          style={{
            touchAction: 'none',
            cursor:
              step === 4 || step === 3
                ? 'grab'
                : step === 6 && !isCupEmpty
                ? isSipping
                  ? 'grabbing'
                  : 'pointer'
                : 'default',
          }}
          className="relative z-10 w-[268px] sm:w-[340px] h-auto aspect-[340/440] max-w-full"
        />

        {/* Printed Cup Sticker that slaps onto the front of the cup after POP */}
        {showSticker && (
          <div
            className="pointer-events-none absolute z-20 animate-sticker-slap"
            style={{
              top: '56%',
              left: '50%',
              marginLeft: '-54px',
              width: '108px',
            }}
          >
            <div className="rounded-md border border-[#2a1a12]/35 bg-[#fffaf3]/95 px-2.5 py-2 shadow-sm text-left">
              <div className="flex items-center justify-between border-b border-dashed border-[#2a1a12]/25 pb-1">
                <span className="font-serif-display text-[11px] leading-none text-[#2a1a12]">
                  Pop <span className="italic text-[#ff6f91]">&amp;</span> Pearl
                </span>
                <span className="text-[9px] font-medium tabular-nums text-[#7a6455]">
                  #{String(drink.orderNumber).padStart(3, '0')}
                </span>
              </div>
              <div className="mt-1 font-serif-display text-[13px] leading-tight text-[#2a1a12] truncate">
                {flavour.name}
              </div>
              <div className="text-[9.5px] leading-tight text-[#7a6455] mt-0.5">
                Sugar {drink.sugar} · {drink.ice} ice
              </div>
              {/* Small CSS-generated barcode */}
              <div
                aria-hidden="true"
                className="mt-1.5 h-3 w-full opacity-80"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, #2a1a12 0 1.5px, transparent 1.5px 3.2px, #2a1a12 3.2px 4px, transparent 4px 6px, #2a1a12 6px 8.5px, transparent 8.5px 10.5px)',
                }}
              />
            </div>
          </div>
        )}
      </div>
    );
  }
);
CupCanvas.displayName = 'CupCanvas';
