// Project: Magic Crystal Display
// Purpose: Build the shader scene, GUI controls, and animation loop.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import GUI from "lil-gui";

const canvas = document.querySelector("#scene-canvas");

const params = {
  crystalColorA: "#48f7ff",
  crystalColorB: "#ff4bd8",
  glowIntensity: 1.75,
  pulseSpeed: 1.45,
  distortionStrength: 0.16,
  noiseScale: 3.2,
  scanLineDensity: 18,
  fresnelStrength: 2.35,
  floatHeight: 0.34,
  floatSpeed: 1.15,
  baseGlowIntensity: 1.6,
  ringSpeed: 1.25,
  ringDensity: 11,
  baseColor: "#3ae0ff",
  energyStrength: 1.35,
  backgroundColor: "#05070d",
  lightIntensity: 2.8,
  ambientIntensity: 0.78,
  rotationSpeed: 0.32,
  autoRotate: true
};

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(params.backgroundColor);
scene.fog = new THREE.FogExp2(params.backgroundColor, 0.038);

const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(4.6, 3.1, 6.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 1.05, 0);
controls.maxDistance = 13;
controls.minDistance = 3.2;

const ambientLight = new THREE.AmbientLight(0xb8efff, params.ambientIntensity);
scene.add(ambientLight);

const keyLight = new THREE.PointLight(0xa4f8ff, params.lightIntensity, 14);
keyLight.position.set(2.8, 4.1, 3.4);
scene.add(keyLight);

const rimLight = new THREE.PointLight(0xff66df, 2.4, 13);
rimLight.position.set(-3.4, 2.5, -2.7);
scene.add(rimLight);

const clock = new THREE.Clock();
const colorA = new THREE.Color(params.crystalColorA);
const colorB = new THREE.Color(params.crystalColorB);
const baseColor = new THREE.Color(params.baseColor);

const crystalUniforms = {
  uTime: { value: 0 },
  uColorA: { value: colorA },
  uColorB: { value: colorB },
  uGlowIntensity: { value: params.glowIntensity },
  uPulseSpeed: { value: params.pulseSpeed },
  uDistortionStrength: { value: params.distortionStrength },
  uNoiseScale: { value: params.noiseScale },
  uScanLineDensity: { value: params.scanLineDensity },
  uFresnelStrength: { value: params.fresnelStrength }
};

const crystalVertexShader =`
  uniform float uTime;
  uniform float uPulseSpeed;
  uniform float uDistortionStrength;
  uniform float uNoiseScale;

  varying vec3 vNormalWorld;
  varying vec3 vViewDirection;
  varying vec3 vPositionLocal;
  varying float vEnergy;

  float waveNoise(vec3 p) {
    return sin(p.x * 2.1 + uTime * 1.2)
      * sin(p.y * 2.7 - uTime * 0.85)
      * sin(p.z * 3.3 + uTime * 1.55);
  }

  void main() {
    vPositionLocal = position;

    float pulse = 0.5 + 0.5 * sin(uTime * uPulseSpeed);
    float energy = waveNoise(position * uNoiseScale);
    vec3 displaced = position + normal * (energy * uDistortionStrength + pulse * 0.035);

    vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDirection = normalize(cameraPosition - worldPosition.xyz);
    vEnergy = energy;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const crystalFragmentShader = `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uGlowIntensity;
  uniform float uPulseSpeed;
  uniform float uScanLineDensity;
  uniform float uFresnelStrength;

  varying vec3 vNormalWorld;
  varying vec3 vViewDirection;
  varying vec3 vPositionLocal;
  varying float vEnergy;

  void main() {
    vec3 normalWorld = normalize(vNormalWorld);
    vec3 viewDirection = normalize(vViewDirection);

    float fresnel = pow(1.0 - max(dot(normalWorld, viewDirection), 0.0), uFresnelStrength);
    float colorMix = 0.5 + 0.5 * sin(vPositionLocal.y * 2.8 + uTime * 1.15 + vEnergy * 1.8);
    vec3 coreColor = mix(uColorA, uColorB, colorMix);

    float scan = smoothstep(0.42, 1.0, sin((vPositionLocal.y + uTime * 0.24) * uScanLineDensity) * 0.5 + 0.5);
    float pulse = 0.72 + 0.28 * sin(uTime * uPulseSpeed + vPositionLocal.y * 3.0);
    float innerEnergy = smoothstep(-0.35, 0.9, vEnergy) * 0.35;

    vec3 scanColor = mix(uColorB, vec3(1.0), 0.55) * scan * 0.45;
    vec3 finalColor = coreColor * (0.62 + pulse * 0.42) + scanColor + fresnel * uGlowIntensity * mix(uColorA, vec3(1.0), 0.45);
    float alpha = 0.52 + fresnel * 0.38 + innerEnergy;

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

const crystalMaterial = new THREE.ShaderMaterial({
  uniforms: crystalUniforms,
  vertexShader: crystalVertexShader,
  fragmentShader: crystalFragmentShader,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});

const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.18, 3), crystalMaterial);
crystal.position.y = 2.25;
crystal.rotation.set(0.35, 0.45, -0.15);
scene.add(crystal);

const baseUniforms = {
  uTime: { value: 0 },
  uBaseColor: { value: baseColor },
  uGlowIntensity: { value: params.baseGlowIntensity },
  uRingSpeed: { value: params.ringSpeed },
  uRingDensity: { value: params.ringDensity },
  uEnergyStrength: { value: params.energyStrength }
};

const baseVertexShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  varying vec3 vNormal;

  void main() {
    vUv = uv;
    vPosition = position;
    vNormal = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const baseFragmentShader = `
  uniform float uTime;
  uniform vec3 uBaseColor;
  uniform float uGlowIntensity;
  uniform float uRingSpeed;
  uniform float uRingDensity;
  uniform float uEnergyStrength;

  varying vec2 vUv;
  varying vec3 vPosition;
  varying vec3 vNormal;

  void main() {
    vec2 centered = vUv - 0.5;
    float radius = length(centered);
    float angle = atan(centered.y, centered.x);

    float rings = sin(radius * uRingDensity * 18.0 - uTime * uRingSpeed * 4.0);
    rings = smoothstep(0.18, 0.94, rings * 0.5 + 0.5);

    float radialGlow = smoothstep(0.58, 0.05, radius) * uGlowIntensity;
    float spokes = pow(abs(sin(angle * 6.0 + uTime * uRingSpeed)), 14.0) * uEnergyStrength;
    float sideEnergy = smoothstep(0.15, 0.95, abs(vNormal.y));

    vec3 darkStone = vec3(0.035, 0.048, 0.075);
    vec3 glow = uBaseColor * (rings * 0.85 + radialGlow + spokes * 0.8);
    vec3 color = darkStone + glow * (0.55 + sideEnergy * 0.65);

    gl_FragColor = vec4(color, 1.0);
  }
`;

const baseMaterial = new THREE.ShaderMaterial({
  uniforms: baseUniforms,
  vertexShader: baseVertexShader,
  fragmentShader: baseFragmentShader
});

const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.65, 0.62, 96, 1, false), baseMaterial);
pedestal.position.y = 0.5;
scene.add(pedestal);

const ringUniforms = {
  uTime: { value: 0 },
  uColorA: { value: colorA },
  uColorB: { value: colorB },
  uRingSpeed: { value: params.ringSpeed },
  uEnergyStrength: { value: params.energyStrength }
};

const ringVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vPosition;

  void main() {
    vUv = uv;
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ringFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uRingSpeed;
  uniform float uEnergyStrength;

  varying vec2 vUv;
  varying vec3 vPosition;

  void main() {
    float flow = fract(vUv.x * 5.0 - uTime * uRingSpeed * 0.45);
    float sparks = pow(1.0 - abs(flow - 0.5) * 2.0, 5.0);
    float pulse = 0.55 + 0.45 * sin(uTime * 2.1 + vUv.x * 18.0);
    vec3 color = mix(uColorA, uColorB, vUv.x) * (0.65 + sparks * uEnergyStrength + pulse * 0.4);
    float alpha = 0.32 + sparks * 0.5 + pulse * 0.16;

    gl_FragColor = vec4(color, alpha);
  }
`;

const ringMaterial = new THREE.ShaderMaterial({
  uniforms: ringUniforms,
  vertexShader: ringVertexShader,
  fragmentShader: ringFragmentShader,
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  side: THREE.DoubleSide
});

const energyRing = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.035, 18, 180), ringMaterial);
energyRing.position.y = 0.96;
energyRing.rotation.x = Math.PI / 2;
scene.add(energyRing);

const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.018, 12, 220), ringMaterial);
outerRing.position.y = 0.08;
outerRing.rotation.x = Math.PI / 2;
scene.add(outerRing);

const stageMaterial = new THREE.MeshStandardMaterial({
  color: 0x080d14,
  metalness: 0.15,
  roughness: 0.72,
  emissive: 0x041a22,
  emissiveIntensity: 0.28
});
const stage = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.7, 0.14, 128), stageMaterial);
stage.position.y = 0.02;
scene.add(stage);

// Creates a cylindrical field of glowing points around the crystal stage.
function createStarField() {
  const count = 520;
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i += 1) {
    const radius = 7 + Math.random() * 10;
    const theta = Math.random() * Math.PI * 2;
    const height = -1.4 + Math.random() * 8.4;
    positions[i * 3] = Math.cos(theta) * radius;
    positions[i * 3 + 1] = height;
    positions[i * 3 + 2] = Math.sin(theta) * radius;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    color: 0x8df8ff,
    size: 0.035,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  return new THREE.Points(geometry, material);
}

const starField = createStarField();
scene.add(starField);

const gui = new GUI({ title: "Magic Crystal Controls", width: 320 });
gui.domElement.style.marginTop = "12px";
gui.domElement.style.marginRight = "12px";

const crystalFolder = gui.addFolder("Crystal");
crystalFolder.addColor(params, "crystalColorA").name("Crystal Color A").onChange((value) => {
  crystalUniforms.uColorA.value.set(value);
  ringUniforms.uColorA.value.set(value);
});
crystalFolder.addColor(params, "crystalColorB").name("Crystal Color B").onChange((value) => {
  crystalUniforms.uColorB.value.set(value);
  ringUniforms.uColorB.value.set(value);
});
crystalFolder.add(params, "glowIntensity", 0, 4, 0.01).name("Glow Intensity").onChange((value) => crystalUniforms.uGlowIntensity.value = value);
crystalFolder.add(params, "pulseSpeed", 0.1, 4, 0.01).name("Pulse Speed").onChange((value) => crystalUniforms.uPulseSpeed.value = value);
crystalFolder.add(params, "distortionStrength", 0, 0.45, 0.001).name("Distortion Strength").onChange((value) => crystalUniforms.uDistortionStrength.value = value);
crystalFolder.add(params, "noiseScale", 0.5, 8, 0.01).name("Noise Scale").onChange((value) => crystalUniforms.uNoiseScale.value = value);
crystalFolder.add(params, "scanLineDensity", 3, 42, 1).name("Scan Line Density").onChange((value) => crystalUniforms.uScanLineDensity.value = value);
crystalFolder.add(params, "fresnelStrength", 0.6, 5, 0.01).name("Fresnel Strength").onChange((value) => crystalUniforms.uFresnelStrength.value = value);
crystalFolder.add(params, "floatHeight", 0, 1.1, 0.01).name("Float Height");
crystalFolder.add(params, "floatSpeed", 0.1, 4, 0.01).name("Float Speed");
crystalFolder.open();

const baseFolder = gui.addFolder("Pedestal and Rings");
baseFolder.add(params, "baseGlowIntensity", 0, 4, 0.01).name("Base Glow Intensity").onChange((value) => baseUniforms.uGlowIntensity.value = value);
baseFolder.add(params, "ringSpeed", 0, 4, 0.01).name("Ring Speed").onChange((value) => {
  baseUniforms.uRingSpeed.value = value;
  ringUniforms.uRingSpeed.value = value;
});
baseFolder.add(params, "ringDensity", 2, 22, 1).name("Ring Density").onChange((value) => baseUniforms.uRingDensity.value = value);
baseFolder.addColor(params, "baseColor").name("Base Color").onChange((value) => baseUniforms.uBaseColor.value.set(value));
baseFolder.add(params, "energyStrength", 0, 3, 0.01).name("Energy Strength").onChange((value) => {
  baseUniforms.uEnergyStrength.value = value;
  ringUniforms.uEnergyStrength.value = value;
});
baseFolder.open();

const sceneFolder = gui.addFolder("Scene");
sceneFolder.addColor(params, "backgroundColor").name("Background Color").onChange((value) => {
  scene.background.set(value);
  scene.fog.color.set(value);
});
sceneFolder.add(params, "lightIntensity", 0, 6, 0.01).name("Light Intensity").onChange((value) => keyLight.intensity = value);
sceneFolder.add(params, "ambientIntensity", 0, 2, 0.01).name("Ambient Intensity").onChange((value) => ambientLight.intensity = value);
sceneFolder.add(params, "rotationSpeed", 0, 2, 0.01).name("Rotation Speed");
sceneFolder.add(params, "autoRotate").name("Auto Rotate");
sceneFolder.open();

// Keeps the renderer and camera projection aligned with the browser viewport.
function resizeRenderer() {
  const width = window.innerWidth;
  const height = window.innerHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

window.addEventListener("resize", resizeRenderer);

// Updates shader uniforms, crystal motion, ring rotation, controls, and rendering.
function animate() {
  const elapsed = clock.getElapsedTime();
  const delta = clock.getDelta();

  crystalUniforms.uTime.value = elapsed;
  baseUniforms.uTime.value = elapsed;
  ringUniforms.uTime.value = elapsed;

  const floatOffset = Math.sin(elapsed * params.floatSpeed) * params.floatHeight;
  crystal.position.y = 2.25 + floatOffset;
  keyLight.position.y = 4.1 + floatOffset * 0.45;

  if (params.autoRotate) {
    crystal.rotation.y += delta * params.rotationSpeed;
    energyRing.rotation.z -= delta * params.rotationSpeed * 1.6;
    outerRing.rotation.z += delta * params.rotationSpeed * 0.8;
  }

  pedestal.rotation.y += delta * params.ringSpeed * 0.08;
  starField.rotation.y += delta * 0.018;
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();
