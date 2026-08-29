import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  Activity,
  AlertTriangle,
  Camera,
  ChevronRight,
  Compass,
  Expand,
  Eye,
  Flame,
  Gauge,
  Layers,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  Volume2,
  Wind,
  X,
  Zap,
} from "lucide-react";

interface ProbeData {
  id: string;
  name: string;
  station: string;
  temp: string;
  pressure: string;
  status: "Healthy" | "Monitor" | "Critical";
  variance: string;
  desc: string;
  position: [number, number, number];
}

const PROBES: ProbeData[] = [
  {
    id: "P1",
    name: "Air Intake & LP Fan",
    station: "Station 2.0",
    temp: "15.2 °C",
    pressure: "1.30 bar",
    status: "Healthy",
    variance: "±0.1%",
    desc: "18-blade wide-chord titanium fan. Direct bypass flow ratio 11.2:1 with nominal inlet pressure.",
    position: [-3.4, 0.6, 0],
  },
  {
    id: "P2",
    name: "High Pressure Compressor (HPC)",
    station: "Station 3.0",
    temp: "520.1 °C",
    pressure: "24.3 bar",
    status: "Healthy",
    variance: "+0.4%",
    desc: "9-stage axial compressor rotor assembly. Total compression pressure ratio 24.3:1.",
    position: [-1.0, 0.4, 0],
  },
  {
    id: "P3",
    name: "Annular Combustor Core",
    station: "Station 4.0",
    temp: "1,620.5 °C",
    pressure: "24.1 bar",
    status: "Critical",
    variance: "+18.0 °C (Alert)",
    desc: "Thermal barrier coating stress detected on sector 4 combustor liner. Sustained thermal gradient deviation.",
    position: [0.9, 0.35, 0],
  },
  {
    id: "P4",
    name: "High Pressure Turbine (HPT)",
    station: "Station 4.5",
    temp: "1,174.0 °C",
    pressure: "11.2 bar",
    status: "Monitor",
    variance: "+2.1%",
    desc: "Single-crystal nickel superalloy stage 1 turbine blades with active internal air cooling channels.",
    position: [2.2, 0.3, 0],
  },
  {
    id: "P5",
    name: "LP Turbine & Exhaust Nozzle",
    station: "Station 5.0",
    temp: "717.0 °C",
    pressure: "5.90 bar",
    status: "Critical",
    variance: "+18 °C EGT delta",
    desc: "Exhaust Gas Temperature (EGT) elevated across 3 sectors. Core exit velocity 440 m/s.",
    position: [4.0, 0.2, 0],
  },
];

interface Turbine3DProps {
  fullPage?: boolean;
  onCloseFullPage?: () => void;
  engineId?: string;
}

export default function Turbine3DViewer({
  fullPage = false,
  onCloseFullPage,
  engineId = "E-003",
}: Turbine3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [activeProbe, setActiveProbe] = useState<ProbeData | null>(PROBES[2]);
  const [viewMode, setViewMode] = useState<"cutaway" | "thermal" | "wireframe" | "studio">("cutaway");
  const [isRotating, setIsRotating] = useState(true);
  const [rpmSpeed, setRpmSpeed] = useState(82.0);
  const [showAirflow, setShowAirflow] = useState(true);
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [brightness, setBrightness] = useState(1.4);

  // References across render lifecycle
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const rotatingFanRef = useRef<THREE.Group | null>(null);
  const rotatingCoreRef = useRef<THREE.Group | null>(null);
  const flameParticlesRef = useRef<THREE.Points | null>(null);
  const airflowParticlesRef = useRef<THREE.Points | null>(null);
  const engineMasterGroupRef = useRef<THREE.Group | null>(null);
  const probeMarkersRef = useRef<THREE.Group[]>([]);
  const lightsRef = useRef<THREE.Light[]>([]);
  const groupsRef = useRef<{ [key: string]: THREE.Group }>({});
  const materialsRef = useRef<{ [key: string]: THREE.Material }>({});

  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    const width = container.clientWidth || 900;
    const height = container.clientHeight || (fullPage ? window.innerHeight - 90 : 440);

    // 1. SCENE CREATION & HIGH-VISIBILITY ENVIRONMENT
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    // Deep aerospace studio gradient background
    scene.background = new THREE.Color(0x061122);
    scene.fog = new THREE.FogExp2(0x061122, 0.02);

    // 2. CAMERA SETUP (Positioned closer and angled for prominent high-visibility 3D view)
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0.8, 1.4, 6.2);
    cameraRef.current = camera;

    // 3. RENDERER WITH TONE MAPPING & SHARPNESS
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = brightness;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;
    container.replaceChildren(renderer.domElement);

    // 4. STUDIO LIGHTING RIG (Crisp Highlights & Rich Depth)
    const ambientLight = new THREE.AmbientLight(0xddeeff, 1.8);
    scene.add(ambientLight);

    // Main Key Light (Crisp White Highlights on Top & Front)
    const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
    keyLight.position.set(6, 12, 8);
    scene.add(keyLight);

    // Cyan Rim / Back Light (Glows along edges of fan blades and cowl)
    const rimLight = new THREE.DirectionalLight(0x00d4ff, 3.0);
    rimLight.position.set(-8, 6, -6);
    scene.add(rimLight);

    // Soft Blue Fill Light (Underbelly illumination)
    const fillLight = new THREE.DirectionalLight(0x77aaff, 1.6);
    fillLight.position.set(0, -8, 6);
    scene.add(fillLight);

    // Combustor Core Point Light (Fiery Orange Heat)
    const corePointLight = new THREE.PointLight(0xff5500, 6.0, 10);
    corePointLight.position.set(0.9, 0.2, 0);
    scene.add(corePointLight);

    lightsRef.current = [ambientLight, keyLight, rimLight, fillLight, corePointLight];

    // 5. RICH AEROSPACE MATERIALS (High specularity, bright titanium, glowing cutaway)
    const titaniumFanMat = new THREE.MeshStandardMaterial({
      color: 0xebf2f8,
      metalness: 0.96,
      roughness: 0.12,
    });

    const compressorMat = new THREE.MeshStandardMaterial({
      color: 0x7fa4c6,
      metalness: 0.88,
      roughness: 0.2,
    });

    const cowlCutawayMat = new THREE.MeshPhysicalMaterial({
      color: 0x114477,
      metalness: 0.2,
      roughness: 0.1,
      transparent: true,
      opacity: 0.38,
      transmission: 0.65,
      thickness: 0.6,
      wireframe: false,
    });

    const neonGlowEdgeMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      wireframe: true,
      transparent: true,
      opacity: 0.55,
    });

    const combustorLinerMat = new THREE.MeshStandardMaterial({
      color: 0xff4400,
      emissive: 0xff3300,
      emissiveIntensity: 1.4,
      metalness: 0.5,
      roughness: 0.2,
    });

    const goldTurbineMat = new THREE.MeshStandardMaterial({
      color: 0xebb45c,
      metalness: 0.92,
      roughness: 0.18,
    });

    const chromeShaftMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.98,
      roughness: 0.05,
    });

    materialsRef.current = {
      fan: titaniumFanMat,
      compressor: compressorMat,
      cowl: cowlCutawayMat,
      cowlWire: neonGlowEdgeMat,
      combustor: combustorLinerMat,
      turbine: goldTurbineMat,
      shaft: chromeShaftMat,
    };

    // 6. ASSEMBLE 3D ENGINE MODEL (Scaled for High Prominence)
    const engineMasterGroup = new THREE.Group();
    engineMasterGroupRef.current = engineMasterGroup;
    // Initial isometric vantage
    engineMasterGroup.rotation.y = 0.35;
    engineMasterGroup.rotation.x = 0.08;
    scene.add(engineMasterGroup);

    // Subsystem Groups for Exploded View
    const fanGroup = new THREE.Group();
    const lpcGroup = new THREE.Group();
    const hpcGroup = new THREE.Group();
    const combustorGroup = new THREE.Group();
    const turbineGroup = new THREE.Group();
    const nacelleGroup = new THREE.Group();

    groupsRef.current = { fan: fanGroup, lpc: lpcGroup, hpc: hpcGroup, combustor: combustorGroup, turbine: turbineGroup, nacelle: nacelleGroup };

    engineMasterGroup.add(fanGroup);
    engineMasterGroup.add(lpcGroup);
    engineMasterGroup.add(hpcGroup);
    engineMasterGroup.add(combustorGroup);
    engineMasterGroup.add(turbineGroup);
    engineMasterGroup.add(nacelleGroup);

    // Rotating Spools
    const rotatingFanSpool = new THREE.Group();
    fanGroup.add(rotatingFanSpool);
    rotatingFanRef.current = rotatingFanSpool;

    const rotatingCoreSpool = new THREE.Group();
    hpcGroup.add(rotatingCoreSpool);
    rotatingCoreRef.current = rotatingCoreSpool;

    // --- (A) FRONT SPINNER NOSE CONE ---
    const spinnerGeom = new THREE.ConeGeometry(0.72, 1.5, 36);
    spinnerGeom.rotateZ(Math.PI / 2);
    const spinner = new THREE.Mesh(spinnerGeom, chromeShaftMat);
    spinner.position.set(-4.0, 0, 0);
    rotatingFanSpool.add(spinner);

    // Chrome Nose Spiral Stripe
    const spiralGeom = new THREE.TorusGeometry(0.35, 0.03, 12, 32, Math.PI * 1.5);
    spiralGeom.rotateY(Math.PI / 2);
    const spiral = new THREE.Mesh(spiralGeom, neonGlowEdgeMat);
    spiral.position.set(-3.7, 0, 0);
    rotatingFanSpool.add(spiral);

    // --- (B) 18 WIDE-CHORD TITANIUM FAN BLADES ---
    const bladeGeom = new THREE.BoxGeometry(0.09, 1.45, 0.32);
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2;
      const blade = new THREE.Mesh(bladeGeom, titaniumFanMat);
      blade.position.set(-3.4, Math.cos(angle) * 1.05, Math.sin(angle) * 1.05);
      blade.rotation.x = angle;
      blade.rotation.y = 0.52; // Aerodynamic angle of attack
      rotatingFanSpool.add(blade);
    }

    // --- (C) TRANSLUCENT NACELLE & BYPASS COWL (Cutaway with neon rim) ---
    // Outer Nacelle Cowling (Open lower section for cutaway viewing)
    const cowlOuterGeom = new THREE.CylinderGeometry(2.05, 1.95, 2.8, 36, 1, true, 0, Math.PI * 1.45);
    cowlOuterGeom.rotateZ(Math.PI / 2);
    const cowlOuter = new THREE.Mesh(cowlOuterGeom, cowlCutawayMat);
    cowlOuter.position.set(-2.7, 0, 0);
    nacelleGroup.add(cowlOuter);

    const cowlWire = new THREE.Mesh(cowlOuterGeom, neonGlowEdgeMat);
    cowlWire.position.set(-2.7, 0, 0);
    nacelleGroup.add(cowlWire);

    // Intake Lip Chrome Ring
    const intakeRingGeom = new THREE.TorusGeometry(2.05, 0.08, 16, 48);
    intakeRingGeom.rotateY(Math.PI / 2);
    const intakeRing = new THREE.Mesh(intakeRingGeom, chromeShaftMat);
    intakeRing.position.set(-4.1, 0, 0);
    nacelleGroup.add(intakeRing);

    // --- (D) LP COMPRESSOR (BOOSTER) 3 DISCS ---
    for (let s = 0; s < 3; s++) {
      const lpcDiscGeom = new THREE.CylinderGeometry(0.9 - s * 0.05, 0.9 - s * 0.05, 0.14, 28);
      lpcDiscGeom.rotateZ(Math.PI / 2);
      const lpcDisc = new THREE.Mesh(lpcDiscGeom, compressorMat);
      lpcDisc.position.set(-2.2 + s * 0.3, 0, 0);
      lpcGroup.add(lpcDisc);

      for (let b = 0; b < 14; b++) {
        const bAngle = (b / 14) * Math.PI * 2;
        const miniBlade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.38, 0.12), titaniumFanMat);
        miniBlade.position.set(-2.2 + s * 0.3, Math.cos(bAngle) * 0.9, Math.sin(bAngle) * 0.9);
        miniBlade.rotation.x = bAngle;
        miniBlade.rotation.y = 0.35;
        rotatingFanSpool.add(miniBlade);
      }
    }

    // --- (E) HP COMPRESSOR (HPC) 9 STAGES ---
    for (let c = 0; c < 8; c++) {
      const radius = 0.78 - c * 0.045;
      const hpcDiscGeom = new THREE.CylinderGeometry(radius, radius, 0.11, 28);
      hpcDiscGeom.rotateZ(Math.PI / 2);
      const hpcDisc = new THREE.Mesh(hpcDiscGeom, compressorMat);
      hpcDisc.position.set(-1.1 + c * 0.24, 0, 0);
      hpcGroup.add(hpcDisc);

      for (let hb = 0; hb < 12; hb++) {
        const hbAngle = (hb / 12) * Math.PI * 2;
        const hpcBlade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.24, 0.09), titaniumFanMat);
        hpcBlade.position.set(-1.1 + c * 0.24, Math.cos(hbAngle) * (radius + 0.11), Math.sin(hbAngle) * (radius + 0.11));
        hpcBlade.rotation.x = hbAngle;
        rotatingCoreSpool.add(hpcBlade);
      }
    }

    // Central Core Cowl Tube (Cutaway casing)
    const coreTubeGeom = new THREE.CylinderGeometry(0.6, 0.5, 5.2, 28, 1, true, 0, Math.PI * 1.5);
    coreTubeGeom.rotateZ(Math.PI / 2);
    const coreTube = new THREE.Mesh(coreTubeGeom, cowlCutawayMat);
    coreTube.position.set(0.5, 0, 0);
    hpcGroup.add(coreTube);

    // --- (F) ANNULAR COMBUSTION CHAMBER (Vivid glowing core) ---
    const combustorGeom = new THREE.TorusGeometry(0.72, 0.24, 18, 36, Math.PI * 1.6);
    combustorGeom.rotateY(Math.PI / 2);
    const combustor = new THREE.Mesh(combustorGeom, combustorLinerMat);
    combustor.position.set(0.9, 0, 0);
    combustorGroup.add(combustor);

    // Fuel Nozzle Inlets
    for (let fn = 0; fn < 10; fn++) {
      const fnAngle = (fn / 10) * Math.PI * 1.6;
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 8), chromeShaftMat);
      nozzle.position.set(0.68, Math.cos(fnAngle) * 0.86, Math.sin(fnAngle) * 0.86);
      combustorGroup.add(nozzle);
    }

    // --- (G) HIGH & LOW PRESSURE TURBINES (HPT / LPT) ---
    for (let t = 0; t < 5; t++) {
      const tRadius = 0.55 + t * 0.08;
      const turbGeom = new THREE.CylinderGeometry(tRadius, tRadius, 0.13, 28);
      turbGeom.rotateZ(Math.PI / 2);
      const turbMesh = new THREE.Mesh(turbGeom, t < 2 ? combustorLinerMat : goldTurbineMat);
      turbMesh.position.set(1.8 + t * 0.34, 0, 0);
      turbineGroup.add(turbMesh);

      for (let tb = 0; tb < 16; tb++) {
        const tbAngle = (tb / 16) * Math.PI * 2;
        const tbBlade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.32, 0.09), t < 2 ? combustorLinerMat : goldTurbineMat);
        tbBlade.position.set(1.8 + t * 0.34, Math.cos(tbAngle) * (tRadius + 0.13), Math.sin(tbAngle) * (tRadius + 0.13));
        tbBlade.rotation.x = tbAngle;
        if (t < 2) rotatingCoreSpool.add(tbBlade);
        else rotatingFanSpool.add(tbBlade);
      }
    }

    // --- (H) EXHAUST PLUG & CONE ---
    const exhaustConeGeom = new THREE.ConeGeometry(0.52, 1.8, 28);
    exhaustConeGeom.rotateZ(-Math.PI / 2);
    const exhaustCone = new THREE.Mesh(exhaustConeGeom, chromeShaftMat);
    exhaustCone.position.set(4.1, 0, 0);
    turbineGroup.add(exhaustCone);

    // --- (I) CENTRAL TITANIUM DRIVE SHAFT ---
    const shaftGeom = new THREE.CylinderGeometry(0.14, 0.14, 8.4, 18);
    shaftGeom.rotateZ(Math.PI / 2);
    const shaft = new THREE.Mesh(shaftGeom, chromeShaftMat);
    shaft.position.set(0, 0, 0);
    fanGroup.add(shaft);

    // --- 7. PARTICLE FLOW SYSTEMS ---
    // (A) Combustor Flame Core Particles
    const flameCount = 220;
    const flamePos = new Float32Array(flameCount * 3);
    for (let p = 0; p < flameCount; p++) {
      const radius = 0.5 + Math.random() * 0.28;
      const angle = Math.random() * Math.PI * 2;
      flamePos[p * 3] = 0.8 + Math.random() * 1.0;
      flamePos[p * 3 + 1] = Math.cos(angle) * radius;
      flamePos[p * 3 + 2] = Math.sin(angle) * radius;
    }
    const flameGeom = new THREE.BufferGeometry();
    flameGeom.setAttribute("position", new THREE.BufferAttribute(flamePos, 3));
    const flameMat = new THREE.PointsMaterial({
      color: 0xff7700,
      size: 0.18,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
    });
    const flameParticles = new THREE.Points(flameGeom, flameMat);
    combustorGroup.add(flameParticles);
    flameParticlesRef.current = flameParticles;

    // (B) Airflow Streamline Particles (Cyan Neon)
    const airCount = 360;
    const airPos = new Float32Array(airCount * 3);
    for (let a = 0; a < airCount; a++) {
      const isBypass = Math.random() > 0.4;
      const radius = isBypass ? 1.05 + Math.random() * 0.8 : 0.32 + Math.random() * 0.38;
      const angle = Math.random() * Math.PI * 2;
      airPos[a * 3] = -4.8 + Math.random() * 9.6;
      airPos[a * 3 + 1] = Math.cos(angle) * radius;
      airPos[a * 3 + 2] = Math.sin(angle) * radius;
    }
    const airGeom = new THREE.BufferGeometry();
    airGeom.setAttribute("position", new THREE.BufferAttribute(airPos, 3));
    const airMat = new THREE.PointsMaterial({
      color: 0x00f0ff,
      size: 0.09,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
    });
    const airflowParticles = new THREE.Points(airGeom, airMat);
    scene.add(airflowParticles);
    airflowParticlesRef.current = airflowParticles;

    // --- 8. 3D GLOWING SENSOR MARKERS IN 3D SPACE ---
    const markers: THREE.Group[] = [];
    PROBES.forEach(probe => {
      const markerGrp = new THREE.Group();
      markerGrp.position.set(probe.position[0], probe.position[1] + 1.2, probe.position[2]);

      // Glowing Sphere
      const sphereMat = new THREE.MeshBasicMaterial({
        color: probe.status === "Critical" ? 0xff4433 : probe.status === "Monitor" ? 0xffaa00 : 0x00e676,
      });
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), sphereMat);
      markerGrp.add(sphere);

      // Pulse Outer Ring
      const ringMat = new THREE.MeshBasicMaterial({
        color: probe.status === "Critical" ? 0xff4433 : probe.status === "Monitor" ? 0xffaa00 : 0x00e676,
        wireframe: true,
        transparent: true,
        opacity: 0.8,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 24), ringMat);
      ring.rotation.x = Math.PI / 2;
      markerGrp.add(ring);

      // Connecting Pin Line to Engine Component
      const lineGeom = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, -1.2, 0),
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x55aaff,
        transparent: true,
        opacity: 0.6,
      });
      const pinLine = new THREE.Line(lineGeom, lineMat);
      markerGrp.add(pinLine);

      engineMasterGroup.add(markerGrp);
      markers.push(markerGrp);
    });
    probeMarkersRef.current = markers;

    // --- 9. HIGH-TECH GLOWING CIRCULAR STUDIO STAND ON FLOOR ---
    const discGeom = new THREE.CylinderGeometry(4.8, 4.8, 0.05, 48);
    const discMat = new THREE.MeshStandardMaterial({
      color: 0x0a223c,
      metalness: 0.8,
      roughness: 0.3,
    });
    const standDisc = new THREE.Mesh(discGeom, discMat);
    standDisc.position.y = -2.3;
    scene.add(standDisc);

    const standRimGeom = new THREE.TorusGeometry(4.8, 0.04, 16, 48);
    standRimGeom.rotateX(Math.PI / 2);
    const standRim = new THREE.Mesh(standRimGeom, neonGlowEdgeMat);
    standRim.position.y = -2.28;
    scene.add(standRim);

    const gridHelper = new THREE.GridHelper(16, 32, 0x00d4ff, 0x143c68);
    gridHelper.position.y = -2.32;
    scene.add(gridHelper);

    // --- 10. INTERACTIVE MOUSE ORBIT CONTROLS ---
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;
    let targetRotY = 0.35;
    let targetRotX = 0.08;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const deltaX = e.clientX - prevMouseX;
      const deltaY = e.clientY - prevMouseY;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;

      targetRotY += deltaX * 0.008;
      targetRotX = Math.max(-0.7, Math.min(0.7, targetRotX + deltaY * 0.006));
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camera.position.z = Math.max(3.8, Math.min(11.0, camera.position.z + e.deltaY * 0.005));
    };

    container.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    container.addEventListener("wheel", onWheel, { passive: false });

    // --- 11. ANIMATION RENDER LOOP ---
    let animationFrameId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      // Rotate fan and compressor spools
      if (isRotating) {
        const speed = (rpmSpeed / 80) * delta * 16;
        if (rotatingFanRef.current) rotatingFanRef.current.rotation.x += speed;
        if (rotatingCoreRef.current) rotatingCoreRef.current.rotation.x += speed * 1.65;
      }

      // Smooth camera orbit
      engineMasterGroup.rotation.y += (targetRotY - engineMasterGroup.rotation.y) * 0.08;
      engineMasterGroup.rotation.x += (targetRotX - engineMasterGroup.rotation.x) * 0.08;

      // Animate 3D Sensor Probe Rings Pulsing
      probeMarkersRef.current.forEach((marker, idx) => {
        const ring = marker.children[1] as THREE.Mesh;
        if (ring) {
          const scale = 1.0 + Math.sin(elapsed * 4 + idx) * 0.25;
          ring.scale.set(scale, scale, scale);
        }
      });

      // Animate Airflow particles
      if (airflowParticlesRef.current && showAirflow) {
        const positions = airflowParticlesRef.current.geometry.attributes.position.array as Float32Array;
        for (let i = 0; i < airCount; i++) {
          positions[i * 3] += (rpmSpeed / 80) * 0.14;
          if (positions[i * 3] > 4.8) {
            positions[i * 3] = -4.8;
          }
        }
        airflowParticlesRef.current.geometry.attributes.position.needsUpdate = true;
      }

      // Animate Combustor flames
      if (flameParticlesRef.current) {
        const fPositions = flameParticlesRef.current.geometry.attributes.position.array as Float32Array;
        for (let p = 0; p < flameCount; p++) {
          fPositions[p * 3] += 0.045;
          if (fPositions[p * 3] > 1.9) {
            fPositions[p * 3] = 0.8;
          }
        }
        flameParticlesRef.current.geometry.attributes.position.needsUpdate = true;
        corePointLight.intensity = 5.0 + Math.sin(elapsed * 20) * 1.5;
      }

      renderer.render(scene, camera);
    };

    animate();

    // 12. RESIZE HANDLER
    const handleResize = () => {
      if (!container) return;
      const newW = container.clientWidth;
      const newH = container.clientHeight || (fullPage ? window.innerHeight - 90 : 440);
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      container.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      container.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
    };
  }, [fullPage]);

  // Adjust Exposure / Brightness in real-time
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.toneMappingExposure = brightness;
    }
  }, [brightness]);

  // Update Materials according to view mode
  useEffect(() => {
    const mats = materialsRef.current;
    if (!mats.fan) return;

    if (viewMode === "thermal") {
      (mats.fan as THREE.MeshStandardMaterial).color.setHex(0x0088ff);
      (mats.compressor as THREE.MeshStandardMaterial).color.setHex(0x00e5ff);
      (mats.combustor as THREE.MeshStandardMaterial).color.setHex(0xff2200);
      (mats.combustor as THREE.MeshStandardMaterial).emissiveIntensity = 2.5;
      (mats.turbine as THREE.MeshStandardMaterial).color.setHex(0xffaa00);
    } else if (viewMode === "wireframe") {
      Object.values(mats).forEach(m => {
        (m as any).wireframe = true;
      });
    } else if (viewMode === "studio") {
      Object.values(mats).forEach(m => {
        (m as any).wireframe = false;
      });
      (mats.fan as THREE.MeshStandardMaterial).color.setHex(0xffffff);
      (mats.cowl as THREE.MeshPhysicalMaterial).opacity = 0.9;
    } else {
      // Cutaway default
      Object.values(mats).forEach(m => {
        (m as any).wireframe = false;
      });
      (mats.fan as THREE.MeshStandardMaterial).color.setHex(0xebf2f8);
      (mats.compressor as THREE.MeshStandardMaterial).color.setHex(0x7fa4c6);
      (mats.cowl as THREE.MeshPhysicalMaterial).opacity = 0.38;
      (mats.combustor as THREE.MeshStandardMaterial).color.setHex(0xff4400);
      (mats.combustor as THREE.MeshStandardMaterial).emissiveIntensity = 1.4;
      (mats.turbine as THREE.MeshStandardMaterial).color.setHex(0xebb45c);
    }
  }, [viewMode]);

  // Exploded View Handling
  useEffect(() => {
    const grps = groupsRef.current;
    if (!grps.fan) return;
    const ef = explodeFactor;
    grps.fan.position.x = -ef * 2.0;
    grps.lpc.position.x = -ef * 0.9;
    grps.hpc.position.x = 0;
    grps.combustor.position.x = ef * 0.8;
    grps.turbine.position.x = ef * 2.2;
    grps.nacelle.position.y = ef * 1.5;
  }, [explodeFactor]);

  // Camera Presets
  const setCameraPreset = (preset: "iso" | "fan" | "combustor" | "exhaust" | "top") => {
    if (!cameraRef.current || !engineMasterGroupRef.current) return;
    const grp = engineMasterGroupRef.current;
    if (preset === "iso") {
      grp.rotation.set(0.08, 0.35, 0);
      cameraRef.current.position.set(0.8, 1.4, 6.2);
    } else if (preset === "fan") {
      grp.rotation.set(0, 1.45, 0);
      cameraRef.current.position.set(-3.5, 0.4, 4.5);
    } else if (preset === "combustor") {
      grp.rotation.set(0.1, 0.2, 0);
      cameraRef.current.position.set(0.9, 0.6, 3.8);
    } else if (preset === "exhaust") {
      grp.rotation.set(0, -1.35, 0);
      cameraRef.current.position.set(4.0, 0.5, 4.5);
    } else if (preset === "top") {
      grp.rotation.set(1.45, 0, 0);
      cameraRef.current.position.set(0, 6.5, 0.1);
    }
  };

  return (
    <div
      className={`turbine-3d-root ${fullPage ? "turbine-3d-root--fullscreen" : ""}`}
      style={{
        position: "relative",
        width: "100%",
        height: fullPage ? "calc(100vh - 120px)" : "480px",
        background: "radial-gradient(circle at 50% 40%, #0d284a 0%, #051325 70%, #030a14 100%)",
        borderRadius: fullPage ? "0" : "6px",
        overflow: "hidden",
        border: "1px solid #1c4b78",
        boxShadow: "0 12px 40px rgba(3, 10, 20, 0.6)",
      }}
    >
      {/* 3D WebGL Canvas */}
      <div ref={mountRef} style={{ width: "100%", height: "100%", cursor: "grab" }} />

      {/* Top Left Cockpit HUD Overlay */}
      <div style={{ position: "absolute", top: "18px", left: "22px", zIndex: 10, pointerEvents: "none" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
          <span className="pulse-dot" style={{ background: "#00e5ff", boxShadow: "0 0 10px #00e5ff" }} />
          <span className="eyebrow" style={{ color: "#00e5ff", margin: 0, textShadow: "0 0 8px rgba(0,229,255,0.6)" }}>
            High-Fidelity 3D Turbofan Digital Twin Stand
          </span>
        </div>
        <h3 style={{ margin: 0, color: "#ffffff", fontFamily: "Barlow Condensed, sans-serif", fontSize: "24px", letterSpacing: "0.03em", textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>
          Turbofan Engine {engineId} · CFM LEAP-1A / INCOM-T65
        </h3>
        <p style={{ margin: "3px 0 0", color: "#8ab4d8", fontSize: "11px" }}>
          Interactive 360° Inspection · Click 3D Probe Pins · Full Telemetry Stream
        </p>
      </div>

      {/* Top Right Controls (Exit Fullscreen + Camera Presets) */}
      <div style={{ position: "absolute", top: "18px", right: "22px", zIndex: 10, display: "flex", gap: "8px" }}>
        {/* Camera Preset Toolbar */}
        <div style={{ display: "flex", gap: "4px", background: "rgba(5, 23, 44, 0.9)", padding: "4px 8px", borderRadius: "5px", border: "1px solid #23588a", backdropFilter: "blur(8px)" }}>
          <button className="outline-button" style={{ minHeight: "24px", fontSize: "9px", padding: "0 6px" }} onClick={() => setCameraPreset("iso")}>
            <Camera size={11} /> 3/4 View
          </button>
          <button className="outline-button" style={{ minHeight: "24px", fontSize: "9px", padding: "0 6px" }} onClick={() => setCameraPreset("fan")}>
            Fan Intake
          </button>
          <button className="outline-button" style={{ minHeight: "24px", fontSize: "9px", padding: "0 6px" }} onClick={() => setCameraPreset("combustor")}>
            Combustor
          </button>
          <button className="outline-button" style={{ minHeight: "24px", fontSize: "9px", padding: "0 6px" }} onClick={() => setCameraPreset("exhaust")}>
            Exhaust
          </button>
          <button className="outline-button" style={{ minHeight: "24px", fontSize: "9px", padding: "0 6px" }} onClick={() => setCameraPreset("top")}>
            Top Down
          </button>
        </div>

        {fullPage && onCloseFullPage && (
          <button
            className="primary-button"
            style={{ background: "#062d59", border: "1px solid #52b7e8" }}
            onClick={onCloseFullPage}
          >
            <Minimize2 size={14} /> Exit Fullscreen
          </button>
        )}
      </div>

      {/* Left Vertical Sensor Station Selectors */}
      <div style={{ position: "absolute", top: "86px", left: "22px", display: "flex", flexDirection: "column", gap: "6px", zIndex: 10 }}>
        {PROBES.map(probe => (
          <button
            key={probe.id}
            onClick={() => setActiveProbe(probe)}
            style={{
              background: activeProbe?.id === probe.id ? "rgba(10, 48, 88, 0.95)" : "rgba(4, 18, 34, 0.8)",
              border: `1.5px solid ${activeProbe?.id === probe.id ? "#00e5ff" : "#1c4a75"}`,
              borderRadius: "5px",
              padding: "6px 10px",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "11px",
              textAlign: "left",
              backdropFilter: "blur(6px)",
              boxShadow: activeProbe?.id === probe.id ? "0 0 14px rgba(0, 229, 255, 0.4)" : "none",
              transition: "all 0.15s",
            }}
          >
            <span
              style={{
                width: "18px",
                height: "18px",
                borderRadius: "50%",
                background: probe.status === "Critical" ? "#b84d4a" : probe.status === "Monitor" ? "#d58a24" : "#177a63",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "9px",
                fontWeight: 800,
                color: "#ffffff",
              }}
            >
              {probe.id}
            </span>
            <span>{probe.name}</span>
            <span style={{ marginLeft: "auto", color: "#52b7e8", fontFamily: "monospace", fontWeight: 700 }}>{probe.temp}</span>
          </button>
        ))}
      </div>

      {/* Right Selected Probe Telemetry Inspector Box */}
      {activeProbe && (
        <div
          style={{
            position: "absolute",
            top: "86px",
            right: "22px",
            width: "280px",
            background: "rgba(5, 23, 44, 0.94)",
            border: "1.5px solid #286095",
            borderRadius: "7px",
            padding: "16px",
            color: "#ffffff",
            zIndex: 10,
            backdropFilter: "blur(10px)",
            boxShadow: "0 16px 40px rgba(0,0,0,0.6)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <span className="eyebrow" style={{ color: "#00e5ff", margin: 0, textShadow: "0 0 8px rgba(0,229,255,0.6)" }}>
              {activeProbe.station} · Telemetry Probe
            </span>
            <span className={`status-badge status-badge--${activeProbe.status.toLowerCase()}`}>
              {activeProbe.status}
            </span>
          </div>
          <h4 style={{ margin: "0 0 8px", fontSize: "14px", color: "#ffffff", fontFamily: "Barlow Condensed, sans-serif" }}>
            {activeProbe.name}
          </h4>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", margin: "10px 0", background: "rgba(9, 36, 68, 0.7)", padding: "10px", borderRadius: "5px", border: "1px solid #1c4e7c" }}>
            <div>
              <span style={{ fontSize: "8px", color: "#8ab4d8", textTransform: "uppercase", display: "block" }}>Temp (T48/EGT)</span>
              <strong style={{ fontSize: "15px", color: activeProbe.status === "Critical" ? "#ff5544" : "#ffffff" }}>{activeProbe.temp}</strong>
            </div>
            <div>
              <span style={{ fontSize: "8px", color: "#8ab4d8", textTransform: "uppercase", display: "block" }}>Pressure (P30)</span>
              <strong style={{ fontSize: "15px", color: "#00e5ff" }}>{activeProbe.pressure}</strong>
            </div>
          </div>
          <p style={{ margin: "0", fontSize: "11px", color: "#b0ccdf", lineHeight: 1.5 }}>{activeProbe.desc}</p>
          <div style={{ marginTop: "12px", paddingTop: "10px", borderTop: "1px solid #204c77", display: "flex", justifyContent: "space-between", fontSize: "10px", color: "#8cb2d4" }}>
            <span>Variance: <strong style={{ color: activeProbe.status === "Critical" ? "#ff5544" : "#ffffff" }}>{activeProbe.variance}</strong></span>
            <span>Signal: 50 Hz Live</span>
          </div>
        </div>
      )}

      {/* Bottom Inspection & Visual Toolbars */}
      <div
        style={{
          position: "absolute",
          bottom: "18px",
          left: "22px",
          right: "22px",
          zIndex: 10,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px",
          pointerEvents: "auto",
        }}
      >
        {/* Shading & View Mode Selectors */}
        <div style={{ display: "flex", gap: "6px", background: "rgba(5, 23, 44, 0.92)", padding: "6px 10px", borderRadius: "6px", border: "1.5px solid #24588a", backdropFilter: "blur(8px)" }}>
          <button
            className={`outline-button ${viewMode === "cutaway" ? "primary-button" : ""}`}
            style={{ minHeight: "28px", fontSize: "10px", padding: "0 10px" }}
            onClick={() => setViewMode("cutaway")}
          >
            <Compass size={13} /> Cutaway HUD
          </button>
          <button
            className={`outline-button ${viewMode === "thermal" ? "primary-button" : ""}`}
            style={{ minHeight: "28px", fontSize: "10px", padding: "0 10px" }}
            onClick={() => setViewMode("thermal")}
          >
            <Flame size={13} color="#ff6600" /> Thermal Gradient
          </button>
          <button
            className={`outline-button ${viewMode === "wireframe" ? "primary-button" : ""}`}
            style={{ minHeight: "28px", fontSize: "10px", padding: "0 10px" }}
            onClick={() => setViewMode("wireframe")}
          >
            <Layers size={13} /> CAD Wireframe
          </button>
          <button
            className={`outline-button ${explodeFactor > 0 ? "primary-button" : ""}`}
            style={{ minHeight: "28px", fontSize: "10px", padding: "0 10px" }}
            onClick={() => setExplodeFactor(explodeFactor > 0 ? 0 : 0.85)}
          >
            <Sliders size={13} /> {explodeFactor > 0 ? "Reassemble Engine" : "Exploded Subsystems"}
          </button>
        </div>

        {/* Dynamic RPM, Airflow, and Brightness Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: "14px", background: "rgba(5, 23, 44, 0.92)", padding: "6px 14px", borderRadius: "6px", border: "1.5px solid #24588a", backdropFilter: "blur(8px)", color: "#ffffff", fontSize: "11px" }}>
          {/* Rotation Toggle */}
          <button
            style={{ background: "transparent", color: "#00e5ff", border: 0, padding: 0, display: "flex", alignItems: "center" }}
            onClick={() => setIsRotating(!isRotating)}
            title={isRotating ? "Pause Spool Rotation" : "Resume Spool Rotation"}
          >
            {isRotating ? <Pause size={17} /> : <Play size={17} />}
          </button>

          {/* RPM Slider */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Gauge size={14} color="#00e5ff" />
            <span>N1 Speed: <strong style={{ color: "#00e5ff" }}>{rpmSpeed.toFixed(1)}%</strong></span>
            <input
              type="range"
              min="0"
              max="115"
              value={rpmSpeed}
              onChange={e => setRpmSpeed(Number(e.target.value))}
              style={{ width: "75px", accentColor: "#00e5ff" }}
            />
          </div>

          {/* Airflow Toggle */}
          <button
            style={{ background: "transparent", color: showAirflow ? "#00f0ff" : "#607890", border: 0, padding: 0, display: "flex", alignItems: "center", gap: "5px" }}
            onClick={() => setShowAirflow(!showAirflow)}
            title="Toggle Streamline Airflow Particles"
          >
            <Wind size={14} /> Airflow
          </button>

          {/* Brightness / Exposure Slider */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px", borderLeft: "1px solid #1c4873", paddingLeft: "10px" }}>
            <Sun size={14} color="#ffcc00" />
            <span>Light:</span>
            <input
              type="range"
              min="0.8"
              max="2.5"
              step="0.1"
              value={brightness}
              onChange={e => setBrightness(Number(e.target.value))}
              style={{ width: "60px", accentColor: "#ffcc00" }}
              title="Adjust Studio Lighting Intensity"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
