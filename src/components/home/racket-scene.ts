/**
 * Interactive 3D racket for the homepage hero (three.js). Loaded with a dynamic import only in the
 * browser, after the page is interactive, so it never delays the first paint.
 *
 * The model (public/models/racket.glb) was made from the store's Tripo export: 5M triangles reduced
 * to 250k and meshopt-compressed (385 MB OBJ -> 1.3 MB). Its vertex colours are stored as sRGB.
 */
import {
  Box3,
  BufferAttribute,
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
const MAX_DPR = 1.75;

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
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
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

  let disposed = false;
  let visible = true;
  let raf = 0;
  let last = performance.now();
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

  function frame(now: number) {
    raf = 0;
    if (disposed) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    t += dt;
    const auto = opts.reduceMotion || dragging ? 0 : AUTO_SPEED;
    angle += (auto + dragVel) * dt;
    dragVel *= Math.pow(0.04, dt); // inertia after a flick
    if (!dragging) pitchTarget *= Math.pow(0.1, dt);
    pitch += (pitchTarget - pitch) * Math.min(1, dt * 8);
    float.position.y = opts.reduceMotion ? 0 : Math.sin(t * 0.9) * 0.012;
    render();
    // With reduced motion, only animate while the racket is still moving after a drag.
    const moving = !opts.reduceMotion || dragging || Math.abs(dragVel) > 0.01 || Math.abs(pitch - pitchTarget) > 0.001;
    if (visible && moving) raf = requestAnimationFrame(frame);
  }

  function play() {
    if (!raf && !disposed && geometry && visible && document.visibilityState === "visible") {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  // ─── Input: horizontal drag turns, vertical drag tilts a little; vertical page scroll stays native on touch.
  const onDown = (e: PointerEvent) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    dragVel = 0;
    canvas.setPointerCapture(e.pointerId);
    interact();
    play();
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
    play();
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

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.load(
    opts.url,
    (gltf) => {
      if (disposed) return;
      gltf.scene.traverse((o) => {
        if (!(o as Mesh).isMesh) return;
        const mesh = o as Mesh;
        geometry = mesh.geometry;
        // glTF expects linear vertex colours; the export holds sRGB values, so convert once here.
        const src = geometry.getAttribute("color");
        if (src) {
          const lin = new Float32Array(src.count * 3);
          const c = new Color();
          for (let i = 0; i < src.count; i++) {
            c.setRGB(src.getX(i), src.getY(i), src.getZ(i), SRGBColorSpace);
            lin[i * 3] = c.r;
            lin[i * 3 + 1] = c.g;
            lin[i * 3 + 2] = c.b;
          }
          geometry.setAttribute("color", new BufferAttribute(lin, 3));
        }
        mesh.material = material;
      });
      // Centre the racket on its own axis and scale it to 1 unit tall.
      const box = new Box3().setFromObject(gltf.scene);
      const size = box.getSize(new Vector3());
      gltf.scene.scale.setScalar(1 / size.y);
      gltf.scene.position.copy(box.getCenter(new Vector3()).multiplyScalar(-1 / size.y));
      spin.add(gltf.scene);
      fit();
      render();
      canvas.classList.replace("opacity-0", "opacity-100");
      opts.onReady();
      play();
    },
    undefined,
    (e) => !disposed && opts.onError(e),
  );

  return () => {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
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
