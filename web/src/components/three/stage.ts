// Fari's render stage: physically based materials lit by a studio environment, soft shadows,
// filmic tone mapping, multisampled render targets and a gentle bloom for anything that glows.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

export type Stage = {
  THREE: typeof THREE;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  key: THREE.DirectionalLight;
  fill: THREE.DirectionalLight;
  floor: THREE.Mesh;
  bloom: UnrealBloomPass;
  render: () => void;
  resize: () => void;
  dispose: () => void;
};

export function createStage(el: HTMLElement, opts: { shadows?: boolean; bloom?: number; envIntensity?: number; maxDpr?: number; samples?: number } = {}): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxDpr ?? 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = opts.shadows !== false;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.setClearColor(0x000000, 0);
  el.appendChild(renderer.domElement);
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  scene.environment = envTex;
  scene.environmentIntensity = opts.envIntensity ?? 0.6;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 8000);

  const key = new THREE.DirectionalLight(0xffffff, 2.4);
  key.position.set(30, 60, 40);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 14; key.shadow.blurSamples = 20; key.shadow.bias = -0.0004;
  Object.assign(key.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 400 });
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdcd6ff, 0.7);
  fill.position.set(-50, 25, 30);
  scene.add(fill);

  // An invisible floor that only catches shadows, so the object sits on whatever colour is behind the canvas.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.ShadowMaterial({ color: 0x1b1240, opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);

  const size = () => { const r = el.getBoundingClientRect(); return [Math.max(1, Math.round(r.width)), Math.max(1, Math.round(r.height))]; };
  let [w, h] = size();
  const target = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: opts.samples ?? 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), opts.bloom ?? 0.35, 0.42, 1.6);
  if ((opts.bloom ?? 0.35) > 0) composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const resize = () => {
    [w, h] = size();
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  resize();

  return {
    THREE, renderer, scene, camera, key, fill, floor, bloom,
    render: () => composer.render(),
    resize,
    dispose: () => {
      composer.dispose(); target.dispose(); envTex.dispose(); pmrem.dispose();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        mats.forEach((mt) => { Object.values(mt).forEach((v) => { if (v && (v as THREE.Texture).isTexture) (v as THREE.Texture).dispose(); }); mt.dispose(); });
      });
      renderer.dispose(); renderer.domElement.remove();
    },
  };
}
