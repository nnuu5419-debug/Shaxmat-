import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Chess, Square } from 'chess.js';
import {
  BoardArrow,
  BoardTheme,
  CameraPreset,
  Language,
  PieceSide,
  PieceType,
} from '@/src/types/chess';
import { TRANSLATIONS } from '@/src/i18n/translations';
import { ChevronDown, ChevronUp, RotateCw } from 'lucide-react';

interface Board3DProps {
  fen: string;
  orientation: 'white' | 'black';
  theme: BoardTheme;
  cameraPreset: CameraPreset;
  onCameraPresetChange?: (preset: CameraPreset) => void;
  lastMove?: { from: string; to: string } | null;
  arrows?: BoardArrow[];
  showArrows?: boolean;
  interactive?: boolean;
  lang?: Language;
  onMove?: (from: string, to: string, promotion?: string) => boolean;
  onFallbackTo2D?: () => void;
  className?: string;
}

const SQ = 1.0;
const BOARD_TOP_Y = 0.22;
const PIECE_BASE_Y = BOARD_TOP_Y + 0.002;

function sqToWorld(sq: string): { x: number; z: number } {
  const file = sq.charCodeAt(0) - 97;
  const rank = Number(sq[1]) - 1;
  return {
    x: (file - 3.5) * SQ,
    z: (3.5 - rank) * SQ,
  };
}

function worldToSq(x: number, z: number): string | null {
  const file = Math.round(x / SQ + 3.5);
  const rank = Math.round(3.5 - z / SQ);
  if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
  return `${String.fromCharCode(97 + file)}${rank + 1}`;
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/** Generate procedural wood/marble/obsidian board square texture */
function createSquareTexture(
  kind: 'light' | 'dark',
  theme: BoardTheme,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const palettes: Record<BoardTheme, { l: [string, string]; d: [string, string] }> = {
    walnut: { l: ['#DFC8A6', '#CDB089'], d: ['#5E402B', '#4A3120'] },
    marble: { l: ['#E3DED6', '#CEC7BC'], d: ['#3B4048', '#2A2E35'] },
    obsidian: { l: ['#4A505A', '#3B4049'], d: ['#1B1E24', '#13161B'] },
  };
  const [c1, c2] = kind === 'light' ? palettes[theme].l : palettes[theme].d;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  if (theme === 'walnut') {
    for (let i = 0; i < 42; i++) {
      const y = (i / 42) * 256 + Math.sin(i * 1.9) * 3;
      ctx.strokeStyle =
        kind === 'light' ? 'rgba(92,62,38,0.08)' : 'rgba(20,12,8,0.16)';
      ctx.lineWidth = 1.5 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(85, y + Math.sin(i) * 5, 170, y - Math.cos(i) * 5, 256, y);
      ctx.stroke();
    }
  } else if (theme === 'marble') {
    for (let i = 0; i < 16; i++) {
      ctx.strokeStyle =
        kind === 'light' ? 'rgba(90,92,98,0.10)' : 'rgba(220,210,190,0.10)';
      ctx.lineWidth = 1.2 + (i % 2);
      ctx.beginPath();
      const startX = (i * 37) % 256;
      ctx.moveTo(startX, 0);
      ctx.bezierCurveTo(
        startX + 40,
        80,
        startX - 30,
        170,
        (startX + 75) % 256,
        256,
      );
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    for (let i = 0; i < 20; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 14, 0);
      ctx.lineTo(i * 14 + 30, 256);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Generate subtle radial contact shadow plane */
function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 30, 128, 128, 126);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.34)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Build composite multi-part Staunton 3D chess piece with bottom-center pivot (y = 0).
 */
function buildStauntonPiece(
  type: PieceType,
  bodyMat: THREE.Material,
  feltMat: THREE.Material,
  trimMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();

  // Felt base pad (bottom-center grounded at y = 0)
  const feltGeo = new THREE.CylinderGeometry(0.32, 0.34, 0.024, 24);
  const felt = new THREE.Mesh(feltGeo, feltMat);
  felt.position.y = 0.012;
  felt.castShadow = false;
  felt.receiveShadow = true;
  group.add(felt);

  const addLathe = (pts: Array<[number, number]>, segs = 28) => {
    const vecs = pts.map(([r, y]) => new THREE.Vector2(r, y));
    const geo = new THREE.LatheGeometry(vecs, segs);
    const mesh = new THREE.Mesh(geo, bodyMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Brushed brass accent collar ring for luxury club finish
  const addCollar = (y: number, radius: number) => {
    const ringGeo = new THREE.TorusGeometry(radius, 0.014, 8, 28);
    const ring = new THREE.Mesh(ringGeo, trimMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    group.add(ring);
  };

  if (type === 'p') {
    addLathe([
      [0.31, 0.02],
      [0.31, 0.08],
      [0.24, 0.14],
      [0.19, 0.24],
      [0.13, 0.44],
      [0.16, 0.48],
      [0.11, 0.54],
      [0.08, 0.58],
    ]);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 24, 18), bodyMat);
    head.position.y = 0.69;
    head.castShadow = true;
    head.receiveShadow = true;
    group.add(head);
    addCollar(0.48, 0.158);
  } else if (type === 'r') {
    addLathe([
      [0.33, 0.02],
      [0.33, 0.09],
      [0.26, 0.17],
      [0.22, 0.34],
      [0.20, 0.64],
      [0.28, 0.72],
      [0.28, 0.85],
      [0.22, 0.85],
      [0.22, 0.79],
      [0, 0.79],
    ]);
    addCollar(0.17, 0.258);
    addCollar(0.71, 0.265);
    // 6 carved castle battlements
    const toothGeo = new THREE.BoxGeometry(0.11, 0.11, 0.09);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tooth = new THREE.Mesh(toothGeo, bodyMat);
      tooth.position.set(Math.cos(a) * 0.23, 0.90, Math.sin(a) * 0.23);
      tooth.rotation.y = -a + Math.PI / 2;
      tooth.castShadow = true;
      group.add(tooth);
    }
  } else if (type === 'n') {
    // Turned plinth base
    addLathe([
      [0.33, 0.02],
      [0.33, 0.09],
      [0.26, 0.16],
      [0.22, 0.24],
      [0, 0.24],
    ]);
    addCollar(0.16, 0.258);
    // Sculpted beveled horse silhouette extruded cleanly
    const shape = new THREE.Shape();
    shape.moveTo(-0.18, 0.22);
    shape.lineTo(0.18, 0.22);
    shape.quadraticCurveTo(0.24, 0.56, 0.12, 0.86);
    shape.lineTo(0.06, 1.02);
    shape.lineTo(-0.02, 0.94);
    shape.lineTo(-0.08, 1.03);
    shape.lineTo(-0.14, 0.90);
    shape.quadraticCurveTo(-0.28, 0.78, -0.34, 0.64);
    shape.quadraticCurveTo(-0.34, 0.53, -0.22, 0.52);
    shape.lineTo(-0.08, 0.57);
    shape.quadraticCurveTo(-0.16, 0.42, -0.18, 0.22);

    const ext = new THREE.ExtrudeGeometry(shape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.035,
      bevelSegments: 3,
    });
    ext.translate(0, 0, -0.11);
    const horse = new THREE.Mesh(ext, bodyMat);
    horse.castShadow = true;
    horse.receiveShadow = true;
    group.add(horse);
    // Brass mane ridge accent
    const maneGeo = new THREE.BoxGeometry(0.045, 0.42, 0.06);
    const mane = new THREE.Mesh(maneGeo, trimMat);
    mane.position.set(0.16, 0.64, 0);
    mane.rotation.z = 0.25;
    group.add(mane);
  } else if (type === 'b') {
    addLathe([
      [0.33, 0.02],
      [0.33, 0.09],
      [0.25, 0.17],
      [0.19, 0.36],
      [0.14, 0.62],
      [0.19, 0.67],
      [0.13, 0.72],
      [0.21, 0.88],
      [0.16, 1.05],
      [0.05, 1.15],
      [0, 1.15],
    ]);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), trimMat);
    finial.position.y = 1.21;
    finial.castShadow = true;
    group.add(finial);
    addCollar(0.67, 0.185);
  } else if (type === 'q') {
    addLathe([
      [0.35, 0.02],
      [0.35, 0.10],
      [0.27, 0.18],
      [0.20, 0.42],
      [0.15, 0.76],
      [0.22, 0.83],
      [0.16, 0.89],
      [0.27, 1.15],
      [0.21, 1.18],
      [0.12, 1.22],
      [0, 1.22],
    ]);
    addCollar(0.83, 0.218);
    // Coronet pearl beads
    const beadGeo = new THREE.SphereGeometry(0.042, 12, 10);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bead = new THREE.Mesh(beadGeo, trimMat);
      bead.position.set(Math.cos(a) * 0.25, 1.19, Math.sin(a) * 0.25);
      group.add(bead);
    }
    const topOrb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), trimMat);
    topOrb.position.y = 1.31;
    topOrb.castShadow = true;
    group.add(topOrb);
  } else {
    // King
    addLathe([
      [0.36, 0.02],
      [0.36, 0.10],
      [0.28, 0.19],
      [0.22, 0.46],
      [0.16, 0.86],
      [0.23, 0.93],
      [0.16, 1.0],
      [0.25, 1.22],
      [0.16, 1.30],
      [0, 1.30],
    ]);
    addCollar(0.93, 0.228);
    // Sculpted brass cross finial
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.28, 0.065), trimMat);
    crossV.position.y = 1.44;
    crossV.castShadow = true;
    group.add(crossV);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.06, 0.065), trimMat);
    crossH.position.y = 1.46;
    crossH.castShadow = true;
    group.add(crossH);
  }

  return group;
}

const CAMERA_TARGETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  top: { pos: [0, 11.4, 1.3], target: [0, 0.2, 0] },
  broadcast: { pos: [0, 7.2, 8.6], target: [0, 0.35, 0.15] },
  dramatic: { pos: [6.8, 3.7, 7.4], target: [0, 0.55, 0] },
};

// Pre-allocated scratch helpers outside render loop (zero GC)
const _v3 = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _mouse = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

interface PieceNode3D {
  uid: string;
  type: PieceType;
  color: PieceSide;
  square: string;
  mesh: THREE.Group;
  curX: number;
  curY: number;
  curZ: number;
  targetX: number;
  targetZ: number;
  animT: number; // 0..1 parabolic hop
  startX: number;
  startZ: number;
}

export const Board3D: React.FC<Board3DProps> = ({
  fen,
  orientation,
  theme,
  cameraPreset,
  onCameraPresetChange,
  lastMove = null,
  arrows = [],
  showArrows = true,
  interactive = true,
  lang = 'en',
  onMove,
  onFallbackTo2D,
  className = '',
}) => {
  const t = TRANSLATIONS[lang].workspace;
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState(
    () => (typeof window !== 'undefined' ? window.innerWidth >= 640 : true),
  );
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [selectedSq, setSelectedSq] = useState<string | null>(null);

  const propsRef = useRef({
    fen,
    orientation,
    theme,
    cameraPreset,
    lastMove,
    arrows,
    showArrows,
    interactive,
    onMove,
    autoOrbit,
  });
  propsRef.current = {
    fen,
    orientation,
    theme,
    cameraPreset,
    lastMove,
    arrows,
    showArrows,
    interactive,
    onMove,
    autoOrbit,
  };

  const sceneApiRef = useRef<{
    syncPieces: (fen: string, lm: { from: string; to: string } | null) => void;
    syncOverlays: (
      lm: { from: string; to: string } | null,
      arrows: BoardArrow[],
      showArrows: boolean,
      sel: string | null,
      fen: string,
    ) => void;
    applyTheme: (theme: BoardTheme) => void;
    goToPreset: (preset: CameraPreset, orientation: 'white' | 'black') => void;
    requestRender: () => void;
    setAutoOrbit: (on: boolean) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable on this browser.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 520;
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D graphics context was lost.');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0E1014');
    scene.fog = new THREE.FogExp2('#0E1014', 0.032);

    // Mandatory studio environment map for metallic brass & satin piece highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    const initialCam = CAMERA_TARGETS[propsRef.current.cameraPreset];
    const flipSign = propsRef.current.orientation === 'white' ? 1 : -1;
    camera.position.set(
      initialCam.pos[0] * flipSign,
      initialCam.pos[1],
      initialCam.pos[2] * flipSign,
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.1;
    controls.minDistance = 4.6;
    controls.maxDistance = 18;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.8;
    controls.target.set(...initialCam.target);
    controls.update();

    // 3-point warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight('#C6D4EA', '#30251C', 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFE6C2', 2.05);
    keyLight.position.set(6.5, 11.5, 6.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 28;
    keyLight.shadow.camera.left = -6.2;
    keyLight.shadow.camera.right = 6.2;
    keyLight.shadow.camera.top = 6.2;
    keyLight.shadow.camera.bottom = -6.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#B7CCE8', 0.95);
    rimLight.position.set(-7, 6.5, -7.5);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight('#FFF1DA', 2.2, 8, 4);
      softbox.position.set(0, 8.5, -6);
      softbox.lookAt(0, 0.2, 0);
      scene.add(softbox);
    }

    // Contact shadow plane & subtle studio table floor
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.58,
    });
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(13.2, 13.2),
      shadowPlaneMat,
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.02;
    scene.add(shadowPlane);

    const tableFloor = new THREE.Mesh(
      new THREE.CircleGeometry(28, 48),
      new THREE.MeshStandardMaterial({
        color: '#131519',
        roughness: 0.85,
        metalness: 0.08,
      }),
    );
    tableFloor.rotation.x = -Math.PI / 2;
    tableFloor.position.y = -0.04;
    tableFloor.receiveShadow = true;
    scene.add(tableFloor);

    // Board base frame + brass inlay border
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#2A1E15',
      roughness: 0.52,
      metalness: 0.08,
    });
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: '#D4B377',
      metalness: 0.92,
      roughness: 0.22,
      clearcoat: 0.35,
    });
    const feltMat = new THREE.MeshStandardMaterial({
      color: '#1D4635',
      roughness: 0.95,
      metalness: 0,
    });

    const boardBase = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.22, 9.0), frameMat);
    boardBase.position.y = 0.09;
    boardBase.receiveShadow = true;
    boardBase.castShadow = true;
    scene.add(boardBase);

    // Brass miter inlay frame just around squares
    const inlayGeo = new THREE.BoxGeometry(8.16, 0.03, 8.16);
    const inlay = new THREE.Mesh(inlayGeo, brassMat);
    inlay.position.y = 0.195;
    scene.add(inlay);

    // 4 subtle brass corner studs
    const studGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.04, 16);
    [
      [-4.2, -4.2],
      [4.2, -4.2],
      [-4.2, 4.2],
      [4.2, 4.2],
    ].forEach(([x, z]) => {
      const stud = new THREE.Mesh(studGeo, brassMat);
      stud.position.set(x, 0.22, z);
      scene.add(stud);
    });

    // 64 Squares
    const lightSqMat = new THREE.MeshStandardMaterial({
      map: createSquareTexture('light', propsRef.current.theme, maxAniso),
      roughness: 0.42,
      metalness: 0.05,
    });
    const darkSqMat = new THREE.MeshStandardMaterial({
      map: createSquareTexture('dark', propsRef.current.theme, maxAniso),
      roughness: 0.38,
      metalness: 0.06,
    });

    const squareMeshes: THREE.Mesh[] = [];
    const squareGeo = new THREE.BoxGeometry(SQ, 0.03, SQ);
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const isLight = (f + r) % 2 === 1;
        const mesh = new THREE.Mesh(squareGeo, isLight ? lightSqMat : darkSqMat);
        mesh.position.set((f - 3.5) * SQ, BOARD_TOP_Y - 0.015, (3.5 - r) * SQ);
        mesh.receiveShadow = true;
        mesh.userData = { square: `${String.fromCharCode(97 + f)}${r + 1}` };
        scene.add(mesh);
        squareMeshes.push(mesh);
      }
    }

    // Piece materials: satin ivory & smoked obsidian with brass trim contrast
    const whitePieceMat = new THREE.MeshPhysicalMaterial({
      color: '#F2E7D2',
      roughness: 0.28,
      metalness: 0.05,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
    });
    const blackPieceMat = new THREE.MeshPhysicalMaterial({
      color: '#262A34',
      roughness: 0.24,
      metalness: 0.14,
      clearcoat: 0.48,
      clearcoatRoughness: 0.18,
    });

    // Dynamic groups
    const piecesGroup = new THREE.Group();
    const overlaysGroup = new THREE.Group();
    scene.add(piecesGroup);
    scene.add(overlaysGroup);

    const activePieces: PieceNode3D[] = [];
    let uidCounter = 1;

    // Camera transition state
    let camTransitionActive = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    function disposeGroupChildren(group: THREE.Group) {
      while (group.children.length > 0) {
        const child = group.children[0];
        group.remove(child);
        if ((child as THREE.Mesh).geometry) {
          (child as THREE.Mesh).geometry.dispose();
        }
        if ((child as THREE.Mesh).material) {
          const mat = (child as THREE.Mesh).material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
      }
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function anyAnimating(): boolean {
      if (camTransitionActive) return true;
      if (propsRef.current.autoOrbit && !isSoftwareGl) return true;
      return activePieces.some((p) => p.animT < 1);
    }

    function stepAndRender(now: number) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Smooth parabolic piece sliding animations
      for (const node of activePieces) {
        if (node.animT < 1) {
          node.animT = Math.min(1, node.animT + dt * 3.8);
          const ease = 1 - Math.pow(1 - node.animT, 3);
          node.curX = THREE.MathUtils.lerp(node.startX, node.targetX, ease);
          node.curZ = THREE.MathUtils.lerp(node.startZ, node.targetZ, ease);
          const dist = Math.hypot(node.targetX - node.startX, node.targetZ - node.startZ);
          const arcH = Math.min(0.55, dist * 0.14) * Math.sin(node.animT * Math.PI);
          node.mesh.position.set(node.curX, PIECE_BASE_Y + arcH, node.curZ);
        }
      }

      // Smooth exponential camera preset damping
      if (camTransitionActive) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          _targetPos.x,
          5.5,
          dt,
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          _targetPos.y,
          5.5,
          dt,
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          _targetPos.z,
          5.5,
          dt,
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          _targetLook.x,
          5.5,
          dt,
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          _targetLook.y,
          5.5,
          dt,
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          _targetLook.z,
          5.5,
          dt,
        );
        if (
          _v3.copy(camera.position).distanceTo(_targetPos) < 0.03 &&
          controls.target.distanceTo(_targetLook) < 0.02
        ) {
          camTransitionActive = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        stepAndRender(now);
        const done = () => {
          renderBusy = false;
          if (renderDirty || anyAnimating()) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    // Cancel scripted camera transition immediately when user interacts
    controls.addEventListener('start', () => {
      camTransitionActive = false;
    });
    controls.addEventListener('change', () => {
      if (!renderBusy) requestRender();
    });

    function syncPieces(
      nextFen: string,
      lm: { from: string; to: string } | null,
    ) {
      const chess = new Chess(nextFen);
      const nextRaw: Array<{ square: string; type: PieceType; color: PieceSide }> = [];
      for (const row of chess.board()) {
        for (const cell of row) {
          if (cell) {
            nextRaw.push({
              square: cell.square,
              type: cell.type as PieceType,
              color: cell.color as PieceSide,
            });
          }
        }
      }

      const usedUids = new Set<string>();
      const matched = new Map<string, PieceNode3D>();

      // Pass 1: same square, color, type
      for (const np of nextRaw) {
        const hit = activePieces.find(
          (op) =>
            !usedUids.has(op.uid) &&
            op.square === np.square &&
            op.color === np.color &&
            op.type === np.type,
        );
        if (hit) {
          usedUids.add(hit.uid);
          matched.set(np.square, hit);
        }
      }

      // Pass 2: lastMove
      if (lm) {
        const np = nextRaw.find(
          (item) => item.square === lm.to && !matched.has(item.square),
        );
        if (np) {
          const hit = activePieces.find(
            (op) =>
              !usedUids.has(op.uid) &&
              op.square === lm.from &&
              op.color === np.color &&
              op.type === np.type,
          );
          if (hit) {
            usedUids.add(hit.uid);
            const dest = sqToWorld(np.square);
            hit.square = np.square;
            hit.startX = hit.curX;
            hit.startZ = hit.curZ;
            hit.targetX = dest.x;
            hit.targetZ = dest.z;
            hit.animT = 0;
            matched.set(np.square, hit);
          }
        }
      }

      // Pass 3: closest remaining matching piece
      const nextActive: PieceNode3D[] = [];
      for (const np of nextRaw) {
        const exist = matched.get(np.square);
        if (exist) {
          nextActive.push(exist);
          continue;
        }
        const candidates = activePieces.filter(
          (op) =>
            !usedUids.has(op.uid) &&
            op.color === np.color &&
            op.type === np.type,
        );
        if (candidates.length > 0) {
          const dest = sqToWorld(np.square);
          candidates.sort(
            (a, b) =>
              Math.hypot(a.curX - dest.x, a.curZ - dest.z) -
              Math.hypot(b.curX - dest.x, b.curZ - dest.z),
          );
          const best = candidates[0];
          usedUids.add(best.uid);
          best.square = np.square;
          best.startX = best.curX;
          best.startZ = best.curZ;
          best.targetX = dest.x;
          best.targetZ = dest.z;
          best.animT = 0;
          nextActive.push(best);
        } else {
          const mat = np.color === 'w' ? whitePieceMat : blackPieceMat;
          const mesh = buildStauntonPiece(np.type, mat, feltMat, brassMat);
          const dest = sqToWorld(np.square);
          mesh.position.set(dest.x, PIECE_BASE_Y, dest.z);
          // Rotate knights to face opponent
          if (np.type === 'n') {
            mesh.rotation.y = np.color === 'w' ? -Math.PI / 2 : Math.PI / 2;
          }
          piecesGroup.add(mesh);
          nextActive.push({
            uid: `3d-${uidCounter++}`,
            type: np.type,
            color: np.color,
            square: np.square,
            mesh,
            curX: dest.x,
            curY: PIECE_BASE_Y,
            curZ: dest.z,
            targetX: dest.x,
            targetZ: dest.z,
            startX: dest.x,
            startZ: dest.z,
            animT: 1,
          });
        }
      }

      // Remove captured/dropped pieces
      for (const op of activePieces) {
        if (!usedUids.has(op.uid)) {
          piecesGroup.remove(op.mesh);
        }
      }
      activePieces.length = 0;
      activePieces.push(...nextActive);
      requestRender();
    }

    function syncOverlays(
      lm: { from: string; to: string } | null,
      arrowsList: BoardArrow[],
      showArr: boolean,
      sel: string | null,
      curFen: string,
    ) {
      disposeGroupChildren(overlaysGroup);

      const addSqHighlight = (sq: string, hex: string, opacity: number) => {
        const { x, z } = sqToWorld(sq);
        const mesh = new THREE.Mesh(
          new THREE.PlaneGeometry(SQ * 0.94, SQ * 0.94),
          new THREE.MeshBasicMaterial({
            color: hex,
            transparent: true,
            opacity,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          }),
        );
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set(x, BOARD_TOP_Y + 0.008, z);
        overlaysGroup.add(mesh);
      };

      if (lm) {
        addSqHighlight(lm.from, '#C9A96E', 0.34);
        addSqHighlight(lm.to, '#C9A96E', 0.44);
      }

      if (sel) {
        addSqHighlight(sel, '#2EA073', 0.46);
        try {
          const c = new Chess(curFen);
          const moves = c.moves({ square: sel as Square, verbose: true });
          for (const m of moves) {
            const { x, z } = sqToWorld(m.to);
            const ring = new THREE.Mesh(
              m.captured
                ? new THREE.RingGeometry(0.32, 0.42, 24)
                : new THREE.CircleGeometry(0.14, 20),
              new THREE.MeshBasicMaterial({
                color: '#2EA073',
                transparent: true,
                opacity: 0.72,
                depthWrite: false,
              }),
            );
            ring.rotation.x = -Math.PI / 2;
            ring.position.set(x, BOARD_TOP_Y + 0.015, z);
            overlaysGroup.add(ring);
          }
        } catch {
          // ignore
        }
      }

      if (showArr && arrowsList.length > 0) {
        for (const arrow of arrowsList) {
          const s = sqToWorld(arrow.from);
          const e = sqToWorld(arrow.to);
          const dx = e.x - s.x;
          const dz = e.z - s.z;
          const len = Math.hypot(dx, dz);
          if (len < 0.2) continue;
          const hex =
            arrow.intent === 'main'
              ? '#2EA073'
              : arrow.intent === 'alternative'
                ? '#D49435'
                : '#CF5252';
          const mat = new THREE.MeshStandardMaterial({
            color: hex,
            emissive: hex,
            emissiveIntensity: 0.25,
            roughness: 0.35,
            metalness: 0.1,
            transparent: true,
            opacity: 0.88,
          });
          const shaftLen = Math.max(0.1, len - 0.38);
          const shaft = new THREE.Mesh(
            new THREE.BoxGeometry(0.13, 0.025, shaftLen),
            mat,
          );
          const angle = Math.atan2(dx, dz);
          shaft.rotation.y = angle;
          shaft.position.set(
            s.x + (dx / len) * (shaftLen / 2 + 0.08),
            BOARD_TOP_Y + 0.035,
            s.z + (dz / len) * (shaftLen / 2 + 0.08),
          );
          overlaysGroup.add(shaft);

          const head = new THREE.Mesh(
            new THREE.ConeGeometry(0.17, 0.3, 4),
            mat.clone(),
          );
          head.rotation.x = Math.PI / 2;
          head.rotation.z = -angle;
          head.position.set(
            e.x - (dx / len) * 0.18,
            BOARD_TOP_Y + 0.038,
            e.z - (dz / len) * 0.18,
          );
          overlaysGroup.add(head);
        }
      }
      requestRender();
    }

    function applyTheme(t: BoardTheme) {
      lightSqMat.map?.dispose();
      darkSqMat.map?.dispose();
      lightSqMat.map = createSquareTexture('light', t, maxAniso);
      darkSqMat.map = createSquareTexture('dark', t, maxAniso);
      lightSqMat.needsUpdate = true;
      darkSqMat.needsUpdate = true;
      frameMat.color.set(
        t === 'walnut' ? '#2A1E15' : t === 'marble' ? '#191C21' : '#101216',
      );
      requestRender();
    }

    function goToPreset(preset: CameraPreset, orient: 'white' | 'black') {
      const cfg = CAMERA_TARGETS[preset];
      const sign = orient === 'white' ? 1 : -1;
      _targetPos.set(cfg.pos[0] * sign, cfg.pos[1], cfg.pos[2] * sign);
      _targetLook.set(cfg.target[0], cfg.target[1], cfg.target[2]);
      camTransitionActive = true;
      requestRender();
    }

    // Raycasting click-to-move interaction
    let pointerDownPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!propsRef.current.interactive) return;
      const dist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y,
      );
      if (dist > 7) return; // was an orbit drag, not a click

      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_mouse, camera);

      const hits = _raycaster.intersectObjects(squareMeshes, false);
      let sq: string | null = null;
      if (hits.length > 0) {
        sq = (hits[0].object.userData as { square?: string }).square ?? null;
      } else {
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -BOARD_TOP_Y);
        const pt = new THREE.Vector3();
        if (_raycaster.ray.intersectPlane(plane, pt)) {
          sq = worldToSq(pt.x, pt.z);
        }
      }
      if (!sq) {
        setSelectedSq(null);
        return;
      }

      setSelectedSq((prevSel) => {
        const c = new Chess(propsRef.current.fen);
        if (prevSel && prevSel !== sq) {
          const valid = c
            .moves({ square: prevSel as Square, verbose: true })
            .some((m) => m.to === sq);
          if (valid && propsRef.current.onMove) {
            propsRef.current.onMove(prevSel, sq, 'q');
            return null;
          }
        }
        const piece = c.get(sq as Square);
        if (piece && piece.color === c.turn()) {
          return prevSel === sq ? null : sq;
        }
        return null;
      });
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for crisp container fitting
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(200, entry.contentRect.width);
        const h = Math.max(200, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    ro.observe(container);

    // Pre-warm shaders (skip on software GL)
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Initial state
    syncPieces(propsRef.current.fen, propsRef.current.lastMove);
    syncOverlays(
      propsRef.current.lastMove,
      propsRef.current.arrows,
      propsRef.current.showArrows,
      null,
      propsRef.current.fen,
    );

    sceneApiRef.current = {
      syncPieces,
      syncOverlays,
      applyTheme,
      goToPreset,
      requestRender,
      setAutoOrbit: (on: boolean) => {
        controls.autoRotate = !isSoftwareGl && on;
        requestRender();
      },
    };

    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      disposeGroupChildren(overlaysGroup);
      lightSqMat.map?.dispose();
      darkSqMat.map?.dispose();
      shadowPlaneMat.map?.dispose();
      controls.dispose();
      renderer.dispose();
      sceneApiRef.current = null;
    };
  }, []);

  // React prop updates -> drive imperative Three.js scene without remounting
  useEffect(() => {
    sceneApiRef.current?.syncPieces(fen, lastMove);
    setSelectedSq(null);
  }, [fen, lastMove]);

  useEffect(() => {
    sceneApiRef.current?.syncOverlays(lastMove, arrows, showArrows, selectedSq, fen);
  }, [lastMove, arrows, showArrows, selectedSq, fen]);

  useEffect(() => {
    sceneApiRef.current?.applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    sceneApiRef.current?.goToPreset(cameraPreset, orientation);
  }, [cameraPreset, orientation]);

  useEffect(() => {
    sceneApiRef.current?.setAutoOrbit(autoOrbit);
  }, [autoOrbit]);

  if (webglError) {
    return (
      <div className="aspect-square w-full rounded-lg border border-white/10 bg-[#14161A] flex flex-col items-center justify-center p-8 text-center">
        <p className="text-sm text-[#F4EFE6] font-medium mb-2">
          {t.webglUnavailable}
        </p>
        <p className="text-xs text-[#A39B8F] mb-5 max-w-xs">{webglError}</p>
        {onFallbackTo2D && (
          <button
            type="button"
            onClick={onFallbackTo2D}
            className="px-4 py-2 text-xs font-medium bg-[#C9A96E] text-[#0D0E10] rounded-md hover:bg-[#DFC490] transition-colors cursor-pointer"
          >
            {t.switchTo2d}
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-square w-full overflow-hidden rounded-lg border border-[#C9A96E]/25 bg-[#0E1014] shadow-[0_24px_60px_rgba(0,0,0,0.68)] ${className}`}
    >
      {/* Dedicated WebGL canvas container (no sibling overlays inside) */}
      <div ref={mountRef} className="w-full h-full touch-none" />

      {/* Minimal top-left orientation hint (solid semi-opaque, no backdrop-blur over WebGL) */}
      <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-10 max-w-[calc(100%-1.25rem)] truncate pointer-events-none px-2 sm:px-2.5 py-1 rounded bg-[#121418]/90 border border-white/10 text-[10px] sm:text-[11px] font-mono text-[#A39B8F]">
        {t.board3dHint}
      </div>

      {/* Collapsible compact bottom control dock (solid rgba surface, no backdrop-filter) */}
      <div className="absolute bottom-2.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-10 max-w-[95%] flex flex-col items-center gap-1.5 pointer-events-auto">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="flex items-center gap-1 px-2.5 py-1.5 sm:py-1 rounded bg-[#14161A]/92 border border-white/10 text-[11px] text-[#A39B8F] hover:text-[#F4EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? t.hideCamera : t.camera}
        </button>

        {dockOpen && (
          <div className="max-w-full overflow-x-auto no-scrollbar flex items-center gap-1 p-1 rounded-lg bg-[#14161A]/95 border border-white/10 shadow-xl">
            {(
              [
                { id: 'top', label: t.camTop },
                { id: 'broadcast', label: t.camBroadcast },
                { id: 'dramatic', label: t.camDramatic },
              ] as Array<{ id: CameraPreset; label: string }>
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onCameraPresetChange?.(preset.id)}
                className={`px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cameraPreset === preset.id
                    ? 'bg-[#C9A96E] text-[#0D0E10]'
                    : 'text-[#CFC8BC] hover:bg-white/[0.06] hover:text-[#F4EFE6]'
                }`}
              >
                {preset.label}
              </button>
            ))}
            <span className="w-px h-4 bg-white/10 mx-0.5 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setAutoOrbit((v) => !v)}
              aria-label="Toggle auto orbit"
              className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                autoOrbit
                  ? 'bg-[#2EA073]/25 text-[#5BD1A0]'
                  : 'text-[#A39B8F] hover:text-[#F4EFE6] hover:bg-white/[0.06]'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5 shrink-0" />
              {t.orbit}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
