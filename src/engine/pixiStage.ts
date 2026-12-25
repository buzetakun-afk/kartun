import {
  Application,
  UPDATE_PRIORITY,
  Container,
  Graphics,
  ImageSource,
  Sprite,
  Text,
  TextStyle,
  Texture,
} from 'pixi.js';
import {
  BoneDefinition,
  BoneId,
  CameraViewId,
  CharacterAsset,
  ControlMode,
  ExpressionId,
  MovementId,
  PoseMap,
  RootTransform,
  SceneBackground,
  StageActor,
  StageOptions,
  StageProp,
  TimelineClip,
} from '../types/puppet';
import {
  BONE_IDS,
  clampBoneAngle,
  createZeroPose,
  dampPose,
  dampValue,
  degToRad,
} from './skeleton';
import {
  combinePoses,
  evaluateMovement,
} from './animations';
import {
  buildBuiltinPartGraphics,
  drawBuiltinFaceOverlay,
} from './characterCatalog';
import { evaluateTimeline } from './timeline';
import { solveTwoBoneArmIK } from './wayangIK';
import {
  BACKGROUND_BASE_COLORS,
  drawBackgroundScene,
  isLightBackground,
} from './backgrounds';
import {
  buildBuiltinPropContainer,
  getBuiltinPropMeta,
} from './propsCatalog';

export interface StageStateInput {
  character: CharacterAsset;
  characters: CharacterAsset[];
  extraActors: StageActor[];
  activeActorId?: string;
  transform: RootTransform;
  facing: 1 | -1;
  cameraView: CameraViewId;
  controlMode: ControlMode;
  background: SceneBackground;
  props: StageProp[];
  activePropId: string | null;
  speechText: string;
  showSpeechBubble: boolean;
  pose: PoseMap;
  expression: ExpressionId;
  isTalking?: boolean;
  movement: MovementId;
  movementSpeed: number;
  selectedBoneId: BoneId | null;
  characterSelected: boolean;
  options: StageOptions;
  isPlaying: boolean;
  isRecording?: boolean;
  playheadTime: number;
  timeline: TimelineClip;
  activeSubtitle?: string;
  stageEmpty?: boolean;
}

export interface StageCallbacks {
  onTransformChange: (transform: RootTransform, commit: boolean, skipHistory?: boolean) => void;
  onPoseChange: (pose: PoseMap, changedBone: BoneId, commit: boolean, skipHistory?: boolean) => void;
  onSelectBone: (boneId: BoneId | null) => void;
  onSelectCharacter: (selected: boolean) => void;
  onSelectActor: (instanceId: string) => void;
  onSelectProp: (propId: string | null) => void;
  onMoveProp: (propId: string, x: number, y: number, commit: boolean, skipHistory?: boolean) => void;
  onInteractionStart?: () => void;
  onZoomChange: (zoom: number) => void;
  onTimeTick: (nextTime: number, wrapped: boolean) => void;
}

interface ExtraActorVisual {
  instanceId: string;
  charKey: string;
  buildVersion: number;
  root: Container;
  visualFlip: Container;
  drawLayer: Container;
  shadow: Graphics;
  partContainers: Map<BoneId, Container>;
  faceOverlayContainer: Container;
  faceOverlayGraphics: Graphics;
  speechLayer: Container;
  speechBg: Graphics;
  speechText: Text;
  textures: Texture[];
  smoothedPose: PoseMap;
  smoothedFacing: number;
  motionPhase: number;
  worldBones: Record<BoneId, WorldBoneTransform> | null;
  lastObservedX: number;
  lastObservedY: number;
  autoWalkPhase: number;
  autoWalkEnergy: number;
}

interface WorldBoneTransform {
  x: number;
  y: number;
  rotation: number;
}

type WayangHandleId = 'body' | 'head' | 'leftHand' | 'rightHand';

const DEFAULT_WORLD_BONE: WorldBoneTransform = { x: 0, y: 0, rotation: 0 };

function createTextureFromImg(img: HTMLImageElement): Texture {
  const source = new ImageSource({ resource: img });
  return new Texture({ source });
}

function hashDataUrl(value?: string): string {
  if (!value) return '0';
  const len = value.length;
  let hash = 0x811c9dc5 ^ len;
  const step = Math.max(1, Math.floor(len / 96));
  for (let i = 0; i < len; i += step) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  hash ^= value.charCodeAt(len - 1);
  hash = Math.imul(hash, 0x01000193);
  return `${len}:${(hash >>> 0).toString(36)}`;
}

function solveForwardKinematics(
  bones: BoneDefinition[],
  poseDeg: PoseMap
): Record<BoneId, WorldBoneTransform> {
  const byId = new Map<BoneId, BoneDefinition>();
  for (const b of bones) byId.set(b.id, b);

  const solved: Partial<Record<BoneId, WorldBoneTransform>> = {};
  const visiting = new Set<BoneId>();

  const solveOne = (id: BoneId): WorldBoneTransform => {
    const existing = solved[id];
    if (existing) return existing;

    const bone = byId.get(id);
    if (!bone || visiting.has(id)) {
      return DEFAULT_WORLD_BONE;
    }

    visiting.add(id);
    const angleDeg = Number.isFinite(poseDeg[id]) ? poseDeg[id] : 0;
    const localRot =
      (Number.isFinite(bone.restRotation) ? bone.restRotation : 0) +
      degToRad(angleDeg);
    const rx = Number.isFinite(bone.restX) ? bone.restX : 0;
    const ry = Number.isFinite(bone.restY) ? bone.restY : 0;

    if (!bone.parentId || !byId.has(bone.parentId) || visiting.has(bone.parentId)) {
      visiting.delete(id);
      const result: WorldBoneTransform = {
        x: rx,
        y: ry,
        rotation: localRot,
      };
      solved[id] = result;
      return result;
    }

    const parent = solveOne(bone.parentId);
    visiting.delete(id);
    const cos = Math.cos(parent.rotation);
    const sin = Math.sin(parent.rotation);
    const wx = parent.x + rx * cos - ry * sin;
    const wy = parent.y + rx * sin + ry * cos;

    const result: WorldBoneTransform = {
      x: Number.isFinite(wx) ? wx : 0,
      y: Number.isFinite(wy) ? wy : 0,
      rotation: Number.isFinite(parent.rotation + localRot)
        ? parent.rotation + localRot
        : 0,
    };
    solved[id] = result;
    return result;
  };

  for (const id of BONE_IDS) {
    solved[id] = byId.has(id) ? solveOne(id) : DEFAULT_WORLD_BONE;
  }
  for (const b of bones) solveOne(b.id);
  return solved as Record<BoneId, WorldBoneTransform>;
}

export class PixiPuppetStage {
  private containerEl: HTMLElement;
  private app: Application;
  private destroyed = false;
  private initialized = false;

  // Background & Stage layers
  private bgGraphics = new Graphics();
  private bgSpriteLayer = new Container();
  private bgSprite: Sprite | null = null;
  private bgCustomTex: Texture | null = null;
  private lastBgKey = '';
  private gridGraphics = new Graphics();

  // Camera & Scene layers
  private cameraContainer = new Container();
  private depthLightingGraphics = new Graphics();
  private propsShadowLayer = new Graphics();
  private propsBackLayer = new Container();
  private extraShadowsLayer = new Container();
  private extraActorsLayer = new Container();
  private extraSpeechLayer = new Container();
  private characterShadow = new Graphics();
  private characterRoot = new Container();
  private characterVisualFlip = new Container();
  private extraActorVisuals = new Map<string, ExtraActorVisual>();
  private puppetDrawLayer = new Container();
  private flatSprite: Sprite | null = null;
  private wayangRodsGraphics = new Graphics();
  private selectionBox = new Graphics();
  private boneOverlay = new Graphics();
  private handleLayer = new Container();
  private handleGraphics = new Map<BoneId, Graphics>();
  private wayangHandleGraphics = new Map<WayangHandleId, Graphics>();
  private wayangLabel: Text | null = null;
  private propsFrontLayer = new Container();
  private speechBubbleLayer = new Container();
  private speechBubbleBg = new Graphics();
  private speechBubbleText: Text | null = null;
  private vignetteGraphics = new Graphics();
  private subtitleLayer = new Container();
  private subtitleBg = new Graphics();
  private subtitleText: Text | null = null;

  // Prop caches & async race guards
  private propContainers = new Map<
    string,
    { container: Container; key: string; border: Graphics }
  >();
  private propTextures = new Map<string, Texture>();
  private syncPropsVersion = 0;
  private bgBuildVersion = 0;
  private charBuildVersion = 0;

  // Character parts
  private currentCharacterKey = '';
  private partContainers = new Map<BoneId, Container>();
  private faceOverlayContainer = new Container();
  private faceOverlayGraphics = new Graphics();
  private loadedTextures: Texture[] = [];
  private worldBones: Record<BoneId, WorldBoneTransform> | null = null;

  // Smooth Camera state (Director Camera)
  private userZoomOffset = 1;
  private userPanX = 0;
  private userPanY = 0;
  private camX = 0;
  private camY = 0;
  private camZoom = 1;
  private smoothedFacing = 1;
  private smoothedSideCompression = 1;
  private viewportW = 800;
  private viewportH = 540;
  private captureCanvas: HTMLCanvasElement | null = null;
  private captureCopy: (() => void) | null = null;

  /** Ukuran dunia tetap, agar komposisi sama di semua layar dan di hasil video. */
  private get designW(): number {
    return this.viewportW >= this.viewportH ? 960 : 540;
  }
  private get designH(): number {
    return this.viewportW >= this.viewportH ? 540 : 960;
  }
  private get baseScale(): number {
    return this.viewportW / this.designW;
  }
  private get viewZoom(): number {
    return this.camZoom * this.baseScale;
  }

  public startCapture(width: number, height: number): HTMLCanvasElement {
    const out = document.createElement('canvas');
    out.width = width;
    out.height = height;
    const ctx = out.getContext('2d');
    if (!this.initialized || !ctx) throw new Error('Panggung belum siap direkam.');
    this.captureCanvas = out;
    this.app.renderer.resolution = width / this.viewportW;
    this.app.renderer.resize(this.viewportW, this.viewportH);
    this.gridGraphics.visible = false;
    this.handleLayer.visible = false;
    this.boneOverlay.visible = false;
    this.selectionBox.visible = false;
    this.wayangRodsGraphics.visible = false;
    for (const entry of this.propContainers.values()) entry.border.clear();
    // UTILITY berjalan setelah Pixi menggambar, jadi isi kanvas masih utuh
    this.captureCopy = () => ctx.drawImage(this.app.canvas, 0, 0, width, height);
    this.app.ticker.add(this.captureCopy, undefined, UPDATE_PRIORITY.UTILITY);
    return out;
  }

  public stopCapture(): void {
    if (!this.captureCanvas) return;
    if (this.captureCopy) this.app.ticker.remove(this.captureCopy);
    this.captureCopy = null;
    this.captureCanvas = null;
    this.app.renderer.resolution = Math.min(window.devicePixelRatio || 1, 2);
    this.app.renderer.resize(this.viewportW, this.viewportH);
    this.gridGraphics.visible = true;
    this.handleLayer.visible = true;
    this.boneOverlay.visible = true;
    this.selectionBox.visible = true;
    this.wayangRodsGraphics.visible = true;
    void this.syncProps().catch(() => {});
  }

  private clampBubbleX(x: number, halfBubble: number): number {
    const center = -this.camX / Math.max(0.1, this.camZoom);
    const room = Math.max(0, this.designW / 2 / Math.max(0.1, this.camZoom) - halfBubble - 8);
    return Math.max(center - room, Math.min(center + room, x));
  }

  // Live animation & Wayang auto-walk velocity
  private state: StageStateInput;
  private callbacks: StageCallbacks;
  private smoothedPose: PoseMap = createZeroPose();
  private elapsedTime = 0;
  private motionPhase = 0;
  private autoWalkPhase = 0;
  private autoWalkEnergy = 0;
  private lastObservedCharX = 0;
  private lastObservedCharY = 24;
  private verticalLiftEnergy = 0;
  private lastTickEmit = 0;

  // Pointer interaction state
  private dragMode:
    | 'none'
    | 'pan'
    | 'move-char'
    | 'rotate-bone'
    | 'wayang-hand'
    | 'wayang-head'
    | 'move-prop' = 'none';
  private dragBoneId: BoneId | null = null;
  private dragPropId: string | null = null;
  private dragWayangSide: 'left' | 'right' = 'right';
  private dragStartPointer = { x: 0, y: 0 };
  private dragStartPan = { x: 0, y: 0 };
  private dragStartTransform: RootTransform = { x: 0, y: 0, scale: 1, rotation: 0 };
  private dragStartPropPos = { x: 0, y: 0 };
  private dragStartBoneDeg = 0;
  private dragStartPointerAngleRad = 0;
  private hoveredBoneId: BoneId | null = null;
  private hoveredWayang: WayangHandleId | null = null;
  private spacePanHeld = false;
  private timelinePreviewActive = false;

  private resizeObserver: ResizeObserver | null = null;

  constructor(
    containerEl: HTMLElement,
    initialState: StageStateInput,
    callbacks: StageCallbacks
  ) {
    this.containerEl = containerEl;
    this.state = initialState;
    this.callbacks = callbacks;
    this.smoothedPose = { ...initialState.pose };
    this.smoothedFacing = initialState.facing;
    this.lastObservedCharX = initialState.transform.x;
    this.lastObservedCharY = initialState.transform.y;
    this.app = new Application();
  }

  async init(): Promise<void> {
    const rect = this.containerEl.getBoundingClientRect();
    this.viewportW = Math.max(100, Math.round(rect.width));
    this.viewportH = Math.max(100, Math.round(rect.height));

    const baseOpts = {
      width: this.viewportW,
      height: this.viewportH,
      backgroundColor: 0x121418,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    };

    try {
      await this.app.init({
        ...baseOpts,
        preference: 'webgl',
      });
    } catch {
      // Fallback cleanly to Canvas renderer if WebGL context is unavailable
      this.app = new Application();
      await this.app.init({
        ...baseOpts,
        preference: 'canvas',
      });
    }

    if (this.destroyed) {
      try {
        this.app.destroy(true);
      } catch {
        // ignore
      }
      return;
    }

    this.containerEl.innerHTML = '';
    const canvas = this.app.canvas;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.cursor = 'default';
    this.containerEl.appendChild(canvas);

    // Layer order
    this.puppetDrawLayer.sortableChildren = true;
    this.faceOverlayContainer.addChild(this.faceOverlayGraphics);

    this.characterVisualFlip.addChild(this.puppetDrawLayer);
    this.characterRoot.addChild(this.wayangRodsGraphics);
    this.characterRoot.addChild(this.characterVisualFlip);
    this.characterRoot.addChild(this.selectionBox);
    this.characterRoot.addChild(this.boneOverlay);
    this.characterRoot.addChild(this.handleLayer);

    this.cameraContainer.addChild(this.bgGraphics);
    this.cameraContainer.addChild(this.bgSpriteLayer);
    this.cameraContainer.addChild(this.depthLightingGraphics);
    this.cameraContainer.addChild(this.propsShadowLayer);
    this.cameraContainer.addChild(this.propsBackLayer);
    this.cameraContainer.addChild(this.extraShadowsLayer);
    this.cameraContainer.addChild(this.extraActorsLayer);
    this.cameraContainer.addChild(this.characterShadow);
    this.cameraContainer.addChild(this.characterRoot);
    this.cameraContainer.addChild(this.propsFrontLayer);
    this.cameraContainer.addChild(this.extraSpeechLayer);
    this.cameraContainer.addChild(this.speechBubbleLayer);

    this.speechBubbleLayer.addChild(this.speechBubbleBg);
    this.speechBubbleText = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: 'DM Sans, system-ui, sans-serif',
        fontSize: 16,
        fontWeight: '600',
        fill: 0x171a21,
        wordWrap: true,
        wordWrapWidth: 230,
        align: 'center',
      }),
    });
    this.speechBubbleLayer.addChild(this.speechBubbleText);

    this.app.stage.addChild(this.gridGraphics);
    this.app.stage.addChild(this.cameraContainer);
    this.app.stage.addChild(this.vignetteGraphics);

    // Subtitle overlay lives above cameraContainer and remains visible during video export
    this.subtitleLayer.addChild(this.subtitleBg);
    this.subtitleText = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: 'DM Sans, system-ui, sans-serif',
        fontSize: 22,
        fontWeight: '600',
        fill: 0xffffff,
        align: 'center',
        wordWrap: true,
        wordWrapWidth: 760,
        lineHeight: 28,
      }),
    });
    this.subtitleText.anchor.set(0.5);
    this.subtitleLayer.addChild(this.subtitleText);
    this.subtitleLayer.visible = false;
    this.app.stage.addChild(this.subtitleLayer);

    this.buildHandleNodes();
    await this.rebuildBackground().catch(() => {});
    await this.rebuildCharacterVisuals(true).catch(() => {});
    await this.syncExtraActors().catch(() => {});
    await this.syncProps().catch(() => {});
    this.drawGridOverlay();

    if (this.destroyed) {
      try {
        this.app.destroy(true, { children: true });
      } catch {
        // ignore
      }
      return;
    }

    canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.containerEl);

    this.initialized = true;
    this.app.ticker.add(this.onTick);
  }

  public updateState(next: StageStateInput): void {
    const prevKey = this.currentCharacterKey;
    const prevBgKey = this.lastBgKey;
    const prevProps = this.state.props;
    const prevActivePropId = this.state.activePropId;
    const prevGrid = this.state.options.showGrid;
    const prevBgPreset = this.state.background.preset;
    const prevPlayhead = this.state.playheadTime;
    const prevTransform = this.state.transform;
    const prevPose = this.state.pose;
    const prevFacing = this.state.facing;
    const prevExpr = this.state.expression;
    const prevMov = this.state.movement;
    const prevCam = this.state.cameraView;
    const prevKeyframeCount = this.state.timeline.keyframes.length;

    const playheadMoved = Math.abs(next.playheadTime - prevPlayhead) > 0.0001;
    const manualControlChanged =
      next.transform !== prevTransform ||
      next.pose !== prevPose ||
      next.facing !== prevFacing ||
      next.expression !== prevExpr ||
      next.movement !== prevMov ||
      next.cameraView !== prevCam;

    if (next.isRecording) {
      this.timelinePreviewActive = false;
    } else if (next.isPlaying || (playheadMoved && next.timeline.keyframes.length > 0)) {
      this.timelinePreviewActive = true;
    } else if (manualControlChanged && !next.isPlaying) {
      this.timelinePreviewActive = false;
    } else if (next.timeline.keyframes.length === 0 && prevKeyframeCount > 0) {
      this.timelinePreviewActive = false;
    }

    const prevExtraActors = this.state.extraActors;
    const prevChars = this.state.characters;
    const prevActorId = this.state.activeActorId;
    this.state = next;
    if (next.activeActorId !== prevActorId) {
      this.smoothedPose = { ...next.pose };
      this.smoothedFacing = next.facing;
      this.lastObservedCharX = next.transform.x;
      this.lastObservedCharY = next.transform.y;
      this.autoWalkEnergy = 0;
      if (!next.isPlaying) {
        this.timelinePreviewActive = false;
      }
    }
    if (this.initialized && !this.destroyed) {
      if (this.getCharacterRenderKey(next.character) !== prevKey) {
        void this.rebuildCharacterVisuals(false).catch(() => {});
      }
      if (next.extraActors !== prevExtraActors || next.characters !== prevChars) {
        void this.syncExtraActors().catch(() => {});
      }
      if (this.getBgKey(next.background) !== prevBgKey) {
        void this.rebuildBackground().catch(() => {});
      }
      if (next.props !== prevProps || next.activePropId !== prevActivePropId) {
        void this.syncProps().catch(() => {});
      }
      if (
        next.options.showGrid !== prevGrid ||
        next.background.preset !== prevBgPreset
      ) {
        this.drawGridOverlay();
      }
    }
  }

  public resetCamera(): void {
    this.userZoomOffset = 1;
    this.userPanX = 0;
    this.userPanY = 0;
    this.callbacks.onZoomChange(1);
  }

  public setZoom(z: number): void {
    this.userZoomOffset = Math.max(0.2, Math.min(4.5, z));
    this.callbacks.onZoomChange(this.userZoomOffset);
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    const canvas = this.initialized ? this.app.canvas : null;
    if (canvas) {
      canvas.removeEventListener('pointerdown', this.handlePointerDown);
      canvas.removeEventListener('wheel', this.handleWheel);
    }
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);

    this.disposeLoadedTextures();
    for (const tex of this.propTextures.values()) {
      try {
        tex.destroy(true);
      } catch {
        // ignore
      }
    }
    this.propTextures.clear();
    this.clearExtraActorVisuals();
    if (this.bgCustomTex) {
      try {
        this.bgCustomTex.destroy(true);
      } catch {
        // ignore
      }
    }
    if (this.initialized) {
      try {
        this.app.ticker.remove(this.onTick);
        this.app.destroy(true, { children: true });
      } catch {
        // ignore
      }
      this.initialized = false;
    }
  }

  private getCharacterRenderKey(char: CharacterAsset): string {
    const wantSide =
      this.state.cameraView === 'side' && Boolean(char.sideImageDataUrl);
    return `${char.id}|${char.sourceType}|${char.updatedAt}|${char.rig.faceOverlay.enabled}|side:${wantSide}`;
  }

  private getBgKey(bg: SceneBackground): string {
    return `${bg.preset}|${hashDataUrl(bg.customImageDataUrl)}`;
  }

  private disposeLoadedTextures(): void {
    for (const tex of this.loadedTextures) {
      try {
        tex.destroy(true);
      } catch {
        // ignore
      }
    }
    this.loadedTextures = [];
  }

  private buildHandleNodes(): void {
    this.handleLayer.removeChildren();
    this.handleGraphics.clear();
    this.wayangHandleGraphics.clear();

    for (const id of BONE_IDS) {
      const g = new Graphics();
      this.handleLayer.addChild(g);
      this.handleGraphics.set(id, g);
    }
    for (const wid of ['body', 'head', 'leftHand', 'rightHand'] as WayangHandleId[]) {
      const wg = new Graphics();
      this.handleLayer.addChild(wg);
      this.wayangHandleGraphics.set(wid, wg);
    }

    this.wayangLabel = new Text({
      text: '',
      style: new TextStyle({
        fontFamily: 'DM Sans, system-ui, sans-serif',
        fontSize: 12,
        fontWeight: '600',
        fill: 0xffffff,
        stroke: { color: 0x121418, width: 3 },
      }),
    });
    this.wayangLabel.visible = false;
    this.handleLayer.addChild(this.wayangLabel);
  }

  private async rebuildBackground(): Promise<void> {
    const bg = this.state.background;
    const key = this.getBgKey(bg);
    this.lastBgKey = key;
    const buildId = ++this.bgBuildVersion;

    const w = this.designW;
    const h = this.designH;
    this.bgGraphics.clear();
    const prevSprites = this.bgSpriteLayer.removeChildren();
    for (const child of prevSprites) {
      try {
        child.destroy();
      } catch {
        // ignore
      }
    }

    this.app.renderer.background.color = BACKGROUND_BASE_COLORS[bg.preset] ?? 0x121418;

    if (bg.preset === 'custom' && bg.customImageDataUrl) {
      try {
        const img = await this.loadImg(bg.customImageDataUrl);
        if (this.destroyed || buildId !== this.bgBuildVersion) return;
        const oldTex = this.bgCustomTex;
        const tex = createTextureFromImg(img);
        this.bgCustomTex = tex;
        if (oldTex) {
          try {
            oldTex.destroy(true);
          } catch {
            // ignore
          }
        }
        const spr = new Sprite(tex);
        const scale = Math.max(
          (w * 1.28) / Math.max(1, img.naturalWidth),
          (h * 1.28) / Math.max(1, img.naturalHeight)
        );
        spr.anchor.set(0.5);
        spr.scale.set(scale);
        spr.position.set(0, -40);
        this.bgSprite = spr;
        this.bgSpriteLayer.addChild(spr);
        this.draw25DAtmosphere();
        this.draw25DVignette();
        return;
      } catch {
        if (this.destroyed || buildId !== this.bgBuildVersion) return;
        // fallback to studio
      }
    }

    this.bgSprite = null;

    drawBackgroundScene(this.bgGraphics, bg.preset);
    this.draw25DAtmosphere();
    this.draw25DVignette();
  }

  private draw25DAtmosphere(): void {
    const g = this.depthLightingGraphics;
    g.clear();
    const preset = this.state.background.preset;
    const isNight = preset === 'night' || preset === 'studio' || preset === 'kelir';
    const isIndoor =
      preset === 'dalam_rumah' ||
      preset === 'ruang_tamu' ||
      preset === 'room' ||
      preset === 'dapur' ||
      preset === 'kantor' ||
      preset === 'kelas';

    const hazeColor = isNight ? 0x1a2848 : preset === 'pantai' ? 0xdff5ff : isIndoor ? 0xfff3dc : 0xeef7ff;
    const keyLightColor = isNight ? 0x8fb8ff : isIndoor ? 0xfff0c8 : 0xfff6d2;
    const floorSheenColor = isNight ? 0x0b1020 : 0x1b222c;

    // 1. Soft atmospheric horizon haze band for strong 2.5D figure-ground separation
    g.rect(-2400, -140, 4800, 332).fill({ color: hazeColor, alpha: isNight ? 0.14 : 0.11 });
    g.rect(-2400, 50, 4800, 142).fill({ color: hazeColor, alpha: isNight ? 0.12 : 0.14 });
    g.rect(-2400, 128, 4800, 64).fill({ color: hazeColor, alpha: isNight ? 0.09 : 0.11 });

    // 2. Soft floor perspective shadow ramp receding toward the horizon & foreground
    g.rect(-2400, 192, 4800, 18).fill({ color: floorSheenColor, alpha: isNight ? 0.2 : 0.1 });
    g.rect(-2400, 290, 4800, 620).fill({ color: floorSheenColor, alpha: isNight ? 0.18 : 0.07 });

    // 3. Diagonal top-left 2.5D key light cone / soft stage spotlight
    g.poly([-760, -560, -120, -560, 480, 250, -340, 250]).fill({
      color: keyLightColor,
      alpha: preset === 'kelir' ? 0.09 : isNight ? 0.06 : 0.075,
    });
    g.poly([-600, -560, -240, -560, 220, 240, -220, 240]).fill({
      color: keyLightColor,
      alpha: isNight ? 0.045 : 0.055,
    });

    // 4. Subtle glossy contact strip along the back horizon edge (floor/wall crease)
    g.moveTo(-2400, 192).lineTo(2400, 192).stroke({
      color: 0x000000,
      width: 3,
      alpha: isNight ? 0.34 : 0.16,
    });
    g.moveTo(-2400, 194).lineTo(2400, 194).stroke({
      color: hazeColor,
      width: 2,
      alpha: isNight ? 0.12 : 0.28,
    });
  }

  private draw25DVignette(): void {
    const g = this.vignetteGraphics;
    g.clear();
    const w = this.viewportW;
    const h = this.viewportH;
    const isDark =
      this.state.background.preset === 'night' ||
      this.state.background.preset === 'studio' ||
      this.state.background.preset === 'kelir';
    const edgeAlpha = isDark ? 0.2 : 0.085;
    const band = Math.max(40, Math.min(w, h) * 0.14);

    // Subtle soft frame vignette to give 2.5D cinematic depth
    g.rect(0, 0, w, band * 0.65).fill({ color: 0x0b0e14, alpha: edgeAlpha * 0.45 });
    g.rect(0, h - band * 0.85, w, band * 0.85).fill({ color: 0x0b0e14, alpha: edgeAlpha * 0.65 });
    g.rect(0, 0, band * 0.7, h).fill({ color: 0x0b0e14, alpha: edgeAlpha * 0.38 });
    g.rect(w - band * 0.7, 0, band * 0.7, h).fill({ color: 0x0b0e14, alpha: edgeAlpha * 0.38 });
    g.ellipse(w * 0.12, h * 0.06, w * 0.35, h * 0.22).fill({
      color: isDark ? 0x8fb8ff : 0xfff8dc,
      alpha: isDark ? 0.04 : 0.055,
    });
  }

  private draw25DContactShadow(
    g: Graphics,
    x: number,
    y: number,
    rx: number,
    ry: number,
    alphaScale: number
  ): void {
    // 1. Wide soft ambient shadow
    g.ellipse(x + 8, y + 3, rx * 1.24, ry * 1.28).fill({
      color: 0x070a10,
      alpha: 0.11 * alphaScale,
    });
    // 2. Directional penumbra cast slightly right from top-left key light
    g.ellipse(x + 12, y + 2, rx * 1.04, ry * 1.04).fill({
      color: 0x070a10,
      alpha: 0.17 * alphaScale,
    });
    // 3. Tight dark contact core directly under feet/tires
    g.ellipse(x, y, rx * 0.72, ry * 0.62).fill({
      color: 0x05070c,
      alpha: 0.28 * alphaScale,
    });
  }

  private updateProps25DShadows(): void {
    const g = this.propsShadowLayer;
    g.clear();
    const floorY = 192;
    for (const prop of this.state.props) {
      if (prop.attachMode === 'hold') continue;
      const entry = this.propContainers.get(prop.id);
      if (!entry) continue;
      const meta = getBuiltinPropMeta(prop.builtinId);
      const safeScale = Number.isFinite(prop.scale) && prop.scale > 0.05 ? prop.scale : 1;
      const px = entry.container.position.x;
      const py = entry.container.position.y;
      const groundOff = meta?.groundOffsetY ?? 36;
      const propBottom = py + groundOff * safeScale;
      const heightAboveFloor = Math.max(0, floorY - propBottom);
      const distFade = Math.max(0.25, 1 - heightAboveFloor / 200);

      let baseHalfW = 46;
      if (prop.builtinId === 'mobil') baseHalfW = 112;
      else if (prop.builtinId === 'sepeda_motor' || prop.builtinId === 'gerobak' || prop.builtinId === 'perahu') baseHalfW = 86;
      else if (prop.builtinId === 'sepeda') baseHalfW = 72;
      else if (prop.builtinId === 'sofa' || prop.builtinId === 'bangku' || prop.builtinId === 'meja') baseHalfW = 68;
      else if (prop.builtinId === 'pohon') baseHalfW = 64;
      else if (prop.builtinId === 'kursi' || prop.builtinId === 'kotak' || prop.builtinId === 'batu') baseHalfW = 42;
      else if (prop.kind === 'text') baseHalfW = 54;
      else if (prop.kind === 'image') baseHalfW = 58;

      this.draw25DContactShadow(
        g,
        px,
        floorY + 1,
        baseHalfW * safeScale * distFade,
        12 * safeScale * distFade,
        distFade * (prop.layer === 'front' ? 1.05 : 0.9)
      );
    }
  }

  private drawGridOverlay(): void {
    this.gridGraphics.clear();
    if (!this.state.options.showGrid) return;
    const w = this.viewportW;
    const h = this.viewportH;
    const step = 48;
    for (let x = (w * 0.5) % step; x < w; x += step) {
      this.gridGraphics.moveTo(x, 0).lineTo(x, h);
    }
    for (let y = (h * 0.56) % step; y < h; y += step) {
      this.gridGraphics.moveTo(0, y).lineTo(w, y);
    }
    this.gridGraphics.stroke({
      color: isLightBackground(this.state.background.preset)
        ? 0x000000
        : 0xffffff,
      width: 1,
      alpha: 0.06,
    });
  }

  private async rebuildCharacterVisuals(force: boolean): Promise<void> {
    const char = this.state.character;
    const key = this.getCharacterRenderKey(char);
    if (!force && key === this.currentCharacterKey) return;
    this.currentCharacterKey = key;
    const buildId = ++this.charBuildVersion;

    this.puppetDrawLayer.removeChildren();
    this.partContainers.clear();
    if (this.faceOverlayContainer.parent) {
      this.faceOverlayContainer.parent.removeChild(this.faceOverlayContainer);
    }
    this.flatSprite = null;
    this.disposeLoadedTextures();

    // If user uploaded a custom Side-View PNG and switched camera to Side, render it!
    const useCustomSide =
      this.state.cameraView === 'side' && Boolean(char.sideImageDataUrl);

    if (useCustomSide && char.sideImageDataUrl) {
      const img = await this.loadImg(char.sideImageDataUrl);
      if (this.destroyed || buildId !== this.charBuildVersion) return;
      const tex = createTextureFromImg(img);
      this.loadedTextures.push(tex);
      const sprite = new Sprite(tex);
      const scale = char.rig.referenceHeight / Math.max(1, img.naturalHeight);
      sprite.anchor.set(0.5, 0.82);
      sprite.scale.set(scale);
      sprite.position.set(0, 118);
      this.flatSprite = sprite;
      this.puppetDrawLayer.addChild(sprite);
      return;
    }

    if (char.sourceType === 'starter-vector-rig') {
      for (const bone of char.rig.bones) {
        const container = new Container();
        container.zIndex = bone.zIndex;
        container.visible = bone.visible;
        const g = buildBuiltinPartGraphics(char.id, bone.id, char.rig.id);
        container.addChild(g);

        if (bone.id === 'head') {
          this.faceOverlayContainer.position.set(
            char.rig.faceOverlay.offsetX,
            char.rig.faceOverlay.offsetY
          );
          this.faceOverlayContainer.scale.set(char.rig.faceOverlay.scale);
          container.addChild(this.faceOverlayContainer);
        }

        this.puppetDrawLayer.addChild(container);
        this.partContainers.set(bone.id, container);
      }
    } else if (char.sourceType === 'flat-png' && char.sourceImageDataUrl) {
      const img = await this.loadImg(char.sourceImageDataUrl);
      if (this.destroyed || buildId !== this.charBuildVersion) return;
      const tex = createTextureFromImg(img);
      this.loadedTextures.push(tex);
      const sprite = new Sprite(tex);
      const scale = char.rig.referenceHeight / Math.max(1, img.naturalHeight);
      sprite.anchor.set(0.5, 0.82);
      sprite.scale.set(scale);
      sprite.position.set(0, 118);
      this.flatSprite = sprite;
      this.puppetDrawLayer.addChild(sprite);
    } else if (char.sourceType === 'cutout-rig') {
      const sourceImg = char.sourceImageDataUrl
        ? await this.loadImg(char.sourceImageDataUrl).catch(() => null)
        : null;
      if (this.destroyed || buildId !== this.charBuildVersion) return;

      const stageScale = sourceImg
        ? char.rig.referenceHeight / Math.max(40, this.getSliceSpanHeight(char))
        : 1;

      for (const bone of char.rig.bones) {
        if (!bone.visible || !bone.cutoutDataUrl || !bone.slice) continue;
        const cropImg = await this.loadImg(bone.cutoutDataUrl).catch(() => null);
        if (this.destroyed || buildId !== this.charBuildVersion) return;
        if (!cropImg) continue;
        const tex = createTextureFromImg(cropImg);
        this.loadedTextures.push(tex);

        const container = new Container();
        container.zIndex = bone.zIndex;

        const sprite = new Sprite(tex);
        sprite.anchor.set(bone.pivot?.px ?? 0.5, bone.pivot?.py ?? 0.2);
        sprite.scale.set(stageScale);
        container.addChild(sprite);

        if (bone.id === 'head' && char.rig.faceOverlay.enabled) {
          this.faceOverlayContainer.position.set(
            char.rig.faceOverlay.offsetX,
            char.rig.faceOverlay.offsetY
          );
          this.faceOverlayContainer.scale.set(char.rig.faceOverlay.scale);
          container.addChild(this.faceOverlayContainer);
        }

        this.puppetDrawLayer.addChild(container);
        this.partContainers.set(bone.id, container);
      }
    }

    this.puppetDrawLayer.sortChildren();
  }

  private clearExtraActorVisuals(): void {
    for (const entry of this.extraActorVisuals.values()) {
      for (const tex of entry.textures) {
        try {
          tex.destroy(true);
        } catch {
          // ignore
        }
      }
      entry.root.destroy({ children: true });
      entry.shadow.destroy();
      entry.speechLayer.destroy({ children: true });
    }
    this.extraActorVisuals.clear();
  }

  private async syncExtraActors(): Promise<void> {
    if (this.destroyed || !this.initialized) return;
    const actors = this.state.extraActors ?? [];
    const activeIds = new Set(actors.map((a) => a.instanceId));

    for (const [id, entry] of this.extraActorVisuals.entries()) {
      if (!activeIds.has(id)) {
        for (const tex of entry.textures) {
          try {
            tex.destroy(true);
          } catch {
            // ignore
          }
        }
        this.extraActorsLayer.removeChild(entry.root);
        this.extraShadowsLayer.removeChild(entry.shadow);
        this.extraSpeechLayer.removeChild(entry.speechLayer);
        entry.root.destroy({ children: true });
        entry.shadow.destroy();
        entry.speechLayer.destroy({ children: true });
        this.extraActorVisuals.delete(id);
      }
    }

    const charById = new Map(this.state.characters.map((c) => [c.id, c]));
    for (const actor of actors) {
      const char = charById.get(actor.characterId);
      if (!char) continue;
      const charKey = `${char.id}:${char.sourceType}:${char.updatedAt}`;
      let entry = this.extraActorVisuals.get(actor.instanceId);
      if (!entry) {
        const root = new Container();
        const visualFlip = new Container();
        const drawLayer = new Container();
        drawLayer.sortableChildren = true;
        visualFlip.addChild(drawLayer);
        root.addChild(visualFlip);

        const shadow = new Graphics();
        const faceOverlayContainer = new Container();
        const faceOverlayGraphics = new Graphics();
        faceOverlayContainer.addChild(faceOverlayGraphics);

        const speechLayer = new Container();
        const speechBg = new Graphics();
        const speechText = new Text({
          text: '',
          style: new TextStyle({
            fontFamily: 'DM Sans, system-ui, sans-serif',
            fontSize: 15,
            fontWeight: '600',
            fill: 0x171a21,
            wordWrap: true,
            wordWrapWidth: 210,
            align: 'center',
          }),
        });
        speechLayer.addChild(speechBg);
        speechLayer.addChild(speechText);
        speechLayer.visible = false;

        this.extraActorsLayer.addChild(root);
        this.extraShadowsLayer.addChild(shadow);
        this.extraSpeechLayer.addChild(speechLayer);

        entry = {
          instanceId: actor.instanceId,
          charKey: '',
          buildVersion: 0,
          root,
          visualFlip,
          drawLayer,
          shadow,
          partContainers: new Map(),
          faceOverlayContainer,
          faceOverlayGraphics,
          speechLayer,
          speechBg,
          speechText,
          textures: [],
          smoothedPose: { ...actor.pose },
          smoothedFacing: actor.facing,
          motionPhase: Math.random() * 6,
          worldBones: null,
          lastObservedX: actor.transform.x,
          lastObservedY: actor.transform.y,
          autoWalkPhase: 0,
          autoWalkEnergy: 0,
        };
        this.extraActorVisuals.set(actor.instanceId, entry);
      }

      if (entry.charKey !== charKey) {
        entry.charKey = charKey;
        const version = ++entry.buildVersion;
        for (const tex of entry.textures) {
          try {
            tex.destroy(true);
          } catch {
            // ignore
          }
        }
        entry.textures = [];
        entry.drawLayer.removeChildren();
        entry.partContainers.clear();

        if (char.sourceType === 'starter-vector-rig') {
          for (const bone of char.rig.bones) {
            const container = new Container();
            container.zIndex = bone.zIndex;
            container.visible = bone.visible;
            const g = buildBuiltinPartGraphics(char.id, bone.id, char.rig.id);
            container.addChild(g);
            if (bone.id === 'head') {
              entry.faceOverlayContainer.position.set(
                char.rig.faceOverlay.offsetX,
                char.rig.faceOverlay.offsetY
              );
              entry.faceOverlayContainer.scale.set(char.rig.faceOverlay.scale);
              container.addChild(entry.faceOverlayContainer);
            }
            entry.drawLayer.addChild(container);
            entry.partContainers.set(bone.id, container);
          }
        } else if (char.sourceType === 'flat-png' && char.sourceImageDataUrl) {
          const img = await this.loadImg(char.sourceImageDataUrl).catch(() => null);
          if (this.destroyed || entry.buildVersion !== version || !img) continue;
          const tex = createTextureFromImg(img);
          entry.textures.push(tex);
          const sprite = new Sprite(tex);
          const scale = char.rig.referenceHeight / Math.max(1, img.naturalHeight);
          sprite.anchor.set(0.5, 0.82);
          sprite.scale.set(scale);
          sprite.position.set(0, 118);
          entry.drawLayer.addChild(sprite);
        } else if (char.sourceType === 'cutout-rig') {
          const sourceImg = char.sourceImageDataUrl
            ? await this.loadImg(char.sourceImageDataUrl).catch(() => null)
            : null;
          if (this.destroyed || entry.buildVersion !== version) continue;
          const stageScale = sourceImg
            ? char.rig.referenceHeight / Math.max(40, this.getSliceSpanHeight(char))
            : 1;
          for (const bone of char.rig.bones) {
            if (!bone.visible || !bone.cutoutDataUrl || !bone.slice) continue;
            const cropImg = await this.loadImg(bone.cutoutDataUrl).catch(() => null);
            if (this.destroyed || entry.buildVersion !== version || !cropImg) continue;
            const tex = createTextureFromImg(cropImg);
            entry.textures.push(tex);
            const container = new Container();
            container.zIndex = bone.zIndex;
            const sprite = new Sprite(tex);
            sprite.anchor.set(bone.pivot?.px ?? 0.5, bone.pivot?.py ?? 0.2);
            sprite.scale.set(stageScale);
            container.addChild(sprite);
            if (bone.id === 'head' && char.rig.faceOverlay.enabled) {
              entry.faceOverlayContainer.position.set(
                char.rig.faceOverlay.offsetX,
                char.rig.faceOverlay.offsetY
              );
              entry.faceOverlayContainer.scale.set(char.rig.faceOverlay.scale);
              container.addChild(entry.faceOverlayContainer);
            }
            entry.drawLayer.addChild(container);
            entry.partContainers.set(bone.id, container);
          }
        }
        entry.drawLayer.sortChildren();
      }
    }
  }

  private findExtraActorAtWorld(wx: number, wy: number): StageActor | null {
    const actors = this.state.extraActors ?? [];
    for (let i = actors.length - 1; i >= 0; i--) {
      const a = actors[i];
      const invS = 1 / Math.max(0.15, a.transform.scale);
      const lx = (wx - a.transform.x) * invS;
      const ly = (wy - a.transform.y) * invS;
      if (Math.abs(lx) <= 115 && ly >= -250 && ly <= 175) {
        return a;
      }
    }
    return null;
  }

  private async syncProps(): Promise<void> {
    const version = ++this.syncPropsVersion;
    const props = this.state.props;
    const validIds = new Set(props.map((p) => p.id));

    // Remove deleted props safely
    for (const [id, entry] of this.propContainers.entries()) {
      if (!validIds.has(id)) {
        entry.container.parent?.removeChild(entry.container);
        try {
          entry.container.destroy({ children: true });
        } catch {
          // ignore
        }
        this.propContainers.delete(id);
        const tex = this.propTextures.get(id);
        if (tex) {
          try {
            tex.destroy(true);
          } catch {
            // ignore
          }
          this.propTextures.delete(id);
        }
      }
    }

    for (const prop of props) {
      const targetLayer = prop.layer === 'back' ? this.propsBackLayer : this.propsFrontLayer;
      const key = `${prop.kind}|${prop.builtinId ?? ''}|${prop.text ?? ''}|${hashDataUrl(prop.imageDataUrl)}`;
      let entry = this.propContainers.get(prop.id);

      if (!entry || entry.key !== key) {
        const c = new Container();
        const border = new Graphics();
        let newTex: Texture | null = null;

        if (prop.kind === 'builtin' && prop.builtinId) {
          c.addChild(buildBuiltinPropContainer(prop.builtinId, prop.text));
        } else if (prop.kind === 'image' && prop.imageDataUrl) {
          try {
            const img = await this.loadImg(prop.imageDataUrl);
            if (this.destroyed || version !== this.syncPropsVersion) return;
            newTex = createTextureFromImg(img);
            const spr = new Sprite(newTex);
            const maxDim = 220;
            const baseScale = Math.min(
              1,
              maxDim / Math.max(1, img.naturalWidth, img.naturalHeight)
            );
            spr.anchor.set(0.5);
            spr.scale.set(baseScale);
            c.addChild(spr);
          } catch {
            if (this.destroyed || version !== this.syncPropsVersion) return;
          }
        } else if (prop.kind === 'text') {
          const txt = new Text({
            text: prop.text || 'Teks',
            style: new TextStyle({
              fontFamily: 'Plus Jakarta Sans, sans-serif',
              fontSize: 22,
              fontWeight: '700',
              fill: 0x171a21,
              align: 'center',
              wordWrap: true,
              wordWrapWidth: 220,
            }),
          });
          txt.anchor.set(0.5);
          const padX = 16;
          const padY = 10;
          const tw = Math.max(20, Number.isFinite(txt.width) ? txt.width : 40);
          const th = Math.max(20, Number.isFinite(txt.height) ? txt.height : 24);
          const box = new Graphics();
          box
            .roundRect(-tw / 2 - padX, -th / 2 - padY, tw + padX * 2, th + padY * 2, 12)
            .fill(0xffffff)
            .stroke({ color: 0x171a21, width: 3 });
          c.addChild(box);
          c.addChild(txt);
        }

        if (this.destroyed || version !== this.syncPropsVersion) {
          if (newTex) {
            try {
              newTex.destroy(true);
            } catch {
              // ignore
            }
          }
          try {
            c.destroy({ children: true });
          } catch {
            // ignore
          }
          return;
        }

        // Safely swap previous container & texture only after new assets are ready
        if (entry) {
          entry.container.parent?.removeChild(entry.container);
          try {
            entry.container.destroy({ children: true });
          } catch {
            // ignore
          }
        }
        const oldTex = this.propTextures.get(prop.id);
        if (oldTex) {
          try {
            oldTex.destroy(true);
          } catch {
            // ignore
          }
          this.propTextures.delete(prop.id);
        }
        if (newTex) {
          this.propTextures.set(prop.id, newTex);
        }

        c.addChild(border);
        entry = { container: c, key, border };
        this.propContainers.set(prop.id, entry);
      }

      if (entry.container.parent !== targetLayer) {
        entry.container.parent?.removeChild(entry.container);
        targetLayer.addChild(entry.container);
      }

      const safeScale = Number.isFinite(prop.scale) && prop.scale > 0.05 ? prop.scale : 1;
      entry.container.position.set(
        Number.isFinite(prop.x) ? prop.x : 0,
        Number.isFinite(prop.y) ? prop.y : 0
      );
      entry.container.rotation = degToRad(Number.isFinite(prop.rotation) ? prop.rotation : 0);
      entry.container.scale.set(safeScale * (prop.flipX ? -1 : 1), safeScale);

      entry.border.clear();
      if (this.state.activePropId === prop.id && entry.container.children.length > 1) {
        const b = entry.container.getLocalBounds();
        if (
          Number.isFinite(b.x) &&
          Number.isFinite(b.y) &&
          Number.isFinite(b.width) &&
          Number.isFinite(b.height) &&
          b.width > 0 &&
          b.height > 0
        ) {
          entry.border
            .roundRect(b.x - 6, b.y - 6, b.width + 12, b.height + 12, 8)
            .stroke({ color: 0x4a90d9, width: 2 / Math.max(0.5, safeScale) });
        }
      }
    }
  }

  private getSliceSpanHeight(char: CharacterAsset): number {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const b of char.rig.bones) {
      if (!b.slice) continue;
      minY = Math.min(minY, b.slice.y);
      maxY = Math.max(maxY, b.slice.y + b.slice.height);
    }
    if (!Number.isFinite(minY) || maxY <= minY) return char.naturalHeight || 380;
    return maxY - minY;
  }

  private loadImg(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load texture image.'));
      img.src = src;
    });
  }

  private handleResize(): void {
    if (this.destroyed || !this.initialized) return;
    const rect = this.containerEl.getBoundingClientRect();
    this.viewportW = Math.max(100, Math.round(rect.width));
    this.viewportH = Math.max(100, Math.round(rect.height));
    if (this.captureCanvas) {
      this.app.renderer.resolution = this.captureCanvas.width / this.viewportW;
    }
    this.app.renderer.resize(this.viewportW, this.viewportH);
    void this.rebuildBackground();
    this.draw25DVignette();
    this.drawGridOverlay();
  }

  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.app.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - (this.viewportW * 0.5 + this.camX * this.baseScale)) / Math.max(0.1, this.viewZoom),
      y: (sy - (this.viewportH * 0.58 + this.camY * this.baseScale)) / Math.max(0.1, this.viewZoom),
    };
  }

  private screenToCharLocal(clientX: number, clientY: number): { x: number; y: number } {
    const world = this.screenToWorld(clientX, clientY);
    const t = this.state.transform;
    const dx = world.x - t.x;
    const dy = world.y - t.y;
    const rot = -degToRad(t.rotation);
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const invS = 1 / Math.max(0.1, t.scale);

    return {
      x: (dx * cos - dy * sin) * invS,
      y: (dx * sin + dy * cos) * invS,
    };
  }

  private getWayangHandles(wb: Record<BoneId, WorldBoneTransform>): Record<WayangHandleId, { x: number; y: number; label: string }> {
    const f = this.smoothedFacing * this.smoothedSideCompression;
    const makeHandPos = (handId: BoneId) => {
      const h = wb[handId] ?? DEFAULT_WORLD_BONE;
      return {
        x: (h.x - Math.sin(h.rotation) * 14) * f,
        y: h.y + Math.cos(h.rotation) * 14,
      };
    };
    const lHand = makeHandPos('leftHand');
    const rHand = makeHandPos('rightHand');
    const head = wb.head ?? DEFAULT_WORLD_BONE;
    const body = wb.body ?? DEFAULT_WORLD_BONE;
    return {
      body: { x: body.x * f, y: body.y - 48, label: 'Badan (Geser / Lompat)' },
      head: { x: (head.x - Math.sin(head.rotation) * 92) * f, y: head.y - Math.cos(head.rotation) * 92, label: 'Kepala (Tengok / Miring)' },
      leftHand: { x: lHand.x, y: lHand.y, label: 'Tangan (Tuding)' },
      rightHand: { x: rHand.x, y: rHand.y, label: 'Tangan (Tuding)' },
    };
  }

  private findWayangHandleAt(localX: number, localY: number): WayangHandleId | null {
    if (this.state.character.sourceType === 'flat-png' || !this.worldBones) return null;
    if (this.state.cameraView === 'side' && this.state.character.sideImageDataUrl) return null;
    const handles = this.getWayangHandles(this.worldBones);
    const order: WayangHandleId[] = ['leftHand', 'rightHand', 'head', 'body'];
    // Generous grab radius in screen-normalized pixels so handles are effortless to catch
    const radius = Math.max(
      34,
      40 / (Math.max(0.55, this.viewZoom) * Math.max(0.45, this.state.transform.scale))
    );
    let bestId: WayangHandleId | null = null;
    let bestDist = radius;
    for (const id of order) {
      const p = handles[id];
      const d = Math.hypot(localX - p.x, localY - p.y);
      if (d <= bestDist) {
        bestDist = d;
        bestId = id;
      }
    }
    return bestId;
  }

  private findJointAtPoint(localX: number, localY: number): BoneId | null {
    if (this.state.character.sourceType === 'flat-png' || !this.worldBones) return null;
    if (this.state.cameraView === 'side' && Boolean(this.state.character.sideImageDataUrl)) {
      return null;
    }
    const f = this.smoothedFacing * this.smoothedSideCompression;
    const hitRadius = Math.max(14, 18 / (this.viewZoom * Math.max(0.5, this.state.transform.scale)));
    let bestId: BoneId | null = null;
    let bestDist = hitRadius;
    for (const bone of this.state.character.rig.bones) {
      if (!bone.visible) continue;
      const wb = this.worldBones[bone.id];
      if (!wb) continue;
      const dist = Math.hypot(localX - wb.x * f, localY - wb.y);
      if (dist <= bestDist) {
        bestDist = dist;
        bestId = bone.id;
      }
    }
    return bestId;
  }

  private findPropAtWorld(wx: number, wy: number): StageProp | null {
    const ordered = [
      ...this.state.props.filter((p) => p.layer === 'front').reverse(),
      ...this.state.props.filter((p) => p.layer === 'back').reverse(),
    ];
    for (const p of ordered) {
      const entry = this.propContainers.get(p.id);
      if (!entry || entry.container.children.length <= 1) continue;
      const b = entry.container.getLocalBounds();
      if (!Number.isFinite(b.x) || !Number.isFinite(b.width) || b.width <= 0 || b.height <= 0) {
        continue;
      }
      const rot = -degToRad(Number.isFinite(p.rotation) ? p.rotation : 0);
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const relX = wx - p.x;
      const relY = wy - p.y;
      const invS = 1 / Math.max(0.05, Number.isFinite(p.scale) ? p.scale : 1);
      const lx = (relX * cos - relY * sin) * invS * (p.flipX ? -1 : 1);
      const ly = (relX * sin + relY * cos) * invS;
      if (lx >= b.x - 10 && lx <= b.x + b.width + 10 && ly >= b.y - 10 && ly <= b.y + b.height + 10) {
        return p;
      }
    }
    return null;
  }

  private isInsideCharacterBounds(localX: number, localY: number): boolean {
    if (this.state.character.sourceType === 'flat-png') {
      return Math.abs(localX) <= 145 && localY >= -290 && localY <= 180;
    }
    return Math.abs(localX) <= 140 && localY >= -270 && localY <= 190;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (!this.initialized) return;
    const isPanButton = e.button === 1 || e.button === 2 || this.spacePanHeld;
    this.dragStartPointer = { x: e.clientX, y: e.clientY };

    if (isPanButton) {
      this.dragMode = 'pan';
      this.dragStartPan = { x: this.userPanX, y: this.userPanY };
      this.app.canvas.style.cursor = 'grabbing';
      return;
    }

    const world = this.screenToWorld(e.clientX, e.clientY);
    const local = this.screenToCharLocal(e.clientX, e.clientY);

    // 1. Check Wayang handles first in Wayang mode
    if (!this.state.stageEmpty && this.state.controlMode === 'wayang') {
      const hitW = this.findWayangHandleAt(local.x, local.y);
      if (hitW) {
        this.timelinePreviewActive = false;
        this.callbacks.onInteractionStart?.();
        this.callbacks.onSelectProp(null);
        this.callbacks.onSelectCharacter(true);
        if (hitW === 'body') {
          this.dragMode = 'move-char';
          this.dragStartTransform = { ...this.state.transform };
          this.app.canvas.style.cursor = 'grabbing';
        } else if (hitW === 'head') {
          this.dragMode = 'wayang-head';
          this.dragBoneId = 'head';
          this.dragStartBoneDeg = this.state.pose.head;
          this.callbacks.onSelectBone('head');
          this.app.canvas.style.cursor = 'grabbing';
        } else {
          this.dragMode = 'wayang-hand';
          this.dragWayangSide = hitW === 'leftHand' ? 'left' : 'right';
          this.callbacks.onSelectBone(
            this.dragWayangSide === 'left' ? 'leftUpperArm' : 'rightUpperArm'
          );
          this.app.canvas.style.cursor = 'grabbing';
        }
        return;
      }
    } else if (!this.state.stageEmpty && (this.state.options.showBones || this.state.selectedBoneId)) {
      // Detail 14-bone mode
      const hitJoint = this.findJointAtPoint(local.x, local.y);
      if (hitJoint && this.worldBones) {
        this.timelinePreviewActive = false;
        this.callbacks.onInteractionStart?.();
        this.callbacks.onSelectProp(null);
        this.dragMode = 'rotate-bone';
        this.dragBoneId = hitJoint;
        this.dragStartBoneDeg = this.state.pose[hitJoint];
        const wb = this.worldBones[hitJoint] ?? DEFAULT_WORLD_BONE;
        const flip = this.smoothedFacing * this.smoothedSideCompression;
        const px = wb.x * flip;
        const py = wb.y;
        this.dragStartPointerAngleRad = Math.atan2(local.y - py, local.x - px);
        this.callbacks.onSelectCharacter(true);
        this.callbacks.onSelectBone(hitJoint);
        this.app.canvas.style.cursor = 'grabbing';
        return;
      }
    }

    // 2. Check dragging front props
    const maybeProp = this.findPropAtWorld(world.x, world.y);
    if (maybeProp && maybeProp.layer === 'front') {
      this.callbacks.onInteractionStart?.();
      this.dragMode = 'move-prop';
      this.dragPropId = maybeProp.id;
      this.dragStartPropPos = { x: maybeProp.x, y: maybeProp.y };
      this.callbacks.onSelectProp(maybeProp.id);
      this.app.canvas.style.cursor = 'move';
      return;
    }

    // 3. Check dragging active character body directly
    if (!this.state.stageEmpty && this.isInsideCharacterBounds(local.x, local.y)) {
      this.timelinePreviewActive = false;
      this.callbacks.onInteractionStart?.();
      this.callbacks.onSelectProp(null);
      this.dragMode = 'move-char';
      this.dragStartTransform = { ...this.state.transform };
      this.callbacks.onSelectCharacter(true);
      this.app.canvas.style.cursor = 'move';
      return;
    }

    // 3b. Check clicking another character on stage -> immediately select & drag it!
    const clickedOther = this.findExtraActorAtWorld(world.x, world.y);
    if (clickedOther) {
      this.timelinePreviewActive = false;
      this.callbacks.onInteractionStart?.();
      this.callbacks.onSelectProp(null);
      this.callbacks.onSelectActor(clickedOther.instanceId);
      this.dragMode = 'move-char';
      this.dragStartTransform = { ...clickedOther.transform };
      this.callbacks.onSelectCharacter(true);
      this.app.canvas.style.cursor = 'move';
      return;
    }

    // 4. Check dragging back props
    const hitProp = this.findPropAtWorld(world.x, world.y);
    if (hitProp) {
      this.callbacks.onInteractionStart?.();
      this.dragMode = 'move-prop';
      this.dragPropId = hitProp.id;
      this.dragStartPropPos = { x: hitProp.x, y: hitProp.y };
      this.callbacks.onSelectProp(hitProp.id);
      this.app.canvas.style.cursor = 'move';
      return;
    }

    // 5. Empty stage click: pan camera gently
    this.callbacks.onSelectProp(null);
    this.callbacks.onSelectBone(null);
    this.dragMode = 'pan';
    this.dragStartPan = { x: this.userPanX, y: this.userPanY };
    this.app.canvas.style.cursor = 'grabbing';
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.initialized) return;

    if (this.dragMode === 'none') {
      const local = this.screenToCharLocal(e.clientX, e.clientY);
      if (this.state.controlMode === 'wayang') {
        const hw = this.findWayangHandleAt(local.x, local.y);
        this.hoveredWayang = hw;
        this.hoveredBoneId = null;
        this.app.canvas.style.cursor = hw
          ? 'grab'
          : this.isInsideCharacterBounds(local.x, local.y)
          ? 'move'
          : this.spacePanHeld
          ? 'grab'
          : 'default';
      } else {
        this.hoveredWayang = null;
        const hit = this.state.options.showBones
          ? this.findJointAtPoint(local.x, local.y)
          : null;
        this.hoveredBoneId = hit;
        this.app.canvas.style.cursor = hit
          ? 'pointer'
          : this.isInsideCharacterBounds(local.x, local.y)
          ? 'move'
          : 'default';
      }
      return;
    }

    if (this.dragMode === 'pan') {
      this.userPanX = this.dragStartPan.x + (e.clientX - this.dragStartPointer.x) / this.baseScale;
      this.userPanY = this.dragStartPan.y + (e.clientY - this.dragStartPointer.y) / this.baseScale;
      return;
    }

    if (this.dragMode === 'move-prop' && this.dragPropId) {
      const dx = (e.clientX - this.dragStartPointer.x) / Math.max(0.2, this.viewZoom);
      const dy = (e.clientY - this.dragStartPointer.y) / Math.max(0.2, this.viewZoom);
      this.callbacks.onMoveProp(
        this.dragPropId,
        Math.round(this.dragStartPropPos.x + dx),
        Math.round(this.dragStartPropPos.y + dy),
        false
      );
      return;
    }

    if (this.dragMode === 'move-char') {
      const dx = (e.clientX - this.dragStartPointer.x) / Math.max(0.2, this.viewZoom);
      const dy = (e.clientY - this.dragStartPointer.y) / Math.max(0.2, this.viewZoom);
      const nextX = Math.max(-520, Math.min(520, Math.round(this.dragStartTransform.x + dx)));
      const nextY = Math.max(-240, Math.min(180, Math.round(this.dragStartTransform.y + dy)));

      const nextTransform: RootTransform = {
        ...this.dragStartTransform,
        x: nextX,
        y: nextY,
      };
      this.state = { ...this.state, transform: nextTransform };
      this.callbacks.onTransformChange(nextTransform, false);
      return;
    }

    if (this.dragMode === 'wayang-head') {
      const dx = (e.clientX - this.dragStartPointer.x) / Math.max(0.5, this.viewZoom);
      const deltaDeg = dx * 0.72 * this.smoothedFacing;
      const clamped = Number(
        clampBoneAngle(
          this.state.character.rig.bones,
          'head',
          this.dragStartBoneDeg + deltaDeg
        ).toFixed(1)
      );
      const nextPose = { ...this.state.pose, head: clamped };
      this.state = { ...this.state, pose: nextPose };
      this.callbacks.onPoseChange(nextPose, 'head', false);
      return;
    }

    if (this.dragMode === 'wayang-hand' && this.worldBones) {
      const local = this.screenToCharLocal(e.clientX, e.clientY);
      const flip = this.smoothedFacing * this.smoothedSideCompression;
      const targetX = local.x / (Math.abs(flip) < 0.15 ? 1 : flip);
      const targetY = local.y;

      const isLeft = this.dragWayangSide === 'left';
      const upperId: BoneId = isLeft ? 'leftUpperArm' : 'rightUpperArm';
      const foreId: BoneId = isLeft ? 'leftForearm' : 'rightForearm';
      const handId: BoneId = isLeft ? 'leftHand' : 'rightHand';
      const shoulder = this.worldBones[upperId] ?? DEFAULT_WORLD_BONE;
      const bones = this.state.character.rig.bones;
      const upperBone = bones.find((b) => b.id === upperId);
      const foreBone = bones.find((b) => b.id === foreId);
      const handBone = bones.find((b) => b.id === handId);
      const bodyWb = this.worldBones.body ?? DEFAULT_WORLD_BONE;

      const upperLen = foreBone
        ? Math.hypot(foreBone.restX, foreBone.restY)
        : upperBone?.length ?? 62;
      const foreLen = handBone
        ? Math.hypot(handBone.restX, handBone.restY) + 14
        : (foreBone?.length ?? 54) + 14;
      const upperRestAngleRad = foreBone
        ? Math.atan2(-foreBone.restX, foreBone.restY)
        : 0;
      const foreRestAngleRad = handBone
        ? Math.atan2(-handBone.restX, handBone.restY)
        : 0;

      const ik = solveTwoBoneArmIK(
        shoulder.x,
        shoulder.y,
        targetX,
        targetY,
        upperLen,
        foreLen,
        bodyWb.rotation,
        isLeft ? 1 : -1,
        upperRestAngleRad,
        foreRestAngleRad
      );

      const upperClamped = clampBoneAngle(bones, upperId, ik.upperDeg);
      const foreClamped = clampBoneAngle(bones, foreId, ik.lowerDeg);

      const nextPose = {
        ...this.state.pose,
        [upperId]: Number(upperClamped.toFixed(1)),
        [foreId]: Number(foreClamped.toFixed(1)),
      };
      this.state = { ...this.state, pose: nextPose };
      this.callbacks.onPoseChange(nextPose, upperId, false);
      return;
    }

    if (this.dragMode === 'rotate-bone' && this.dragBoneId && this.worldBones) {
      const bone = this.state.character.rig.bones.find((b) => b.id === this.dragBoneId);
      if (!bone) return;
      const local = this.screenToCharLocal(e.clientX, e.clientY);
      const wb = this.worldBones[bone.id] ?? DEFAULT_WORLD_BONE;
      const flip = this.smoothedFacing * this.smoothedSideCompression;
      const curAngle = Math.atan2(local.y - wb.y, local.x - wb.x * flip);
      let deltaRad = curAngle - this.dragStartPointerAngleRad;
      while (deltaRad > Math.PI) deltaRad -= Math.PI * 2;
      while (deltaRad < -Math.PI) deltaRad += Math.PI * 2;
      const sign = flip >= 0 ? 1 : -1;
      const deltaDeg = (deltaRad * 180) / Math.PI * sign;
      const clamped = Number(
        clampBoneAngle(
          this.state.character.rig.bones,
          bone.id,
          this.dragStartBoneDeg + deltaDeg
        ).toFixed(1)
      );
      const nextPose = { ...this.state.pose, [bone.id]: clamped };
      this.state = { ...this.state, pose: nextPose };
      this.callbacks.onPoseChange(nextPose, bone.id, false);
    }
  };

  private handlePointerUp = (): void => {
    if (this.dragMode === 'move-char') {
      this.callbacks.onTransformChange({ ...this.state.transform }, true, true);
    } else if (this.dragMode === 'wayang-head') {
      this.callbacks.onPoseChange({ ...this.state.pose }, 'head', true, true);
    } else if (this.dragMode === 'wayang-hand') {
      const id = this.dragWayangSide === 'left' ? 'leftUpperArm' : 'rightUpperArm';
      this.callbacks.onPoseChange({ ...this.state.pose }, id, true, true);
    } else if (this.dragMode === 'rotate-bone' && this.dragBoneId) {
      this.callbacks.onPoseChange({ ...this.state.pose }, this.dragBoneId, true, true);
    } else if (this.dragMode === 'move-prop' && this.dragPropId) {
      const p = this.state.props.find((item) => item.id === this.dragPropId);
      if (p) this.callbacks.onMoveProp(p.id, p.x, p.y, true, true);
    }
    this.dragMode = 'none';
    this.dragBoneId = null;
    this.dragPropId = null;
    if (this.initialized) {
      this.app.canvas.style.cursor = 'default';
    }
  };

  private handleWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    this.setZoom(this.userZoomOffset * factor);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (
      e.code === 'Space' &&
      !(e.target instanceof HTMLInputElement) &&
      !(e.target instanceof HTMLTextAreaElement)
    ) {
      this.spacePanHeld = true;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'Space') this.spacePanHeld = false;
  };

  private updateSpeechBubble(headWorldX: number, headWorldY: number, scale: number): void {
    const text = this.state.speechText.trim();
    if (!this.state.showSpeechBubble || !text || !this.speechBubbleText) {
      this.speechBubbleLayer.visible = false;
      return;
    }

    this.speechBubbleLayer.visible = true;
    this.speechBubbleText.text = text;
    this.speechBubbleText.anchor.set(0.5);

    const padX = 18;
    const padY = 12;
    const bw = Math.max(84, this.speechBubbleText.width + padX * 2);
    const bh = Math.max(44, this.speechBubbleText.height + padY * 2);

    this.speechBubbleBg.clear();
    // 2.5D soft floating drop shadow behind comic speech bubble
    this.speechBubbleBg
      .roundRect(-bw / 2 + 5, -bh / 2 + 7, bw, bh, 16)
      .fill({ color: 0x0b0e14, alpha: 0.22 });
    this.speechBubbleBg
      .roundRect(-bw / 2, -bh / 2, bw, bh, 16)
      .fill(0xffffff)
      .stroke({ color: 0x171a21, width: 3 });

    // Little comic tail pointing down to character's head
    const tailDir = this.smoothedFacing >= 0 ? -1 : 1;
    this.speechBubbleBg
      .moveTo(tailDir * 14, bh / 2 - 2)
      .lineTo(tailDir * 24, bh / 2 + 16)
      .lineTo(tailDir * 32, bh / 2 - 2)
      .closePath()
      .fill(0xffffff)
      .stroke({ color: 0x171a21, width: 3 });
    // Cover tail seam
    this.speechBubbleBg
      .rect(Math.min(tailDir * 14, tailDir * 32), bh / 2 - 5, 19, 6)
      .fill(0xffffff);

    const bubbleX = headWorldX + this.smoothedFacing * 72 * scale;
    const bubbleY = headWorldY - 122 * scale - bh * 0.45;
    this.speechBubbleLayer.position.set(this.clampBubbleX(bubbleX, bw / 2), bubbleY);
    this.speechBubbleLayer.scale.set(
      this.state.cameraView === 'face' ? 0.62 : 0.92
    );
  }

  private onTick = (): void => {
    if (this.destroyed || !this.initialized) return;
    const dt = Math.min(0.05, this.app.ticker.deltaMS / 1000);
    this.elapsedTime += dt;

    let activeExpression = this.state.expression;
    let activeMovement = this.state.movement;
    let activeCamera = this.state.cameraView;
    let targetFacing = this.state.facing;
    let targetPose = this.state.pose;
    let baseTransform = this.state.transform;

    // Advance playhead during playback
    if (this.state.isPlaying) {
      let nextTime = this.state.playheadTime + dt;
      let wrapped = false;
      if (nextTime >= this.state.timeline.duration) {
        if (this.state.timeline.loop) {
          nextTime = nextTime % Math.max(0.1, this.state.timeline.duration);
          wrapped = true;
        } else {
          nextTime = this.state.timeline.duration;
        }
      }
      this.state = { ...this.state, playheadTime: nextTime };

      if (this.elapsedTime - this.lastTickEmit > 0.04) {
        this.lastTickEmit = this.elapsedTime;
        this.callbacks.onTimeTick(nextTime, wrapped);
      }
    }

    // Apply timeline keyframes only during playback or scrubbing (never during live recording or manual posing!)
    if (
      !this.state.isRecording &&
      this.state.timeline.keyframes.length > 0 &&
      this.dragMode === 'none' &&
      (this.state.isPlaying || this.timelinePreviewActive)
    ) {
      const sampled = evaluateTimeline(
        this.state.timeline,
        this.state.playheadTime,
        this.state.activeActorId,
        true
      );
      if (sampled.root) baseTransform = sampled.root;
      if (Object.keys(sampled.pose).length > 0) {
        targetPose = { ...targetPose, ...sampled.pose };
      }
      if (sampled.expression) activeExpression = sampled.expression;
      if (sampled.movement) activeMovement = sampled.movement;
      if (sampled.cameraView) activeCamera = sampled.cameraView;
      if (sampled.facing) targetFacing = sampled.facing;
    }

    // Smooth facing flip & subtle side-profile perspective
    this.smoothedFacing = dampValue(this.smoothedFacing, targetFacing, 12, dt);
    const targetSideComp =
      activeCamera === 'side' && !this.state.character.sideImageDataUrl ? 0.82 : 1;
    this.smoothedSideCompression = dampValue(
      this.smoothedSideCompression,
      targetSideComp,
      10,
      dt
    );

    // Feed horizontal movement into automatic Wayang walking legs for ALL input methods
    // (mouse drag, on-screen buttons, and keyboard WASD/Arrow keys!)
    const moveDeltaX = baseTransform.x - this.lastObservedCharX;
    this.lastObservedCharX = baseTransform.x;
    if (Math.abs(moveDeltaX) > 0.25 && Math.abs(moveDeltaX) < 120) {
      this.autoWalkPhase += moveDeltaX * 0.085;
      this.autoWalkEnergy = Math.min(1, this.autoWalkEnergy + Math.abs(moveDeltaX) * 0.09);
    }
    const moveDeltaY = baseTransform.y - this.lastObservedCharY;
    this.lastObservedCharY = baseTransform.y;
    if (moveDeltaY < -0.5 || baseTransform.y < -12) {
      const lift = Math.max(0, Math.min(1, (-10 - baseTransform.y) / 90));
      this.verticalLiftEnergy = dampValue(this.verticalLiftEnergy, lift, 12, dt);
    } else {
      this.verticalLiftEnergy = dampValue(this.verticalLiftEnergy, 0, 8, dt);
    }

    // Decay Wayang auto-walk energy when stopping
    this.autoWalkEnergy = dampValue(this.autoWalkEnergy, 0, 5.5, dt);

    // Procedural movement cycle
    if (activeMovement !== 'stop') {
      this.motionPhase += dt * this.state.movementSpeed;
    }
    const motion = evaluateMovement(activeMovement, this.motionPhase);
    // Keep manually posed arms steady instead of fighting idle/breathing sway
    if (activeMovement === 'idle') {
      if (Math.abs(targetPose.leftUpperArm) > 10 || Math.abs(targetPose.leftForearm) > 10) {
        motion.poseOffset.leftUpperArm = 0;
        motion.poseOffset.leftForearm = 0;
        motion.poseOffset.leftHand = 0;
      }
      if (Math.abs(targetPose.rightUpperArm) > 10 || Math.abs(targetPose.rightForearm) > 10) {
        motion.poseOffset.rightUpperArm = 0;
        motion.poseOffset.rightForearm = 0;
        motion.poseOffset.rightHand = 0;
      }
    }
    const combinedTarget = combinePoses(targetPose, motion.poseOffset);

    // Wayang automatic walking legs when moving via mouse, buttons, or keyboard!
    if (this.autoWalkEnergy > 0.04) {
      const sw = Math.sin(this.autoWalkPhase) * this.autoWalkEnergy;
      combinedTarget.leftThigh += sw * 30;
      combinedTarget.rightThigh -= sw * 30;
      combinedTarget.leftShin += Math.max(0, -Math.cos(this.autoWalkPhase)) * 22 * this.autoWalkEnergy;
      combinedTarget.rightShin += Math.max(0, Math.cos(this.autoWalkPhase)) * 22 * this.autoWalkEnergy;
    }
    // If lifted above normal floor line (y < -10), automatically tuck knees for joyful jump!
    if (this.verticalLiftEnergy > 0.04) {
      const lift = this.verticalLiftEnergy;
      combinedTarget.leftThigh -= lift * 24;
      combinedTarget.leftShin += lift * 38;
      combinedTarget.rightThigh += lift * 16;
      combinedTarget.rightShin += lift * 28;
    }

    // Subtle side-view head turn hint
    if (activeCamera === 'side' && !this.state.character.sideImageDataUrl) {
      combinedTarget.body += 4;
      combinedTarget.head += 6;
    }

    const lambda =
      this.dragMode === 'rotate-bone' ||
      this.dragMode === 'wayang-hand' ||
      this.dragMode === 'wayang-head'
        ? 26
        : 13;
    this.smoothedPose = dampPose(this.smoothedPose, combinedTarget, lambda, dt);

    const charPosX = baseTransform.x + motion.rootOffsetX;
    const charPosY = baseTransform.y + motion.rootOffsetY;
    this.characterRoot.position.set(charPosX, charPosY);
    this.characterRoot.rotation = degToRad(baseTransform.rotation + motion.rootTiltDeg);
    this.characterRoot.scale.set(
      baseTransform.scale * motion.squashX,
      baseTransform.scale * motion.squashY
    );

    // Smooth horizontal facing flip + optional side squeeze ONLY on visual layer
    this.characterVisualFlip.scale.set(
      this.smoothedFacing * this.smoothedSideCompression,
      1
    );

    // Solve FK
    const bones = this.state.character.rig.bones;
    const wbMap = solveForwardKinematics(bones, this.smoothedPose);
    this.worldBones = wbMap;

    // Update Director Camera smoothly (Front / Side / Face Close-up)
    const headWb = wbMap.head ?? DEFAULT_WORLD_BONE;
    const headWorldX = charPosX + headWb.x * baseTransform.scale * this.smoothedFacing;
    const headWorldY = charPosY + (headWb.y - 52) * baseTransform.scale;

    let targetCamZoom = 1 * this.userZoomOffset;
    let targetCamX = this.userPanX;
    let targetCamY = this.userPanY;

    if (activeCamera === 'side') {
      targetCamZoom = 1.24 * this.userZoomOffset;
      targetCamX = -charPosX * targetCamZoom * 0.45 + this.userPanX;
      targetCamY = 22 + this.userPanY;
    } else if (activeCamera === 'face') {
      targetCamZoom = 2.28 * this.userZoomOffset;
      targetCamX = -headWorldX * targetCamZoom + this.userPanX;
      targetCamY = -(headWorldY + 12) * targetCamZoom + this.userPanY;
    }

    // Jauhkan kamera secukupnya agar semua tokoh masuk bingkai (penting di 9:16)
    let fit = 1;
    if (activeCamera !== 'face') {
      const spread = Math.max(
        Math.abs(charPosX),
        ...(this.state.extraActors ?? []).map((a) => Math.abs(a.transform.x))
      );
      fit = Math.max(0.6, Math.min(1, this.designW / 2 / (spread + 100)));
      targetCamZoom *= fit;
      targetCamX *= fit;
    }

    // Freeze automatic camera follow while actively dragging the character so the cursor stays 1:1
    if (this.dragMode !== 'move-char') {
      this.camZoom = dampValue(this.camZoom, targetCamZoom, 7.5, dt);
      this.camX = dampValue(this.camX, targetCamX, 7.5, dt);
      this.camY = dampValue(this.camY, targetCamY, 7.5, dt);
    }

    if (this.state.stageEmpty) {
      this.characterRoot.visible = false;
      this.characterShadow.visible = false;
      this.speechBubbleLayer.visible = false;
      this.characterShadow.clear();
      this.camZoom = dampValue(this.camZoom, this.userZoomOffset, 7.5, dt);
      this.camX = dampValue(this.camX, this.userPanX, 7.5, dt);
      this.camY = dampValue(this.camY, this.userPanY, 7.5, dt);
      this.cameraContainer.position.set(
        this.viewportW * 0.5 + this.camX * this.baseScale,
        this.viewportH * 0.58 + this.camY * this.baseScale
      );
      this.cameraContainer.scale.set(this.viewZoom);
      this.bgSpriteLayer.scale.set(1);
      const emptyParallaxX = Math.max(-110, Math.min(110, -this.camX * 0.14));
      const emptyParallaxY = Math.max(-42, Math.min(42, -this.camY * 0.07));
      this.bgGraphics.position.set(emptyParallaxX, emptyParallaxY);
      this.bgSpriteLayer.position.set(emptyParallaxX * 0.65, emptyParallaxY * 0.65);
      this.updateProps25DShadows();
      this.drawOverlayControls(wbMap);
      this.updateSubtitleOverlay();
      return;
    }

    this.characterRoot.visible = true;
    this.characterShadow.visible = true;

    this.cameraContainer.position.set(
      this.viewportW * 0.5 + this.camX * this.baseScale,
      this.viewportH * 0.58 + this.camY * this.baseScale
    );
    this.cameraContainer.scale.set(this.viewZoom);
    this.bgSpriteLayer.scale.set(1 / Math.min(1, fit));

    // Gentle 2.5D parallax shift so backgrounds glide behind foreground characters
    const parallaxX = Math.max(-110, Math.min(110, -this.camX * 0.14 - charPosX * 0.08));
    const parallaxY = Math.max(-42, Math.min(42, -this.camY * 0.07));
    this.bgGraphics.position.set(parallaxX, parallaxY);
    this.bgSpriteLayer.position.set(parallaxX * 0.65, parallaxY * 0.65);

    // Multi-layer 2.5D grounded contact shadow + subtle active ring when multiple characters are on stage
    const shadowScale = Math.max(
      0.45,
      1 - Math.abs(Math.min(0, charPosY - 24)) / 240
    );
    this.characterShadow.clear();
    this.draw25DContactShadow(
      this.characterShadow,
      charPosX,
      192,
      72 * baseTransform.scale * shadowScale * this.smoothedSideCompression,
      13 * baseTransform.scale * shadowScale,
      shadowScale
    );
    if (
      !this.captureCanvas &&
      (this.state.extraActors?.length ?? 0) > 0 &&
      this.state.characterSelected
    ) {
      this.characterShadow
        .ellipse(
          charPosX,
          192,
          78 * baseTransform.scale * shadowScale,
          17 * baseTransform.scale * shadowScale
        )
        .stroke({ color: 0xe5a035, width: 3, alpha: 0.9 });
    }

    // Apply FK transforms to PixiJS bone containers
    if (this.state.character.sourceType !== 'flat-png') {
      for (const bone of bones) {
        const container = this.partContainers.get(bone.id);
        const wb = wbMap[bone.id];
        if (!container || !wb) continue;
        container.position.set(wb.x, wb.y);
        container.rotation = wb.rotation;
      }
      if (
        this.state.character.sourceType === 'starter-vector-rig' ||
        this.state.character.rig.faceOverlay.enabled
      ) {
        drawBuiltinFaceOverlay(
          this.faceOverlayGraphics,
          activeExpression,
          this.elapsedTime,
          this.state.character.id,
          this.state.character.rig.id,
          this.state.isTalking
        );
      }
    }

    // Update Speech Bubble tracking live head position
    this.updateSpeechBubble(headWorldX, headWorldY, baseTransform.scale);

    // Update all secondary (non-active) actors on the same stage
    this.updateExtraActors(dt);

    // Follow attached vehicles, seats, and handheld props smoothly every frame
    this.updateAttachedProps(charPosX, charPosY, baseTransform.scale, wbMap);

    // Update 2.5D contact shadows under grounded props & moving vehicles
    this.updateProps25DShadows();

    // Draw controls overlay (Wayang rods & 4 big handles OR 14 detail bones)
    this.drawOverlayControls(wbMap);

    // Update subtitle overlay (live & exported video)
    this.updateSubtitleOverlay();
  };

  private updateAttachedProps(
    activeX: number,
    activeY: number,
    activeScale: number,
    activeWb: Record<BoneId, WorldBoneTransform>
  ): void {
    const floorY = 192;
    for (const prop of this.state.props) {
      if (!prop.attachedToActorId || !prop.attachMode) continue;
      const entry = this.propContainers.get(prop.id);
      if (!entry) continue;

      let ax = 0;
      let ay = 0;
      let aScale = 1;
      let aFacing = 1;
      let wb: Record<BoneId, WorldBoneTransform> | null = null;
      let isMoving = false;

      if (prop.attachedToActorId === this.state.activeActorId) {
        ax = activeX;
        ay = activeY;
        aScale = activeScale;
        aFacing = this.smoothedFacing >= 0 ? 1 : -1;
        wb = activeWb;
        isMoving = this.autoWalkEnergy > 0.08;
      } else {
        const extra = this.extraActorVisuals.get(prop.attachedToActorId);
        if (!extra) continue;
        ax = extra.root.position.x;
        ay = extra.root.position.y;
        aScale = Math.max(0.2, extra.root.scale.y);
        aFacing = extra.smoothedFacing >= 0 ? 1 : -1;
        wb = extra.worldBones;
        isMoving = extra.autoWalkEnergy > 0.08;
      }

      const meta = getBuiltinPropMeta(prop.builtinId);
      const safeScale = Number.isFinite(prop.scale) && prop.scale > 0.05 ? prop.scale : 1;
      const signX = aFacing * (prop.flipX ? -1 : 1);

      if (prop.attachMode === 'ride' || prop.attachMode === 'sit') {
        const seatX = meta?.seatOffset?.x ?? 0;
        const groundOff = meta?.groundOffsetY ?? 40;
        const bounce =
          prop.attachMode === 'ride' && isMoving ? Math.sin(this.elapsedTime * 34) * 1.8 : 0;
        entry.container.position.set(
          ax - seatX * safeScale * aFacing,
          floorY - groundOff * safeScale + bounce
        );
        entry.container.scale.set(safeScale * signX, safeScale);
        entry.container.rotation = degToRad(Number.isFinite(prop.rotation) ? prop.rotation : 0);
      } else if (prop.attachMode === 'hold' && wb) {
        const hand = wb.rightHand ?? wb.leftHand ?? DEFAULT_WORLD_BONE;
        const hx = ax + hand.x * aScale * aFacing;
        const hy = ay + hand.y * aScale;
        const offX = meta?.holdOffset?.x ?? 4;
        const offY = meta?.holdOffset?.y ?? -8;
        const baseRot = degToRad(meta?.holdOffset?.rotDeg ?? 0);
        entry.container.position.set(hx + offX * aScale * aFacing, hy + offY * aScale);
        entry.container.scale.set(safeScale * signX, safeScale);
        entry.container.rotation =
          (hand.rotation * 0.6 + baseRot + degToRad(prop.rotation || 0)) * aFacing;
      }

      // Keep banner/spanduk text readable left-to-right even when character faces left
      const flipText = entry.container.scale.x < 0 ? -1 : 1;
      for (const child of entry.container.children) {
        if (child instanceof Container) {
          for (const nested of child.children) {
            if (nested.label === 'prop-text') {
              nested.scale.x = flipText;
            }
          }
        }
      }
    }
  }

  private updateSubtitleOverlay(): void {
    const text = this.state.activeSubtitle?.trim();
    if (!text || !this.subtitleText) {
      this.subtitleLayer.visible = false;
      return;
    }
    const scale = this.baseScale;
    const isPortrait = this.viewportH > this.viewportW;
    const maxWrap = Math.max(280, this.designW - (isPortrait ? 56 : 140));
    this.subtitleText.style.wordWrapWidth = maxWrap;
    this.subtitleText.style.fontSize = isPortrait ? 20 : 22;
    this.subtitleText.style.lineHeight = isPortrait ? 26 : 28;
    this.subtitleText.text = text;

    const padX = 18;
    const padY = 9;
    const tw = Math.max(40, this.subtitleText.width);
    const th = Math.max(24, this.subtitleText.height);
    this.subtitleBg.clear();
    this.subtitleBg
      .roundRect(-tw / 2 - padX, -th / 2 - padY, tw + padX * 2, th + padY * 2, 10)
      .fill({ color: 0x0b0e14, alpha: 0.78 })
      .stroke({ color: 0xffffff, width: 1, alpha: 0.14 });

    const bottomMargin = (isPortrait ? 72 : 34) * scale;
    const boxHalfH = (th / 2 + padY) * scale;
    this.subtitleLayer.scale.set(scale);
    this.subtitleLayer.position.set(
      this.viewportW * 0.5,
      Math.max(boxHalfH + 12, this.viewportH - bottomMargin - boxHalfH)
    );
    this.subtitleLayer.visible = true;
  }

  private updateExtraActors(dt: number): void {
    const actors = this.state.extraActors ?? [];
    if (actors.length === 0) return;
    const charById = new Map(this.state.characters.map((c) => [c.id, c]));
    const useTimeline =
      !this.state.isRecording &&
      this.state.timeline.keyframes.length > 0 &&
      (this.state.isPlaying || this.timelinePreviewActive);
    for (const actor of actors) {
      const entry = this.extraActorVisuals.get(actor.instanceId);
      const char = charById.get(actor.characterId);
      if (!entry || !char) continue;

      let actorTransform = actor.transform;
      let actorPose = actor.pose;
      let actorExpression = actor.expression;
      let actorMovement = actor.movement;
      let actorFacing = actor.facing;

      if (useTimeline) {
        const sampled = evaluateTimeline(
          this.state.timeline,
          this.state.playheadTime,
          actor.instanceId,
          false
        );
        if (sampled.root) actorTransform = sampled.root;
        if (Object.keys(sampled.pose).length > 0) {
          actorPose = { ...actorPose, ...sampled.pose };
        }
        if (sampled.expression) actorExpression = sampled.expression;
        if (sampled.movement) actorMovement = sampled.movement;
        if (sampled.facing) actorFacing = sampled.facing;
      }

      entry.smoothedFacing = dampValue(entry.smoothedFacing, actorFacing, 12, dt);

      const moveDx = actorTransform.x - entry.lastObservedX;
      entry.lastObservedX = actorTransform.x;
      if (Math.abs(moveDx) > 0.25 && Math.abs(moveDx) < 120) {
        entry.autoWalkPhase += moveDx * 0.085;
        entry.autoWalkEnergy = Math.min(1, entry.autoWalkEnergy + Math.abs(moveDx) * 0.09);
      }
      entry.autoWalkEnergy = dampValue(entry.autoWalkEnergy, 0, 5.5, dt);

      if (actorMovement !== 'stop') {
        entry.motionPhase += dt * actor.movementSpeed;
      }
      const motion = evaluateMovement(actorMovement, entry.motionPhase);
      const targetPose = combinePoses(actorPose, motion.poseOffset);
      if (entry.autoWalkEnergy > 0.04) {
        const sw = Math.sin(entry.autoWalkPhase) * entry.autoWalkEnergy;
        targetPose.leftThigh += sw * 28;
        targetPose.rightThigh -= sw * 28;
      }
      entry.smoothedPose = dampPose(entry.smoothedPose, targetPose, 12, dt);

      const ax = actorTransform.x + motion.rootOffsetX;
      const ay = actorTransform.y + motion.rootOffsetY;
      entry.root.position.set(ax, ay);
      entry.root.rotation = degToRad(actorTransform.rotation + motion.rootTiltDeg);
      entry.root.scale.set(
        actorTransform.scale * motion.squashX,
        actorTransform.scale * motion.squashY
      );
      entry.visualFlip.scale.set(entry.smoothedFacing, 1);

      const sScale = Math.max(0.45, 1 - Math.abs(Math.min(0, ay - 24)) / 240);
      entry.shadow.clear();
      this.draw25DContactShadow(
        entry.shadow,
        ax,
        192,
        68 * actorTransform.scale * sScale,
        12 * actorTransform.scale * sScale,
        sScale
      );

      const wbMap = solveForwardKinematics(char.rig.bones, entry.smoothedPose);
      entry.worldBones = wbMap;

      if (char.sourceType !== 'flat-png') {
        for (const bone of char.rig.bones) {
          const c = entry.partContainers.get(bone.id);
          const wb = wbMap[bone.id];
          if (!c || !wb) continue;
          c.position.set(wb.x, wb.y);
          c.rotation = wb.rotation;
        }
        if (char.sourceType === 'starter-vector-rig' || char.rig.faceOverlay.enabled) {
          drawBuiltinFaceOverlay(
            entry.faceOverlayGraphics,
            actorExpression,
            this.elapsedTime,
            char.id,
            char.rig.id,
            actor.isTalking
          );
        }
      }

      const txt = actor.speechText.trim();
      if (!actor.showSpeechBubble || !txt) {
        entry.speechLayer.visible = false;
      } else {
        const headWb = wbMap.head ?? DEFAULT_WORLD_BONE;
        const hwx = ax + headWb.x * actor.transform.scale * entry.smoothedFacing;
        const hwy = ay + (headWb.y - 52) * actor.transform.scale;
        entry.speechLayer.visible = true;
        entry.speechText.text = txt;
        entry.speechText.anchor.set(0.5);
        const bw = Math.max(76, entry.speechText.width + 30);
        const bh = Math.max(40, entry.speechText.height + 20);
        entry.speechBg.clear();
        entry.speechBg
          .roundRect(-bw / 2 + 4, -bh / 2 + 6, bw, bh, 14)
          .fill({ color: 0x0b0e14, alpha: 0.2 });
        entry.speechBg
          .roundRect(-bw / 2, -bh / 2, bw, bh, 14)
          .fill(0xffffff)
          .stroke({ color: 0x171a21, width: 2.5 });
        entry.speechLayer.position.set(
          this.clampBubbleX(hwx + entry.smoothedFacing * 64 * actor.transform.scale, bw / 2),
          hwy - 115 * actor.transform.scale - bh * 0.45
        );
        entry.speechLayer.scale.set(0.86);
      }
    }
  }

  private drawOverlayControls(wbMap: Record<BoneId, WorldBoneTransform>): void {
    this.selectionBox.clear();
    this.boneOverlay.clear();
    this.wayangRodsGraphics.clear();

    for (const id of BONE_IDS) {
      this.handleGraphics.get(id)?.clear();
    }
    for (const wg of this.wayangHandleGraphics.values()) {
      wg.clear();
    }
    if (this.wayangLabel) this.wayangLabel.visible = false;
    if (this.state.stageEmpty) return;

    const char = this.state.character;
    if (char.sourceType === 'flat-png') {
      if (this.state.characterSelected && this.state.options.showSelectionBox) {
        this.selectionBox
          .roundRect(-135, -275, 270, 430, 8)
          .stroke({ color: 0x4a90d9, width: 1.5 / this.viewZoom, alpha: 0.72 });
      }
      return;
    }

    const useCustomSide =
      this.state.cameraView === 'side' && Boolean(char.sideImageDataUrl);
    if (useCustomSide) return;

    // In Wayang mode, hide heavy bone overlays and draw 4 friendly Dalang handles + wooden rods!
    if (this.state.controlMode === 'wayang') {
      if (!this.state.options.showBones && !this.state.characterSelected) return;
      const handles = this.getWayangHandles(wbMap);

      // Subtle slender puppet rods ("tuding") extending below body & hands
      if (this.state.options.showWayangRods && this.state.cameraView !== 'face') {
        for (const rid of ['leftHand', 'rightHand', 'body'] as WayangHandleId[]) {
          const p = handles[rid];
          this.wayangRodsGraphics
            .moveTo(p.x, p.y)
            .lineTo(p.x, p.y + (rid === 'body' ? 225 : 175))
            .stroke({
              color: 0x6b4b2d,
              width: rid === 'body' ? 4 / Math.max(0.7, this.viewZoom) : 2.5 / Math.max(0.7, this.viewZoom),
              alpha: 0.55,
            });
        }
      }

      // 4 crisp interactive handles
      const colors: Record<WayangHandleId, number> = {
        body: 0x4a90d9,
        head: 0xe5a035,
        leftHand: 0xe5a035,
        rightHand: 0xe5a035,
      };

      for (const id of ['body', 'head', 'leftHand', 'rightHand'] as WayangHandleId[]) {
        if (this.state.cameraView === 'face' && id !== 'head') continue;
        const p = handles[id];
        const wg = this.wayangHandleGraphics.get(id);
        if (!wg) continue;
        const isHovered = this.hoveredWayang === id;
        const isActive =
          (id === 'body' && this.dragMode === 'move-char') ||
          (id === 'head' && this.dragMode === 'wayang-head') ||
          (id === 'leftHand' && this.dragMode === 'wayang-hand' && this.dragWayangSide === 'left') ||
          (id === 'rightHand' && this.dragMode === 'wayang-hand' && this.dragWayangSide === 'right');

        const baseR = id === 'body' ? 16 : 14;
        const r = (isActive || isHovered ? baseR + 3 : baseR) / Math.max(0.75, Math.min(1.6, this.viewZoom));

        wg.circle(p.x, p.y, r + 4 / Math.max(0.75, this.viewZoom)).fill({
          color: colors[id],
          alpha: isActive || isHovered ? 0.34 : 0.14,
        });
        wg.circle(p.x, p.y, r)
          .fill({ color: isActive ? colors[id] : 0x181b21, alpha: isActive ? 0.95 : 0.72 })
          .stroke({
            color: isActive ? 0xffffff : colors[id],
            width: 2.5 / Math.max(0.75, this.viewZoom),
          });

        // Inner center dot for crisp tactile look
        wg.circle(p.x, p.y, 2.8 / Math.max(0.75, this.viewZoom)).fill(0xffffff);

        if ((isHovered || isActive) && this.wayangLabel) {
          this.wayangLabel.visible = true;
          this.wayangLabel.text = p.label;
          this.wayangLabel.position.set(p.x + r + 8, p.y - 8);
          this.wayangLabel.scale.set(1 / Math.max(0.75, Math.min(1.5, this.viewZoom)));
        }
      }
      return;
    }

    // Detail 14-bone mode
    const f = this.smoothedFacing * this.smoothedSideCompression;
    for (const bone of char.rig.bones) {
      if (!bone.visible || !bone.parentId) continue;
      const pWb = wbMap[bone.parentId];
      const cWb = wbMap[bone.id];
      if (!pWb || !cWb) continue;
      this.boneOverlay
        .moveTo(pWb.x * f, pWb.y)
        .lineTo(cWb.x * f, cWb.y)
        .stroke({ color: 0xe6e9ef, width: 2 / Math.max(0.6, this.viewZoom), alpha: 0.65 });
    }
    for (const bone of char.rig.bones) {
      const hg = this.handleGraphics.get(bone.id);
      const wb = wbMap[bone.id];
      if (!hg || !wb || !bone.visible) continue;
      const isSelected = this.state.selectedBoneId === bone.id;
      const isHovered = this.hoveredBoneId === bone.id;
      const r = (isSelected ? 8.5 : isHovered ? 7.8 : 6.2) / Math.max(0.65, Math.min(1.6, this.viewZoom));
      hg.circle(wb.x * f, wb.y, r)
        .fill(isSelected ? 0xe5a035 : isHovered ? 0xf3c26b : 0x181b21)
        .stroke({ color: isSelected ? 0xffffff : 0xe5a035, width: 2 / Math.max(0.7, this.viewZoom) });
    }
  }
}
