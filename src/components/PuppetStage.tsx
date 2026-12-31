import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import {
  Application,
  Container,
  Graphics,
  Rectangle,
  Sprite,
  Text,
  TextStyle,
  Texture,
} from 'pixi.js';
import { BACKGROUND_MAP, BACKGROUNDS } from '../engine/catalog';
import type {
  ActionId,
  AspectRatio,
  BackgroundId,
  ExpressionId,
  InfoCardState,
  JointPose,
  PuppetCharacter,
  ShotId,
} from '../types';

export interface PuppetStageHandle {
  getCanvas: () => HTMLCanvasElement | null;
}

export interface PuppetStageProps {
  aspectRatio: AspectRatio;
  backgroundId: BackgroundId;
  shot: ShotId;
  characters: PuppetCharacter[];
  selectedCharId: string | null;
  activeSpeakerName: string | null;
  isSpeaking: boolean;
  subtitleText: string | null;
  showSubtitles: boolean;
  showJoints: boolean;
  isRecording: boolean;
  infoCard: InfoCardState | null;
  onSelectChar: (id: string) => void;
  onMoveChar: (id: string, x: number, y: number) => void;
  onUpdatePose: (id: string, patch: Partial<JointPose>) => void;
}

type DragTarget =
  | { kind: 'body'; charId: string; offsetX: number; offsetY: number }
  | {
      kind: 'joint';
      charId: string;
      joint: keyof JointPose;
      pivotX: number;
      pivotY: number;
      baseAngle: number;
      startAngle: number;
    };

function hexToNum(hex: string, fallback = 0xffffff): number {
  const clean = hex.replace('#', '').trim();
  const parsed = Number.parseInt(clean, 16);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function drawBackgroundScene(
  g: Graphics,
  width: number,
  height: number,
  bgId: BackgroundId,
  elapsed: number,
): void {
  const meta = BACKGROUND_MAP.get(bgId) ?? BACKGROUNDS[0];
  const skyTop = hexToNum(meta.skyTop);
  const skyBottom = hexToNum(meta.skyBottom);
  const horizon = hexToNum(meta.horizon);
  const ground = hexToNum(meta.ground);
  const accent = hexToNum(meta.accent);
  const horizonY = height * 0.64;

  g.clear();

  // Layered sky gradient bands
  const bands = 8;
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    const r = Math.round(((skyTop >> 16) & 255) * (1 - t) + ((skyBottom >> 16) & 255) * t);
    const gr = Math.round(((skyTop >> 8) & 255) * (1 - t) + ((skyBottom >> 8) & 255) * t);
    const b = Math.round((skyTop & 255) * (1 - t) + (skyBottom & 255) * t);
    const color = (r << 16) | (gr << 8) | b;
    const bandH = horizonY / bands + 2;
    g.rect(0, (i * horizonY) / bands, width, bandH).fill(color);
  }

  // Sun / Moon & clouds / stars
  if (meta.isNight) {
    g.circle(width * 0.82, height * 0.17, Math.min(width, height) * 0.055).fill(0xfef3c7);
    g.circle(width * 0.84, height * 0.155, Math.min(width, height) * 0.05).fill(skyTop);
    for (let i = 0; i < 18; i++) {
      const sx = ((i * 197.3) % 100) / 100 * width;
      const sy = ((i * 83.7) % 45) / 100 * height;
      const twinkle = 0.45 + 0.55 * Math.sin(elapsed * 2 + i * 1.9);
      g.circle(sx, sy, i % 3 === 0 ? 2.5 : 1.5).fill({ color: 0xfff8dc, alpha: twinkle });
    }
  } else if (meta.propType !== 'house' && meta.propType !== 'office' && meta.propType !== 'clinic') {
    g.circle(width * 0.16, height * 0.16, Math.min(width, height) * 0.06).fill({ color: 0xffe27a, alpha: 0.92 });
    const cloudOffset = Math.sin(elapsed * 0.18) * 18;
    const drawCloud = (cx: number, cy: number, s: number) => {
      g.circle(cx, cy, 22 * s).fill({ color: 0xffffff, alpha: 0.78 });
      g.circle(cx + 22 * s, cy - 8 * s, 26 * s).fill({ color: 0xffffff, alpha: 0.78 });
      g.circle(cx + 46 * s, cy, 20 * s).fill({ color: 0xffffff, alpha: 0.78 });
    };
    drawCloud(width * 0.32 + cloudOffset, height * 0.14, 1);
    drawCloud(width * 0.72 - cloudOffset * 0.7, height * 0.19, 0.85);
  }

  // Horizon backdrop silhouettes
  g.rect(0, horizonY - height * 0.06, width, height * 0.08).fill({ color: horizon, alpha: 0.42 });

  // Ground plane
  g.rect(0, horizonY, width, height - horizonY).fill(ground);
  g.rect(0, horizonY, width, 6).fill({ color: 0x000000, alpha: 0.14 });

  // Scene-specific props
  if (meta.propType === 'market') {
    const stallW = Math.min(width * 0.42, 360);
    const stallX = width * 0.06;
    const stallY = horizonY - height * 0.28;
    g.rect(stallX, stallY + 28, stallW, height * 0.28 - 28).fill(0xf3ead8);
    g.rect(stallX, stallY + 28, stallW, height * 0.28 - 28).stroke({ color: 0x3b3026, width: 3 });
    // Striped awning
    const stripes = 6;
    for (let i = 0; i < stripes; i++) {
      g.rect(stallX - 12 + (i * (stallW + 24)) / stripes, stallY, (stallW + 24) / stripes, 36).fill(
        i % 2 === 0 ? accent : 0xffffff,
      );
    }
    g.rect(stallX + 26, stallY + 62, stallW - 52, height * 0.12).fill(0x5b6c7a);
  } else if (meta.propType === 'night') {
    // Cozy warung / pos ronda silhouette with warm string bulbs
    const wx = width * 0.1;
    const ww = width * 0.8;
    const roofY = horizonY - height * 0.34;
    g.rect(wx + 24, roofY, 14, height * 0.34).fill(0x4b3526);
    g.rect(wx + ww - 38, roofY, 14, height * 0.34).fill(0x4b3526);
    g.roundRect(wx - 10, roofY - 18, ww + 20, 26, 8).fill(0x3a2a1e);
    const bulbs = 7;
    for (let i = 0; i < bulbs; i++) {
      const bx = wx + 36 + (i * (ww - 72)) / (bulbs - 1);
      const by = roofY + 18 + Math.sin((i / (bulbs - 1)) * Math.PI) * 16;
      const glow = 0.35 + 0.1 * Math.sin(elapsed * 3 + i);
      g.circle(bx, by, 18).fill({ color: accent, alpha: glow });
      g.circle(bx, by, 6).fill(0xfff5c0);
    }
  } else if (meta.propType === 'school') {
    const bw = Math.min(width * 0.56, 480);
    const bx = (width - bw) / 2;
    const by = horizonY - height * 0.38;
    g.roundRect(bx, by, bw, height * 0.25, 10).fill(0x285943);
    g.roundRect(bx, by, bw, height * 0.25, 10).stroke({ color: 0x8b5a2b, width: 8 });
  } else if (meta.propType === 'stage') {
    const glowX = width * 0.5 + Math.sin(elapsed * 1.4) * (width * 0.18);
    g.circle(glowX, height * 0.28, Math.min(width, height) * 0.22).fill({ color: accent, alpha: 0.22 });
    g.rect(0, horizonY - 10, width, 18).fill(accent);
  } else if (meta.propType === 'clinic') {
    const cx = width * 0.78;
    const cy = height * 0.22;
    g.roundRect(cx - 32, cy - 32, 64, 64, 12).fill(0xffffff);
    g.rect(cx - 8, cy - 22, 16, 44).fill(accent);
    g.rect(cx - 22, cy - 8, 44, 16).fill(accent);
  } else if (meta.propType === 'river') {
    for (let i = 0; i < 6; i++) {
      const wy = horizonY + 18 + i * 26;
      const wx = ((elapsed * 22 + i * 110) % (width + 120)) - 60;
      g.roundRect(wx, wy, 90, 6, 3).fill({ color: 0xffffff, alpha: 0.32 });
    }
  } else if (meta.propType === 'field') {
    for (let i = 0; i < 5; i++) {
      const x = i * (width / 4) - 40;
      g.ellipse(x + 60, horizonY, 160, 48).fill({ color: horizon, alpha: 0.65 });
    }
  } else {
    // Cozy room / house wall trim + framed window
    g.rect(0, horizonY - 14, width, 14).fill({ color: horizon, alpha: 0.85 });
    const winW = Math.min(width * 0.22, 190);
    const winH = height * 0.22;
    const winX = width * 0.12;
    const winY = height * 0.16;
    g.roundRect(winX, winY, winW, winH, 8).fill(0x9bd6fa);
    g.roundRect(winX, winY, winW, winH, 8).stroke({ color: 0x6f553b, width: 6 });
    g.moveTo(winX + winW / 2, winY).lineTo(winX + winW / 2, winY + winH).stroke({ color: 0x6f553b, width: 4 });
    g.moveTo(winX, winY + winH / 2).lineTo(winX + winW, winY + winH / 2).stroke({ color: 0x6f553b, width: 4 });
  }
}

function getActionOffsets(action: ActionId, elapsed: number) {
  let bobY = Math.sin(elapsed * 2.2) * 3;
  let torsoAnim = 0;
  let headAnim = Math.sin(elapsed * 1.6) * 0.03;
  let leftArmAnim = 0;
  let rightArmAnim = 0;
  let leftLegAnim = 0;
  let rightLegAnim = 0;

  switch (action) {
    case 'melambai':
      rightArmAnim = -2.2 + Math.sin(elapsed * 9) * 0.35;
      break;
    case 'berjalan':
      bobY = Math.abs(Math.sin(elapsed * 7)) * -8;
      leftLegAnim = Math.sin(elapsed * 7) * 0.45;
      rightLegAnim = -Math.sin(elapsed * 7) * 0.45;
      leftArmAnim = -Math.sin(elapsed * 7) * 0.35;
      rightArmAnim = Math.sin(elapsed * 7) * 0.35;
      break;
    case 'menunjuk':
      rightArmAnim = -1.45;
      torsoAnim = 0.05;
      break;
    case 'tepuk_tangan':
      leftArmAnim = -1.1 + Math.sin(elapsed * 14) * 0.25;
      rightArmAnim = 1.1 - Math.sin(elapsed * 14) * 0.25;
      break;
    case 'melompat':
      bobY = -Math.abs(Math.sin(elapsed * 5.2)) * 34;
      leftArmAnim = -2.1;
      rightArmAnim = 2.1;
      break;
    case 'duduk':
      bobY = 26;
      leftLegAnim = -0.9;
      rightLegAnim = 0.9;
      break;
    case 'mengangguk':
      headAnim = Math.sin(elapsed * 6.5) * 0.14;
      break;
    case 'menggeleng':
      torsoAnim = Math.sin(elapsed * 7) * 0.06;
      headAnim = Math.sin(elapsed * 11) * 0.18;
      break;
    case 'gemetar':
      torsoAnim = Math.sin(elapsed * 32) * 0.05;
      headAnim = Math.sin(elapsed * 36) * 0.06;
      leftArmAnim = Math.sin(elapsed * 28) * 0.12;
      rightArmAnim = -Math.sin(elapsed * 28) * 0.12;
      break;
    case 'bersorak':
      bobY = -Math.abs(Math.sin(elapsed * 6)) * 16;
      leftArmAnim = -2.4 + Math.sin(elapsed * 10) * 0.18;
      rightArmAnim = 2.4 - Math.sin(elapsed * 10) * 0.18;
      break;
    default:
      break;
  }

  return { bobY, torsoAnim, headAnim, leftArmAnim, rightArmAnim, leftLegAnim, rightLegAnim };
}

function drawFace(
  g: Graphics,
  expression: ExpressionId,
  speaking: boolean,
  elapsed: number,
  isGhost: boolean,
): void {
  const eyeColor = 0x1a1d24;
  const mouthColor = isGhost ? 0x263238 : 0x5c1d1d;
  const blink = Math.sin(elapsed * 0.9) > 0.96;

  // Eyes
  const eyeY = -6;
  if (blink || expression === 'tertawa') {
    g.moveTo(-19, eyeY).quadraticCurveTo(-12, eyeY - (expression === 'tertawa' ? 7 : 0), -5, eyeY).stroke({ color: eyeColor, width: 3.5, cap: 'round' });
    g.moveTo(5, eyeY).quadraticCurveTo(12, eyeY - (expression === 'tertawa' ? 7 : 0), 19, eyeY).stroke({ color: eyeColor, width: 3.5, cap: 'round' });
  } else {
    const r = expression === 'terkejut' || expression === 'takut' ? 7 : 5.2;
    g.circle(-12, eyeY, r).fill(0xffffff).stroke({ color: eyeColor, width: 2 });
    g.circle(12, eyeY, r).fill(0xffffff).stroke({ color: eyeColor, width: 2 });
    const pupilR = expression === 'terkejut' ? 2.4 : 3.2;
    g.circle(-12, eyeY, pupilR).fill(eyeColor);
    g.circle(12, eyeY, pupilR).fill(eyeColor);
  }

  // Eyebrows
  let browTilt = 0;
  let browRaise = 0;
  if (expression === 'marah') browTilt = 5;
  else if (expression === 'sedih' || expression === 'takut') browTilt = -5;
  else if (expression === 'terkejut') browRaise = -5;
  else if (expression === 'bingung' || expression === 'berpikir') browRaise = -3;

  g.moveTo(-20, -19 + browRaise - browTilt * 0.5)
    .lineTo(-6, -19 + browRaise + browTilt * 0.5)
    .stroke({ color: eyeColor, width: 3, cap: 'round' });
  g.moveTo(6, -19 + browRaise + (expression === 'bingung' ? -4 : browTilt * 0.5))
    .lineTo(20, -19 + browRaise - browTilt * 0.5)
    .stroke({ color: eyeColor, width: 3, cap: 'round' });

  // Blush
  if (expression === 'malu' || expression === 'senang' || expression === 'tertawa') {
    g.ellipse(-20, 6, 6, 3.5).fill({ color: 0xf472b6, alpha: 0.45 });
    g.ellipse(20, 6, 6, 3.5).fill({ color: 0xf472b6, alpha: 0.45 });
  }

  // Mouth with lip-sync when speaking
  const talkOpen = speaking ? 4 + Math.abs(Math.sin(elapsed * 18)) * 10 : 0;
  const my = 14;
  if (speaking && talkOpen > 2) {
    g.ellipse(0, my, 10, talkOpen * 0.65).fill(mouthColor).stroke({ color: eyeColor, width: 2 });
  } else if (expression === 'senang' || expression === 'bangga' || expression === 'malu') {
    g.moveTo(-10, my - 2).quadraticCurveTo(0, my + 10, 10, my - 2).stroke({ color: eyeColor, width: 3, cap: 'round' });
  } else if (expression === 'tertawa') {
    g.moveTo(-12, my - 4).lineTo(12, my - 4).quadraticCurveTo(0, my + 14, -12, my - 4).fill(mouthColor).stroke({ color: eyeColor, width: 2 });
  } else if (expression === 'marah' || expression === 'sedih') {
    g.moveTo(-10, my + 6).quadraticCurveTo(0, my - 6, 10, my + 6).stroke({ color: eyeColor, width: 3, cap: 'round' });
  } else if (expression === 'terkejut' || expression === 'takut') {
    g.ellipse(0, my + 1, 6, 8).fill(mouthColor).stroke({ color: eyeColor, width: 2 });
  } else {
    g.moveTo(-8, my).lineTo(8, my).stroke({ color: eyeColor, width: 3, cap: 'round' });
  }
}

function drawHeadAccessory(g: Graphics, char: PuppetCharacter): void {
  const hair = hexToNum(char.hairColor, 0x222222);
  const accent = hexToNum(char.accentColor, 0xf59e0b);
  const outfit = hexToNum(char.outfitColor, 0x3b82f6);

  if (char.styleTag === 'hijab') {
    g.ellipse(0, -10, 42, 40).fill(outfit).stroke({ color: 0x1a1d24, width: 2.5 });
    return;
  }
  if (char.styleTag === 'peci') {
    g.roundRect(-30, -48, 60, 22, 4).fill(0x18181b).stroke({ color: 0x09090b, width: 2 });
    return;
  }
  if (char.styleTag === 'police') {
    g.roundRect(-32, -48, 64, 18, 5).fill(0x451a03).stroke({ color: 0x1c1917, width: 2 });
    g.rect(-24, -32, 62, 7).fill(0x1c1917);
    g.circle(0, -39, 5).fill(0xfacc15);
    return;
  }
  if (char.styleTag === 'chef') {
    g.roundRect(-26, -42, 52, 16, 4).fill(0xffffff).stroke({ color: 0x1a1d24, width: 2 });
    g.circle(-14, -48, 14).fill(0xffffff);
    g.circle(0, -54, 17).fill(0xffffff);
    g.circle(14, -48, 14).fill(0xffffff);
    return;
  }
  if (char.styleTag === 'cap') {
    g.arc(0, -20, 34, Math.PI, 0).fill(outfit).stroke({ color: 0x1a1d24, width: 2 });
    g.roundRect(-6, -24, 48, 9, 4).fill(accent).stroke({ color: 0x1a1d24, width: 2 });
    return;
  }
  if (char.styleTag === 'ghost') {
    g.moveTo(0, -44).lineTo(-10, -58).lineTo(10, -58).closePath().fill(outfit).stroke({ color: 0x475569, width: 2 });
    g.rect(-10, -45, 20, 6).fill(0x94a3b8);
    return;
  }
  // Standard stylized hair cap
  g.arc(0, -14, 34, Math.PI, 0).fill(hair);
  g.roundRect(-34, -22, 14, 18, 5).fill(hair);
}

export const PuppetStage = forwardRef<PuppetStageHandle, PuppetStageProps>(function PuppetStage(
  {
    aspectRatio,
    backgroundId,
    shot,
    characters,
    selectedCharId,
    activeSpeakerName,
    isSpeaking,
    subtitleText,
    showSubtitles,
    showJoints,
    isRecording,
    infoCard,
    onSelectChar,
    onMoveChar,
    onUpdatePose,
  },
  ref,
) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const appRef = useRef<Application | null>(null);
  const dragRef = useRef<DragTarget | null>(null);
  const pngCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());

  const stateRef = useRef({
    aspectRatio,
    backgroundId,
    shot,
    characters,
    selectedCharId,
    activeSpeakerName,
    isSpeaking,
    subtitleText,
    showSubtitles,
    showJoints,
    isRecording,
    infoCard,
    onSelectChar,
    onMoveChar,
    onUpdatePose,
  });

  stateRef.current = {
    aspectRatio,
    backgroundId,
    shot,
    characters,
    selectedCharId,
    activeSpeakerName,
    isSpeaking,
    subtitleText,
    showSubtitles,
    showJoints,
    isRecording,
    infoCard,
    onSelectChar,
    onMoveChar,
    onUpdatePose,
  };

  useImperativeHandle(ref, () => ({
    getCanvas: () => appRef.current?.canvas ?? null,
  }));

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;

    const app = new Application();
    const width = aspectRatio === '9:16' ? 540 : 960;
    const height = aspectRatio === '9:16' ? 960 : 540;

    const setup = async () => {
      try {
        await app.init({
          width,
          height,
          background: 0x111318,
          antialias: true,
          preserveDrawingBuffer: true,
          resolution: 1,
        });
      } catch {
        // Fallback init without explicit options if WebGL context struggles
        await app.init({ width, height, background: 0x111318 });
      }
      if (disposed) {
        app.destroy(true);
        return;
      }
      appRef.current = app;
      host.innerHTML = '';
      app.canvas.style.width = '100%';
      app.canvas.style.height = '100%';
      app.canvas.style.objectFit = 'contain';
      app.canvas.style.touchAction = 'none';
      app.canvas.style.display = 'block';
      host.appendChild(app.canvas);

      const world = new Container();
      const bgGraphics = new Graphics();
      const puppetsLayer = new Container();
      const hudLayer = new Container();
      world.addChild(bgGraphics, puppetsLayer);
      app.stage.addChild(world, hudLayer);

      // Subtitle text overlay inside canvas (burned into exported video)
      const subBg = new Graphics();
      const subText = new Text({
        text: '',
        style: new TextStyle({
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontSize: aspectRatio === '9:16' ? 24 : 22,
          fontWeight: '700',
          fill: 0xffffff,
          align: 'center',
          wordWrap: true,
          wordWrapWidth: width - 90,
          stroke: { color: 0x111318, width: 4 },
        }),
      });
      subText.anchor.set(0.5, 0.5);
      hudLayer.addChild(subBg, subText);

      // Info card overlay (kartu hukum/obat/dalil/peringatan/tips)
      const cardBg = new Graphics();
      const cardCat = new Text({
        text: '',
        style: new TextStyle({
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: 13,
          fontWeight: '700',
          fill: 0xfff3c4,
          letterSpacing: 1.5,
        }),
      });
      const cardTitle = new Text({
        text: '',
        style: new TextStyle({
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontSize: 20,
          fontWeight: '700',
          fill: 0xffffff,
          wordWrap: true,
          wordWrapWidth: Math.min(width - 96, 460),
        }),
      });
      const cardBody = new Text({
        text: '',
        style: new TextStyle({
          fontFamily: 'Plus Jakarta Sans, sans-serif',
          fontSize: 15,
          fill: 0xe6eaf2,
          wordWrap: true,
          wordWrapWidth: Math.min(width - 96, 460),
        }),
      });
      hudLayer.addChild(cardBg, cardCat, cardTitle, cardBody);

      // Pointer drag handlers for direct puppet & joint manipulation
      const toStagePoint = (e: PointerEvent) => {
        const rect = app.canvas.getBoundingClientRect();
        const sx = ((e.clientX - rect.left) / rect.width) * width;
        const sy = ((e.clientY - rect.top) / rect.height) * height;
        // Invert camera transform
        const invX = (sx - world.position.x) / world.scale.x;
        const invY = (sy - world.position.y) / world.scale.y;
        return { x: invX, y: invY };
      };

      const jointHits: Array<{
        charId: string;
        joint: keyof JointPose;
        x: number;
        y: number;
        pivotX: number;
        pivotY: number;
        radius: number;
      }> = [];

      const onPointerDown = (e: PointerEvent) => {
        const st = stateRef.current;
        if (st.isRecording) return;
        const pt = toStagePoint(e);

        // First test joint handles for selected character
        if (st.showJoints) {
          for (let i = jointHits.length - 1; i >= 0; i--) {
            const h = jointHits[i];
            if (Math.hypot(pt.x - h.x, pt.y - h.y) <= h.radius + 8) {
              const c = st.characters.find((item) => item.id === h.charId);
              if (!c) continue;
              dragRef.current = {
                kind: 'joint',
                charId: h.charId,
                joint: h.joint,
                pivotX: h.pivotX,
                pivotY: h.pivotY,
                baseAngle: c.pose[h.joint],
                startAngle: Math.atan2(pt.y - h.pivotY, pt.x - h.pivotX),
              };
              st.onSelectChar(h.charId);
              app.canvas.setPointerCapture(e.pointerId);
              return;
            }
          }
        }

        // Next test puppet bodies (front-most first)
        for (let i = st.characters.length - 1; i >= 0; i--) {
          const c = st.characters[i];
          if (!c.visible) continue;
          const cx = c.x * width;
          const cy = c.y * height;
          if (Math.abs(pt.x - cx) <= 68 * c.scale && pt.y >= cy - 170 * c.scale && pt.y <= cy + 120 * c.scale) {
            st.onSelectChar(c.id);
            dragRef.current = {
              kind: 'body',
              charId: c.id,
              offsetX: pt.x - cx,
              offsetY: pt.y - cy,
            };
            app.canvas.setPointerCapture(e.pointerId);
            return;
          }
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        const drag = dragRef.current;
        if (!drag) return;
        const pt = toStagePoint(e);
        if (drag.kind === 'body') {
          const nx = Math.max(0.08, Math.min(0.92, (pt.x - drag.offsetX) / width));
          const ny = Math.max(0.32, Math.min(0.88, (pt.y - drag.offsetY) / height));
          stateRef.current.onMoveChar(drag.charId, Number(nx.toFixed(3)), Number(ny.toFixed(3)));
        } else {
          const angle = Math.atan2(pt.y - drag.pivotY, pt.x - drag.pivotX);
          const delta = angle - drag.startAngle;
          const nextRot = Math.max(-2.6, Math.min(2.6, drag.baseAngle + delta));
          stateRef.current.onUpdatePose(drag.charId, { [drag.joint]: Number(nextRot.toFixed(2)) });
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        if (dragRef.current) {
          dragRef.current = null;
          if (app.canvas.hasPointerCapture(e.pointerId)) {
            app.canvas.releasePointerCapture(e.pointerId);
          }
        }
      };

      app.canvas.addEventListener('pointerdown', onPointerDown);
      app.canvas.addEventListener('pointermove', onPointerMove);
      app.canvas.addEventListener('pointerup', onPointerUp);
      app.canvas.addEventListener('pointercancel', onPointerUp);

      let elapsed = 0;
      const tickerFn = (ticker: { deltaMS: number }) => {
        elapsed += ticker.deltaMS / 1000;
        const st = stateRef.current;

        drawBackgroundScene(bgGraphics, width, height, st.backgroundId, elapsed);

        // Camera framing
        const activeSpeaker = st.activeSpeakerName
          ? st.characters.find((c) => c.visible && c.name.toLowerCase() === st.activeSpeakerName?.toLowerCase())
          : null;
        let targetScale = 1;
        let targetFocusX = width * 0.5;
        let targetFocusY = height * 0.5;

        if (st.shot === 'closeup' && activeSpeaker) {
          targetScale = 1.48;
          targetFocusX = activeSpeaker.x * width;
          targetFocusY = activeSpeaker.y * height - 68 * activeSpeaker.scale;
        } else if (st.shot === 'medium') {
          targetScale = 1.22;
          targetFocusX = activeSpeaker ? activeSpeaker.x * width : width * 0.5;
          targetFocusY = height * 0.54;
        } else if (st.shot === 'samping') {
          targetScale = 1.15;
          targetFocusX = width * 0.56;
          targetFocusY = height * 0.52;
        } else if (st.shot === 'atas') {
          targetScale = 0.94;
          targetFocusY = height * 0.48;
        }

        world.scale.set(
          world.scale.x + (targetScale - world.scale.x) * 0.14,
          world.scale.y + (targetScale - world.scale.y) * 0.14,
        );
        const desiredPosX = width * 0.5 - targetFocusX * world.scale.x;
        const desiredPosY = height * 0.5 - targetFocusY * world.scale.y;
        world.position.set(
          world.position.x + (desiredPosX - world.position.x) * 0.14,
          world.position.y + (desiredPosY - world.position.y) * 0.14,
        );

        // Rebuild puppet display objects each frame for crisp joint sync (small puppet count)
        const removed = puppetsLayer.removeChildren();
        for (const child of removed) child.destroy({ children: true });
        jointHits.length = 0;

        for (const char of st.characters) {
          if (!char.visible) continue;
          const px = char.x * width;
          const py = char.y * height;
          const speakingThis =
            st.isSpeaking &&
            st.activeSpeakerName !== null &&
            char.name.toLowerCase() === st.activeSpeakerName.toLowerCase();
          const anim = getActionOffsets(char.action, elapsed);
          const dir = char.flipX ? -1 : 1;
          const s = char.scale * (aspectRatio === '9:16' ? 0.92 : 1);

          // Ground shadow
          const shadow = new Graphics();
          shadow.ellipse(px, py + 114 * s, 44 * s, 10 * s).fill({ color: 0x000000, alpha: 0.24 });
          puppetsLayer.addChild(shadow);

          const root = new Container();
          root.position.set(px, py + anim.bobY * s);
          root.scale.set(dir * s, s);
          puppetsLayer.addChild(root);

          // Optional selection ring
          if (st.showJoints && !st.isRecording && char.id === st.selectedCharId) {
            const sel = new Graphics();
            sel.roundRect(-72, -162, 144, 282, 18).stroke({ color: 0xe86343, width: 2.5, alpha: 0.75 });
            root.addChild(sel);
          }

          const hasCustomPng = Boolean(char.customPngDataUrl);
          if (hasCustomPng && char.customPngDataUrl) {
            let img = pngCacheRef.current.get(char.customPngDataUrl);
            if (!img) {
              img = new Image();
              img.src = char.customPngDataUrl;
              pngCacheRef.current.set(char.customPngDataUrl, img);
            }
            if (img.complete && img.naturalWidth > 0) {
              const baseTex = Texture.from(img);
              if (char.slices && char.slices.length > 0) {
                for (const slice of char.slices) {
                  const frame = new Rectangle(
                    slice.x * img.naturalWidth,
                    slice.y * img.naturalHeight,
                    Math.max(4, slice.w * img.naturalWidth),
                    Math.max(4, slice.h * img.naturalHeight),
                  );
                  const tex = new Texture({ source: baseTex.source, frame });
                  const sp = new Sprite(tex);
                  sp.anchor.set(0.5, 0.5);
                  const scaleFit = 210 / img.naturalHeight;
                  sp.scale.set(scaleFit);
                  if (slice.part === 'head') {
                    sp.position.set(0, -82);
                    sp.rotation = char.pose.headRot + anim.headAnim;
                  } else if (slice.part === 'torso') {
                    sp.position.set(0, -10);
                    sp.rotation = char.pose.torsoRot + anim.torsoAnim;
                  } else if (slice.part === 'leftArm') {
                    sp.position.set(-42, -18);
                    sp.rotation = char.pose.leftArmRot + anim.leftArmAnim;
                  } else if (slice.part === 'rightArm') {
                    sp.position.set(42, -18);
                    sp.rotation = char.pose.rightArmRot + anim.rightArmAnim;
                  } else if (slice.part === 'leftLeg') {
                    sp.position.set(-18, 62);
                    sp.rotation = char.pose.leftLegRot + anim.leftLegAnim;
                  } else {
                    sp.position.set(18, 62);
                    sp.rotation = char.pose.rightLegRot + anim.rightLegAnim;
                  }
                  root.addChild(sp);
                }
              } else {
                const sp = new Sprite(baseTex);
                sp.anchor.set(0.5, 0.5);
                const maxH = 220;
                const sc = maxH / img.naturalHeight;
                sp.scale.set(sc);
                sp.position.set(0, -10);
                sp.rotation = char.pose.torsoRot + anim.torsoAnim;
                root.addChild(sp);
              }
            }
          } else {
            // Built-in skeletal cartoon puppet rig
            const skin = hexToNum(char.skinColor);
            const outfit = hexToNum(char.outfitColor);
            const pants = hexToNum(char.pantsColor);
            const isGhost = char.styleTag === 'ghost';

            const body = new Container();
            body.rotation = char.pose.torsoRot + anim.torsoAnim;
            root.addChild(body);

            // Legs
            const drawLeg = (x: number, rot: number) => {
              const leg = new Container();
              leg.position.set(x, 38);
              leg.rotation = rot;
              const lg = new Graphics();
              lg.roundRect(-11, 0, 22, 62, 9).fill(pants).stroke({ color: 0x1a1d24, width: 2.5 });
              lg.roundRect(-12, 54, 29, 14, 6).fill(isGhost ? outfit : 0x262626).stroke({ color: 0x1a1d24, width: 2.5 });
              leg.addChild(lg);
              body.addChild(leg);
            };
            if (!isGhost) {
              drawLeg(-15, char.pose.leftLegRot + anim.leftLegAnim);
              drawLeg(15, char.pose.rightLegRot + anim.rightLegAnim);
            }

            // Left Arm (behind/side)
            const leftArm = new Container();
            leftArm.position.set(-28, -28);
            leftArm.rotation = char.pose.leftArmRot + anim.leftArmAnim;
            const lag = new Graphics();
            lag.roundRect(-9, 0, 18, 56, 8).fill(outfit).stroke({ color: 0x1a1d24, width: 2.5 });
            lag.circle(0, 58, 9).fill(skin).stroke({ color: 0x1a1d24, width: 2 });
            leftArm.addChild(lag);
            body.addChild(leftArm);

            // Torso
            const tg = new Graphics();
            if (isGhost) {
              tg.roundRect(-28, -40, 56, 140, 26).fill(outfit).stroke({ color: 0x64748b, width: 2.5 });
              tg.rect(-28, 30, 56, 6).fill(0x94a3b8);
              tg.rect(-28, 86, 56, 6).fill(0x94a3b8);
            } else {
              tg.roundRect(-30, -38, 60, 82, 16).fill(outfit).stroke({ color: 0x1a1d24, width: 2.8 });
              // Collar / accent detail
              tg.moveTo(-12, -38).lineTo(0, -22).lineTo(12, -38).stroke({ color: hexToNum(char.accentColor), width: 4 });
            }
            body.addChild(tg);

            // Right Arm
            const rightArm = new Container();
            rightArm.position.set(28, -28);
            rightArm.rotation = char.pose.rightArmRot + anim.rightArmAnim;
            const rag = new Graphics();
            rag.roundRect(-9, 0, 18, 56, 8).fill(outfit).stroke({ color: 0x1a1d24, width: 2.5 });
            rag.circle(0, 58, 9).fill(skin).stroke({ color: 0x1a1d24, width: 2 });
            rightArm.addChild(rag);
            body.addChild(rightArm);

            // Head
            const head = new Container();
            head.position.set(0, -76);
            head.rotation = char.pose.headRot + anim.headAnim;
            const hg = new Graphics();
            if (char.styleTag === 'hijab') {
              drawHeadAccessory(hg, char);
            }
            hg.circle(0, 0, 34).fill(skin).stroke({ color: 0x1a1d24, width: 2.8 });
            if (char.styleTag !== 'hijab') {
              drawHeadAccessory(hg, char);
            }
            drawFace(hg, char.expression, speakingThis, elapsed, isGhost);
            head.addChild(hg);
            body.addChild(head);
          }

          // Joint drag handles for selected puppet
          if (st.showJoints && !st.isRecording && char.id === st.selectedCharId) {
            const handles: Array<{ joint: keyof JointPose; lx: number; ly: number; px: number; py: number; color: number }> = [
              { joint: 'headRot', lx: 0, ly: -116, px: 0, py: -76, color: 0xfbbf24 },
              { joint: 'leftArmRot', lx: -48, ly: 22, px: -28, py: -28, color: 0x38bdf8 },
              { joint: 'rightArmRot', lx: 48, ly: 22, px: 28, py: -28, color: 0x38bdf8 },
              { joint: 'leftLegRot', lx: -18, ly: 98, px: -15, py: 38, color: 0x34d399 },
              { joint: 'rightLegRot', lx: 18, ly: 98, px: 15, py: 38, color: 0x34d399 },
            ];
            for (const h of handles) {
              const hx = px + h.lx * dir * s;
              const hy = py + anim.bobY * s + h.ly * s;
              const pivX = px + h.px * dir * s;
              const pivY = py + anim.bobY * s + h.py * s;
              const dot = new Graphics();
              dot.circle(hx, hy, 8).fill(h.color).stroke({ color: 0x111318, width: 2.5 });
              puppetsLayer.addChild(dot);
              jointHits.push({ charId: char.id, joint: h.joint, x: hx, y: hy, pivotX: pivX, pivotY: pivY, radius: 10 });
            }
          }
        }

        // Info Card overlay
        if (st.infoCard) {
          const cw = Math.min(width - 64, 490);
          const cx = (width - cw) / 2;
          const cy = 28;
          cardCat.text = st.infoCard.category.toUpperCase();
          cardTitle.text = st.infoCard.title;
          cardBody.text = st.infoCard.body;
          cardCat.position.set(cx + 22, cy + 16);
          cardTitle.position.set(cx + 22, cy + 38);
          cardBody.position.set(cx + 22, cy + 38 + cardTitle.height + 6);
          const ch = 38 + cardTitle.height + (st.infoCard.body ? cardBody.height + 24 : 18);
          cardBg.clear();
          cardBg.roundRect(cx, cy, cw, ch, 14).fill({ color: 0x151923, alpha: 0.94 }).stroke({ color: 0xe86343, width: 2.5 });
          cardCat.visible = true;
          cardTitle.visible = true;
          cardBody.visible = Boolean(st.infoCard.body);
          cardBg.visible = true;
        } else {
          cardBg.visible = false;
          cardCat.visible = false;
          cardTitle.visible = false;
          cardBody.visible = false;
        }

        // Subtitle overlay
        if (st.showSubtitles && st.subtitleText && st.subtitleText.trim()) {
          subText.text = st.subtitleText;
          const padX = 24;
          const padY = 12;
          const bw = Math.min(width - 40, subText.width + padX * 2);
          const bh = subText.height + padY * 2;
          const by = height - bh - 24;
          subBg.clear();
          subBg.roundRect((width - bw) / 2, by, bw, bh, 12).fill({ color: 0x0d1016, alpha: 0.82 });
          subText.position.set(width / 2, by + bh / 2);
          subBg.visible = true;
          subText.visible = true;
        } else {
          subBg.visible = false;
          subText.visible = false;
        }
      };

      app.ticker.add(tickerFn);
    };

    void setup();

    return () => {
      disposed = true;
      if (appRef.current) {
        appRef.current.destroy(true, { children: true });
        appRef.current = null;
      }
    };
  }, [aspectRatio]);

  return (
    <div
      ref={hostRef}
      className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-xl border border-[#2a303e] bg-[#0d0f14] shadow-2xl"
    />
  );
});
