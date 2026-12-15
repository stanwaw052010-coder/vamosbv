/**
 * Interactive 3D racket for the homepage hero (three.js). Loaded with a dynamic import only in the
 * browser, after the page is interactive, so it never delays the first paint.
 *
 * The model (public/models/racket-v2.glb) was made from the store's Tripo export: 5M triangles
 * reduced to 125k and meshopt-compressed (385 MB OBJ -> 650 KB). Its vertex colours are stored as
 * sRGB and converted to linear in the vertex shader (no per-vertex loop in JavaScript).
 *
 * Kept light so the page never stutters:
 * - while it turns on its own it renders at most 30 frames a second, on the beat it shares with the
 *   snow (lib/frame-beat.ts), and leaves the frames in between alone; full rate only while dragged;
 * - it pauses while the page scrolls, and whenever the hero is off screen or the tab is hidden;
 * - if the device still cannot keep up, it lowers the pixel density, then stops turning on its own
 *   (it still turns when dragged);
 * - shaders compile in the background (KHR_parallel_shader_compile) before the first frame.
 */
import {
  Box3,
  Color,
  DirectionalLight,
  Group,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { onNextBeat } from "@/lib/frame-beat";

export type RacketSceneOptions = {
  url: string;
  /** No auto-rotation or floating; the racket still turns when dragged. */
  reduceMotion: boolean;
  onReady: () => void;
  onError: (e: unknown) => void;
  /** First drag or arrow key: the hint can go. */
  onInteract?: () => void;
};

/** Pose of the first frame; the static poster image is rendered from the same pose. */
export const START_ANGLE = -0.55;
/**
 * The racket is framed like `object-fit: contain` in a FRAME_ASPECT (width / height) box, whatever the
 * canvas size, so the poster (rendered at that aspect, shown with object-contain) lines up with the model.
 */
export const FRAME_ASPECT = 0.75;
const FRAME_HALF_HEIGHT = 0.58; // in model units (the racket is 1 tall): leaves room for the tilt and float
const TILT = -0.2; // lean of the racket in the frame (radians, around the view axis)
const AUTO_SPEED = 0.32; // radians per second
const MAX_DPR = 1.5;
const IDLE_FPS = 30; // while turning on its own
const SCROLL_PAUSE_MS = 220; // after the last scroll event
/** Quality steps, tried in order when frames come too slowly: pixel density, and whether it turns on its own. */
const TIERS = [
  { dpr: MAX_DPR, auto: true },
  { dpr: 1, auto: true },
  { dpr: 1, auto: false },
];
const SLOW_FRAME_MS = 50; // median time between rendered frames above this (< 20 fps): step down

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Mounts the scene into `host`; returns a function that removes it and frees the GPU memory. */
export function mountRacket(host: HTMLElement, opts: RacketSceneOptions): () => void {
  // "default", not "high-performance": a decoration should not wake a laptop's discrete GPU.
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "default" });
  let tier = 0;
  const applyTier = () => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, TIERS[tier].dpr));
    host.dataset.quality = String(tier); // visible in devtools: 0 full, 1 lower density, 2 no auto-turn
  };
  applyTier();
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping; // keeps the racket's own colours (ACES would shift them)
  renderer.toneMappingExposure = 1.2;
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700 [touch-action:pan-y] cursor-grab active:cursor-grabbing";
  host.appendChild(canvas);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.55;

  const key = new DirectionalLight(new Color("#fff4e6"), 2.6);
  key.position.set(2.2, 3, 4);
  const rim = new DirectionalLight(new Color("#c2d14b"), 2.2); // brand optic green on the edges
  rim.position.set(-3.5, 1.5, -3);
  const fill = new DirectionalLight(new Color("#a9c6ff"), 0.7);
  fill.position.set(-2.5, -1, 3);
  scene.add(key, rim, fill);

  const camera = new PerspectiveCamera(26, 1, 0.01, 50);
  const tilt = new Group(); // leans the racket
  const spin = new Group(); // turns it around its long axis
  const float = new Group(); // gentle up-and-down
  tilt.rotation.z = TILT;
  tilt.add(float);
  float.add(spin);
  scene.add(tilt);

  let geometry: BufferGeometry | null = null;
  const material = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.28 });
  // The model's vertex colours are sRGB; glTF (and three.js) expect linear. Convert per vertex on the GPU.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <color_vertex>",
      `#include <color_vertex>
#ifdef USE_COLOR
  vColor.rgb = mix(vColor.rgb / 12.92, pow((vColor.rgb + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), vColor.rgb));
#endif`,
    );
  };
  material.customProgramCacheKey = () => "racket-srgb-vertex-colours";

  let disposed = false;
  let visible = true;
  let cancelNext: (() => void) | null = null; // the pending frame, if any
  let last = performance.now();
  let lastRender = 0;
  let scrollPauseUntil = 0;
  let renderTimes: number[] = []; // gaps between rendered frames while turning on its own (ms)
  let t = 0;
  // Turn state: angle, velocity added by dragging (decays back to the auto speed), and a small forward tilt.
  let angle = START_ANGLE;
  let dragVel = 0;
  let pitch = 0;
  let pitchTarget = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let interacted = false;

  const interact = () => {
    if (!interacted) {
      interacted = true;
      opts.onInteract?.();
    }
  };

  function fit() {
    const w = host.clientWidth || 1;
    const h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Contain the virtual frame: limited by its height in wide canvases, by its width in narrow ones.
    const tanV = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(FRAME_HALF_HEIGHT / tanV, (FRAME_HALF_HEIGHT * FRAME_ASPECT) / (tanV * camera.aspect));
    camera.position.set(0, 0, dist);
    camera.near = dist / 20;
    camera.far = dist * 4;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    render();
  }

  function render() {
    if (!geometry) return;
    spin.rotation.y = angle;
    spin.rotation.x = pitch;
    renderer.render(scene, camera);
  }

  const autoTurn = () => !opts.reduceMotion && TIERS[tier].auto;
  // Moving because of the visitor (a drag, or the inertia and tilt settling after one): full frame rate.
  const handMoving = () => dragging || Math.abs(dragVel) > 0.01 || Math.abs(pitch - pitchTarget) > 0.001;

  /** Step down a quality tier when rendered frames keep coming too slowly. */
  function checkSpeed(gap: number) {
    if (tier >= TIERS.length - 1) return;
    renderTimes.push(gap);
    if (renderTimes.length < 24) return;
    const sorted = [...renderTimes].sort((a, b) => a - b);
    renderTimes = [];
    if (sorted[sorted.length >> 1] > SLOW_FRAME_MS) {
      tier++;
      applyTier();
      fit();
    }
  }

  /** Next frame: every screen refresh while the visitor moves it, otherwise on the shared beat. */
  function schedule() {
    if (handMoving()) {
      const id = requestAnimationFrame(frame);
      cancelNext = () => cancelAnimationFrame(id);
    } else {
      cancelNext = onNextBeat(IDLE_FPS, frame);
    }
  }

  function frame(now: number) {
    cancelNext = null;
    if (disposed) return;
    const hand = handMoving();
    // While the page scrolls, leave the GPU and main thread to the scroll (unless the racket is being
    // dragged); look again once it has stopped.
    if (!hand && now < scrollPauseUntil) {
      lastRender = 0;
      const timer = window.setTimeout(() => {
        cancelNext = null;
        if (!disposed && visible) schedule();
      }, scrollPauseUntil - now + 1);
      cancelNext = () => window.clearTimeout(timer);
      return;
    }
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    t += dt;
    const auto = autoTurn() && !dragging ? AUTO_SPEED : 0;
    angle += (auto + dragVel) * dt;
    dragVel *= Math.pow(0.04, dt); // inertia after a flick
    if (!dragging) pitchTarget *= Math.pow(0.1, dt);
    pitch += (pitchTarget - pitch) * Math.min(1, dt * 8);
    float.position.y = autoTurn() ? Math.sin(t * 0.9) * 0.012 : 0;
    render();
    if (!hand && lastRender) checkSpeed(now - lastRender);
    lastRender = now;
    // Without auto-turn (reduced motion, or a slow device), only animate while it still moves after a drag.
    if (visible && (autoTurn() || handMoving())) schedule();
  }

  function play() {
    if (!cancelNext && !disposed && geometry && visible && document.visibilityState === "visible") {
      last = performance.now();
      lastRender = 0;
      schedule();
    }
  }

  /** The visitor took over: drop a frame still waiting for the beat and follow them at full rate. */
  function restart() {
    cancelNext?.();
    cancelNext = null;
    play();
  }

  // ─── Input: horizontal drag turns, vertical drag tilts a little; vertical page scroll stays native on touch.
  const onDown = (e: PointerEvent) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    dragVel = 0;
    canvas.setPointerCapture(e.pointerId);
    interact();
    restart();
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    const turn = (dx / Math.max(host.clientWidth, 1)) * Math.PI * 1.6;
    angle += turn;
    dragVel = MathUtils.clamp(turn * 60, -8, 8);
    pitchTarget = MathUtils.clamp(pitchTarget + (dy / Math.max(host.clientHeight, 1)) * 1.2, -0.35, 0.35);
  };
  const onUp = (e: PointerEvent) => {
    dragging = false;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    play();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    dragVel += e.key === "ArrowLeft" ? -2.5 : 2.5;
    interact();
    restart();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  host.addEventListener("keydown", onKey);

  // ─── Only render while the hero is on screen and the tab is visible.
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) play();
  });
  io.observe(host);
  const onVisibility = () => document.visibilityState === "visible" && play();
  document.addEventListener("visibilitychange", onVisibility);
  const ro = new ResizeObserver(() => fit());
  ro.observe(host);
  const onScroll = () => {
    scrollPauseUntil = performance.now() + SCROLL_PAUSE_MS;
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.load(
    opts.url,
    (gltf) => {
      if (disposed) return;
      gltf.scene.traverse((o) => {
        if (!(o as Mesh).isMesh) return;
        const mesh = o as Mesh;
        geometry = mesh.geometry;
        mesh.material = material;
      });
      // Centre the racket on its own axis and scale it to 1 unit tall.
      const box = new Box3().setFromObject(gltf.scene);
      const size = box.getSize(new Vector3());
      gltf.scene.scale.setScalar(1 / size.y);
      gltf.scene.position.copy(box.getCenter(new Vector3()).multiplyScalar(-1 / size.y));
      spin.add(gltf.scene);
      const show = () => {
        if (disposed) return;
        fit();
        render();
        canvas.classList.replace("opacity-0", "opacity-100");
        opts.onReady();
        play();
      };
      // Compile the shaders without blocking the page (the still image stays until then).
      renderer.compileAsync(scene, camera).then(show, show);
    },
    undefined,
    (e) => !disposed && opts.onError(e),
  );

  return () => {
    disposed = true;
    cancelNext?.();
    io.disconnect();
    ro.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("scroll", onScroll);
    host.removeEventListener("keydown", onKey);
    geometry?.dispose();
    material.dispose();
    env.dispose();
    room.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}
