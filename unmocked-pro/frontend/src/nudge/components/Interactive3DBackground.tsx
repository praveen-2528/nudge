'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Interactive3DBackgroundProps {
  accumulatedSeconds: number;
  isTimerRunning: boolean;
  theme?: 'offwhite' | 'deepsage';
}

// ========================================================
// 1. PROCEDURAL SHAN SHUI DISTANT MOUNTAIN TEXTURE
// Soft atmospheric gradient peaks fading into off-white sky mist
// ========================================================
function createMountainTexture(layer: 'far' | 'mid' | 'near', theme: 'offwhite' | 'deepsage'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 2048, 768);
  ctx.beginPath();
  ctx.moveTo(0, 768);

  const isLight = theme === 'offwhite';

  if (layer === 'far') {
    // Grand, towering distant peaks fading high in the mist
    ctx.lineTo(0, 480);
    ctx.bezierCurveTo(220, 310, 340, 190, 500, 240);
    ctx.bezierCurveTo(660, 290, 780, 410, 940, 330);
    ctx.bezierCurveTo(1100, 260, 1240, 160, 1420, 210);
    ctx.bezierCurveTo(1600, 260, 1760, 380, 2048, 300);
    ctx.lineTo(2048, 768);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, 160, 0, 768);
    if (isLight) {
      grad.addColorStop(0, 'rgba(142, 162, 148, 0.72)');   // Distant mountain sage
      grad.addColorStop(0.35, 'rgba(178, 195, 183, 0.55)'); // Misty sage slope
      grad.addColorStop(0.7, 'rgba(218, 228, 221, 0.3)');   // Atmospheric haze
      grad.addColorStop(1, 'rgba(245, 241, 232, 0.0)');    // Fades into off-white sky mist
    } else {
      grad.addColorStop(0, 'rgba(65, 88, 72, 0.85)');
      grad.addColorStop(0.4, 'rgba(42, 58, 48, 0.6)');
      grad.addColorStop(1, 'rgba(18, 25, 20, 0.0)');
    }
    ctx.fillStyle = grad;
    ctx.fill();
  } else if (layer === 'mid') {
    // Staggered midground mountain ridges with passes
    ctx.lineTo(0, 560);
    ctx.bezierCurveTo(180, 440, 310, 340, 430, 370);
    ctx.bezierCurveTo(590, 410, 710, 500, 870, 420);
    ctx.bezierCurveTo(1030, 350, 1180, 280, 1340, 330);
    ctx.bezierCurveTo(1500, 380, 1690, 470, 1870, 390);
    ctx.bezierCurveTo(1960, 360, 2010, 400, 2048, 430);
    ctx.lineTo(2048, 768);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, 280, 0, 768);
    if (isLight) {
      grad.addColorStop(0, 'rgba(102, 128, 110, 0.82)');   // Mid mountain sage
      grad.addColorStop(0.4, 'rgba(138, 162, 145, 0.62)');
      grad.addColorStop(0.75, 'rgba(195, 212, 201, 0.3)');
      grad.addColorStop(1, 'rgba(245, 241, 232, 0.0)');
    } else {
      grad.addColorStop(0, 'rgba(50, 72, 57, 0.9)');
      grad.addColorStop(0.45, 'rgba(32, 48, 38, 0.65)');
      grad.addColorStop(1, 'rgba(18, 25, 20, 0.0)');
    }
    ctx.fillStyle = grad;
    ctx.fill();
  } else {
    // Closer rolling foothills
    ctx.lineTo(0, 620);
    ctx.bezierCurveTo(160, 540, 290, 460, 450, 490);
    ctx.bezierCurveTo(630, 520, 760, 610, 920, 550);
    ctx.bezierCurveTo(1080, 500, 1230, 430, 1390, 470);
    ctx.bezierCurveTo(1550, 510, 1710, 590, 1890, 530);
    ctx.bezierCurveTo(1980, 490, 2020, 530, 2048, 560);
    ctx.lineTo(2048, 768);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, 430, 0, 768);
    if (isLight) {
      grad.addColorStop(0, 'rgba(74, 104, 82, 0.88)');    // Near foothills deep sage
      grad.addColorStop(0.45, 'rgba(108, 138, 116, 0.65)');
      grad.addColorStop(0.8, 'rgba(170, 192, 177, 0.28)');
      grad.addColorStop(1, 'rgba(245, 241, 232, 0.0)');
    } else {
      grad.addColorStop(0, 'rgba(40, 58, 45, 0.95)');
      grad.addColorStop(0.5, 'rgba(25, 38, 29, 0.7)');
      grad.addColorStop(1, 'rgba(18, 25, 20, 0.0)');
    }
    ctx.fillStyle = grad;
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  return texture;
}

// ========================================================
// 2. REALISTIC BOTANICAL LEAF TEXTURE GENERATOR
// ========================================================
function createBotanicalLeafTexture(type: 'sage' | 'tomato' | 'offwhite'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 512);

  function drawLeafShape() {
    ctx.beginPath();
    ctx.moveTo(256, 490);
    ctx.lineTo(256, 435);
    ctx.bezierCurveTo(175, 415, 120, 290, 150, 160);
    ctx.bezierCurveTo(165, 95, 225, 40, 256, 18);
    ctx.bezierCurveTo(287, 40, 347, 95, 362, 160);
    ctx.bezierCurveTo(392, 290, 337, 415, 256, 435);
    ctx.closePath();
  }

  drawLeafShape();
  const baseGrad = ctx.createLinearGradient(256, 490, 256, 18);

  if (type === 'sage') {
    baseGrad.addColorStop(0, '#38563e');
    baseGrad.addColorStop(0.25, '#4b7052');
    baseGrad.addColorStop(0.65, '#5c8465');
    baseGrad.addColorStop(0.9, '#759e7e');
    baseGrad.addColorStop(1, '#8eb497');
  } else if (type === 'tomato') {
    baseGrad.addColorStop(0, '#8e2313');
    baseGrad.addColorStop(0.25, '#b9341f');
    baseGrad.addColorStop(0.6, '#e04832');
    baseGrad.addColorStop(0.85, '#ea5e48');
    baseGrad.addColorStop(1, '#f77d68');
  } else {
    baseGrad.addColorStop(0, '#c7c0b0');
    baseGrad.addColorStop(0.25, '#dcd5c4');
    baseGrad.addColorStop(0.65, '#ede6d6');
    baseGrad.addColorStop(0.9, '#f7f2e5');
    baseGrad.addColorStop(1, '#fdfbf6');
  }

  ctx.fillStyle = baseGrad;
  ctx.fill();

  ctx.lineWidth = 2.5;
  ctx.strokeStyle = type === 'tomato' ? 'rgba(255,140,120,0.4)' : type === 'sage' ? 'rgba(175,220,190,0.35)' : 'rgba(255,255,255,0.45)';
  ctx.stroke();

  ctx.save();
  drawLeafShape();
  ctx.clip();

  // Central Midrib Spine
  ctx.beginPath();
  ctx.moveTo(256, 490);
  ctx.quadraticCurveTo(255, 250, 256, 22);
  ctx.lineWidth = 5;
  ctx.strokeStyle = type === 'tomato' ? '#f5a698' : type === 'sage' ? '#bad8c1' : '#ffffff';
  ctx.lineCap = 'round';
  ctx.stroke();

  // Lateral branching veins
  const veinCount = 10;
  const veinColor = type === 'tomato' ? 'rgba(255,190,180,0.55)' : type === 'sage' ? 'rgba(195,230,205,0.55)' : 'rgba(255,255,255,0.65)';

  for (let i = 0; i < veinCount; i++) {
    const t = (i + 1) / (veinCount + 1);
    const startY = 440 - t * 390;
    const spread = (1 - Math.pow(t - 0.45, 2) * 2.8) * 88;
    const liftY = 28 + t * 18;

    ctx.lineWidth = 1.8 * (1 - t * 0.4);
    ctx.strokeStyle = veinColor;

    ctx.beginPath();
    ctx.moveTo(256, startY);
    ctx.quadraticCurveTo(256 - spread * 0.5, startY - liftY * 0.4, 256 - spread, startY - liftY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(256, startY);
    ctx.quadraticCurveTo(256 + spread * 0.5, startY - liftY * 0.4, 256 + spread, startY - liftY);
    ctx.stroke();
  }

  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return texture;
}

// 3D Curved Leaf Geometry
function createRealCurvedLeafGeometry(): THREE.BufferGeometry {
  const width = 0.85;
  const height = 1.95;
  const segX = 14;
  const segY = 22;

  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const normX = x / (width / 2);
    const normY = y / (height / 2);

    let z = (1.0 - Math.abs(normX)) * 0.15;
    z += Math.sin((normY + 1.0) * 0.5 * Math.PI) * 0.20;
    z += Math.sin(normY * 8.0) * Math.cos(normX * 5.0) * 0.03;

    pos.setZ(i, z);
  }

  geo.computeVertexNormals();
  return geo;
}

export default function Interactive3DBackground({
  accumulatedSeconds,
  isTimerRunning,
  theme = 'offwhite',
}: Interactive3DBackgroundProps) {
  const bgContainerRef = useRef<HTMLDivElement>(null);
  const fgContainerRef = useRef<HTMLDivElement>(null);

  const runningRef = useRef(isTimerRunning);
  const timeRef = useRef(accumulatedSeconds);

  runningRef.current = isTimerRunning;
  timeRef.current = accumulatedSeconds;

  useEffect(() => {
    const bgContainer = bgContainerRef.current;
    const fgContainer = fgContainerRef.current;
    if (!bgContainer || !fgContainer) return;

    // ========================================================
    // 1. PALETTE & TEXTURES
    // ========================================================
    const sageHex = 0x52795d;
    const tomatoHex = 0xe24a33;

    const texSage = createBotanicalLeafTexture('sage');
    const texTomato = createBotanicalLeafTexture('tomato');
    const texOffWhite = createBotanicalLeafTexture('offwhite');

    const leafGeo = createRealCurvedLeafGeometry();

    const leafMats = [
      new THREE.MeshStandardMaterial({
        map: texSage,
        transparent: true,
        alphaTest: 0.08,
        roughness: 0.45,
        metalness: 0.05,
        side: THREE.DoubleSide,
      }),
      new THREE.MeshStandardMaterial({
        map: texTomato,
        transparent: true,
        alphaTest: 0.08,
        roughness: 0.42,
        metalness: 0.08,
        side: THREE.DoubleSide,
      }),
      new THREE.MeshStandardMaterial({
        map: texOffWhite,
        transparent: true,
        alphaTest: 0.08,
        roughness: 0.55,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
    ];

    // ========================================================
    // 2. BACKGROUND 3D SCENE: MOUNTAINS, GROUND & BAMBOO
    // ========================================================
    const bgScene = new THREE.Scene();

    const bgCamera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / window.innerHeight,
      0.1,
      140
    );
    // Camera is calmly positioned looking toward the horizon (stable, no mouse jerk)
    bgCamera.position.set(0, 0.4, 14);
    bgCamera.lookAt(0, 0.4, 0);

    const bgFogColor = theme === 'offwhite' ? 0xf5efe5 : 0x121915;
    bgScene.fog = new THREE.Fog(bgFogColor, 18.0, 60.0);

    const bgRenderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    bgRenderer.setSize(window.innerWidth, window.innerHeight);
    bgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    bgRenderer.setClearColor(0x000000, 0);
    bgContainer.appendChild(bgRenderer.domElement);

    // Natural Atmospheric Sun & Ambient Light
    const isLightTheme = theme === 'offwhite';
    const keySun = new THREE.DirectionalLight(0xfff6ea, isLightTheme ? 1.45 : 1.75);
    keySun.position.set(8, 18, 10);
    bgScene.add(keySun);

    const skyFill = new THREE.DirectionalLight(
      isLightTheme ? 0xd5e3da : 0xe4f1e8,
      isLightTheme ? 0.75 : 1.05
    );
    skyFill.position.set(-8, 10, -6);
    bgScene.add(skyFill);

    const hemiLight = new THREE.HemisphereLight(
      isLightTheme ? 0xffffff : 0xd5e6da,
      isLightTheme ? 0xe2e8dc : 0x45604c,
      isLightTheme ? 1.25 : 1.15
    );
    bgScene.add(hemiLight);

    // Gentle Tomato Red Firefly Point Light
    const fireflyLight = new THREE.PointLight(tomatoHex, 2.2, 14);
    fireflyLight.position.set(-3, 1, 3);
    bgScene.add(fireflyLight);

    // --------------------------------------------------------
    // 2A. DISTANT SHAN SHUI MOUNTAINS (Gradient Silhouettes)
    // --------------------------------------------------------
    const texFarMtn = createMountainTexture('far', theme);
    const texMidMtn = createMountainTexture('mid', theme);
    const texNearMtn = createMountainTexture('near', theme);

    const mtnPlaneFar = new THREE.Mesh(
      new THREE.PlaneGeometry(84, 32),
      new THREE.MeshBasicMaterial({
        map: texFarMtn,
        transparent: true,
        depthWrite: false,
      })
    );
    mtnPlaneFar.position.set(0, 4.6, -38);
    bgScene.add(mtnPlaneFar);

    const mtnPlaneMid = new THREE.Mesh(
      new THREE.PlaneGeometry(72, 26),
      new THREE.MeshBasicMaterial({
        map: texMidMtn,
        transparent: true,
        depthWrite: false,
      })
    );
    mtnPlaneMid.position.set(0, 2.4, -26);
    bgScene.add(mtnPlaneMid);

    const mtnPlaneNear = new THREE.Mesh(
      new THREE.PlaneGeometry(58, 20),
      new THREE.MeshBasicMaterial({
        map: texNearMtn,
        transparent: true,
        depthWrite: false,
      })
    );
    mtnPlaneNear.position.set(0, 0.4, -16);
    bgScene.add(mtnPlaneNear);

    // --------------------------------------------------------
    // 2B. ROLLING GROUND TERRAIN (Roots the bamboo firmly in the earth)
    // --------------------------------------------------------
    const groundGeo = new THREE.PlaneGeometry(65, 36, 40, 32);
    groundGeo.rotateX(-Math.PI / 2);

    const gPos = groundGeo.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
      const gx = gPos.getX(i);
      const gz = gPos.getZ(i);
      // Natural mounds under the bamboo thickets on the left and right flanks
      let gy = Math.sin(gx * 0.12) * 0.3 + Math.cos(gz * 0.18) * 0.2;
      if (gx < -4) gy += Math.exp(-Math.pow(gx + 8.5, 2) * 0.035) * 0.7;
      if (gx > 4) gy += Math.exp(-Math.pow(gx - 8.5, 2) * 0.035) * 0.7;
      gPos.setY(i, gy);
    }
    groundGeo.computeVertexNormals();

    const groundCanvas = document.createElement('canvas');
    groundCanvas.width = 1024;
    groundCanvas.height = 1024;
    const gCtx = groundCanvas.getContext('2d')!;
    const gGrad = gCtx.createLinearGradient(0, 1024, 0, 0);
    if (theme === 'offwhite') {
      gGrad.addColorStop(0, '#53725b');   // Sage moss near foreground
      gGrad.addColorStop(0.35, '#829d8a'); // Grassy sage
      gGrad.addColorStop(0.7, '#c6d3c7');  // Misty earth
      gGrad.addColorStop(1, '#ebe4d5');    // Blends into off-white background mist
    } else {
      gGrad.addColorStop(0, '#1a261e');
      gGrad.addColorStop(0.5, '#25352a');
      gGrad.addColorStop(1, '#111713');
    }
    gCtx.fillStyle = gGrad;
    gCtx.fillRect(0, 0, 1024, 1024);

    const groundTex = new THREE.CanvasTexture(groundCanvas);
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.75,
      metalness: 0.02,
    });

    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.position.set(0, -4.5, -4);
    bgScene.add(groundMesh);

    // --------------------------------------------------------
    // 2C. 3D BAMBOO GROVE (Rooted in the ground, swaying to AIR/WIND)
    // --------------------------------------------------------
    interface BambooStalk {
      group: THREE.Group;
      baseX: number;
      baseZ: number;
      baseLean: number;
      swayPhase: number;
      swaySpeed: number;
      branchGroups: THREE.Group[];
    }

    const bambooStalks: BambooStalk[] = [];

    const culmConfigs = isLightTheme
      ? [
          { color: 0x4d7156, roughness: 0.38, metalness: 0.08, emissive: 0x000000, emissiveIntensity: 0 },
          { color: 0x5b8265, roughness: 0.42, metalness: 0.05, emissive: 0x000000, emissiveIntensity: 0 },
          { color: 0x729a7c, roughness: 0.45, metalness: 0.04, emissive: 0x000000, emissiveIntensity: 0 },
        ]
      : [
          // Luminous pale celadon & moonlit ivory-sage culms so bamboo stands out cleanly in Deep Sage
          { color: 0xb4cfb9, roughness: 0.36, metalness: 0.06, emissive: 0x263a2c, emissiveIntensity: 0.24 },
          { color: 0xcbe1cf, roughness: 0.40, metalness: 0.04, emissive: 0x2c4232, emissiveIntensity: 0.22 },
          { color: 0xdfece1, roughness: 0.42, metalness: 0.03, emissive: 0x324b39, emissiveIntensity: 0.20 },
        ];

    const culmMaterials = culmConfigs.map(cfg => new THREE.MeshStandardMaterial(cfg));

    const bambooMatNode = new THREE.MeshStandardMaterial({
      color: isLightTheme ? 0x93b39b : 0xeaf3ec,
      roughness: 0.3,
      metalness: 0.12,
      emissive: isLightTheme ? 0x000000 : 0x354d3b,
      emissiveIntensity: isLightTheme ? 0 : 0.22,
    });

    const bambooFoliageMat = new THREE.MeshStandardMaterial({
      map: isLightTheme ? texSage : texOffWhite,
      color: isLightTheme ? 0xffffff : 0xd3e6d6,
      transparent: true,
      alphaTest: 0.08,
      roughness: 0.4,
      emissive: isLightTheme ? 0x000000 : 0x2e4635,
      emissiveIntensity: isLightTheme ? 0 : 0.22,
      side: THREE.DoubleSide,
    });

    function createBambooStalk(
      x: number,
      z: number,
      height = 18,
      stalkRadius = 0.15,
      leanZ = 0,
      matIndex = 0
    ): BambooStalk {
      const group = new THREE.Group();
      // Planted firmly at ground height y = -4.5
      group.position.set(x, -4.5, z);
      group.rotation.z = leanZ;

      const segmentHeight = 1.35;
      const numSegments = Math.floor(height / segmentHeight);
      const culmMat = culmMaterials[matIndex % culmMaterials.length];
      const branchGroups: THREE.Group[] = [];

      // Ground anchor collar (prevents any visual gap into the soil)
      const baseGeo = new THREE.CylinderGeometry(stalkRadius * 1.15, stalkRadius * 1.25, 0.9, 16);
      const baseMesh = new THREE.Mesh(baseGeo, culmMat);
      baseMesh.position.y = -0.4;
      group.add(baseMesh);

      for (let s = 0; s < numSegments; s++) {
        const segY = s * segmentHeight;
        const taper = 1.0 - (s / numSegments) * 0.38;
        const radiusBottom = stalkRadius * taper;
        const radiusTop = stalkRadius * taper * 0.96;

        const culmGeo = new THREE.CylinderGeometry(
          radiusTop,
          radiusBottom,
          segmentHeight - 0.04,
          16
        );
        const culmMesh = new THREE.Mesh(culmGeo, culmMat);
        culmMesh.position.y = segY + segmentHeight / 2;
        group.add(culmMesh);

        // Nodal joint ring
        const nodeGeo = new THREE.TorusGeometry(radiusTop * 1.06, 0.022, 10, 20);
        nodeGeo.rotateX(Math.PI / 2);
        const nodeMesh = new THREE.Mesh(nodeGeo, bambooMatNode);
        nodeMesh.position.y = segY + segmentHeight;
        group.add(nodeMesh);

        // Lateral branches and bamboo leaf fans
        if (s >= 3 && s % 2 === 1) {
          const branchCount = s > 6 ? 2 : 1;
          for (let b = 0; b < branchCount; b++) {
            const branchGroup = new THREE.Group();
            branchGroup.position.y = segY + segmentHeight;
            const branchAngle = (b * Math.PI) + (s * 0.85);
            branchGroup.rotation.y = branchAngle;
            branchGroup.rotation.z = 0.65 + (s / numSegments) * 0.2;

            const branchLength = 1.2 + (1.0 - s / numSegments) * 0.5;
            const twigGeo = new THREE.CylinderGeometry(0.012, 0.022, branchLength, 6);
            twigGeo.translate(0, branchLength / 2, 0);
            const twigMesh = new THREE.Mesh(twigGeo, culmMat);
            branchGroup.add(twigMesh);

            const leavesPerBranch = 4;
            for (let l = 0; l < leavesPerBranch; l++) {
              const leafMesh = new THREE.Mesh(leafGeo, bambooFoliageMat);
              const leafScale = 0.38 + (l % 2) * 0.08;
              leafMesh.scale.set(leafScale, leafScale, leafScale);
              const fanAngle = (l - (leavesPerBranch - 1) / 2) * 0.28;
              leafMesh.position.set(
                (l - 1.5) * 0.14,
                branchLength - 0.15 + l * 0.1,
                (l % 2 === 0 ? 0.06 : -0.06)
              );
              leafMesh.rotation.set(
                -0.35 + fanAngle * 0.3,
                fanAngle,
                -0.7 - fanAngle * 0.5
              );
              branchGroup.add(leafMesh);
            }

            group.add(branchGroup);
            branchGroups.push(branchGroup);
          }
        }
      }

      bgScene.add(group);

      return {
        group,
        baseX: x,
        baseZ: z,
        baseLean: leanZ,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.8 + Math.random() * 0.4,
        branchGroups,
      };
    }

    // Natural grove framing left and right flanks, keeping central corridor open
    const groveLayout = [
      // Left cluster (foreground & midground rooted in earth)
      { x: -10.5, z: 2.2, h: 20, r: 0.17, lean: -0.03, mat: 0 },
      { x: -8.8,  z: 0.8, h: 18, r: 0.15, lean: 0.02,  mat: 1 },
      { x: -7.2,  z: -1.0, h: 17, r: 0.14, lean: -0.02, mat: 2 },
      { x: -9.5,  z: -2.2, h: 19, r: 0.16, lean: 0.04,  mat: 0 },
      { x: -6.4,  z: -3.2, h: 16, r: 0.13, lean: -0.01, mat: 1 },
      { x: -8.0,  z: -4.5, h: 18, r: 0.14, lean: 0.02,  mat: 2 },
      { x: -11.2, z: -5.5, h: 21, r: 0.17, lean: -0.04, mat: 0 },

      // Right cluster (foreground & midground rooted in earth)
      { x: 7.2,   z: -0.8, h: 17, r: 0.14, lean: 0.02,  mat: 1 },
      { x: 8.6,   z: 1.0, h: 18, r: 0.15, lean: -0.03, mat: 0 },
      { x: 10.4,  z: 2.4, h: 20, r: 0.17, lean: 0.03,  mat: 2 },
      { x: 6.5,   z: -3.0, h: 16, r: 0.13, lean: 0.01,  mat: 1 },
      { x: 9.2,   z: -2.0, h: 19, r: 0.16, lean: -0.02, mat: 0 },
      { x: 7.8,   z: -4.2, h: 17, r: 0.14, lean: 0.03,  mat: 2 },
      { x: 10.8,  z: -5.2, h: 20, r: 0.17, lean: -0.02, mat: 0 },

      // Distant bamboo shoots in the midground mist (framing the flanks)
      { x: -5.8,  z: -8.5, h: 18, r: 0.12, lean: 0.02,  mat: 1 },
      { x: -4.2,  z: -11.0, h: 17, r: 0.10, lean: -0.01, mat: 2 },
      { x: 4.2,   z: -11.0, h: 17, r: 0.10, lean: 0.02,  mat: 1 },
      { x: 5.8,   z: -8.5, h: 18, r: 0.11, lean: -0.02, mat: 0 },
    ];

    groveLayout.forEach(b => {
      const stalk = createBambooStalk(b.x, b.z, b.h, b.r, b.lean, b.mat);
      bambooStalks.push(stalk);
    });

    // Ambient floating spores in the air
    const moteCount = 70;
    const moteGeo = new THREE.BufferGeometry();
    const motePos = new Float32Array(moteCount * 3);
    const moteColors = new Float32Array(moteCount * 3);
    const cSage = new THREE.Color(sageHex);
    const cTomato = new THREE.Color(tomatoHex);
    const cOffWhite = new THREE.Color(0xdad4c5);

    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 30;
      motePos[i * 3 + 1] = -4 + Math.random() * 12;
      motePos[i * 3 + 2] = -6 + Math.random() * 14;

      const r = Math.random();
      let c = cSage;
      if (r > 0.8) c = cTomato;
      else if (r > 0.55) c = cOffWhite;

      moteColors[i * 3] = c.r;
      moteColors[i * 3 + 1] = c.g;
      moteColors[i * 3 + 2] = c.b;
    }
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    moteGeo.setAttribute('color', new THREE.BufferAttribute(moteColors, 3));
    const motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({
        size: 0.13,
        vertexColors: true,
        transparent: true,
        opacity: theme === 'offwhite' ? 0.55 : 0.75,
      })
    );
    bgScene.add(motes);

    // ========================================================
    // 3. FOREGROUND WIND LEAF SCENE (Z-30: Drifts over text cards)
    // ========================================================
    const fgScene = new THREE.Scene();
    const fgCamera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    fgCamera.position.set(0, 0, 10);

    const fgRenderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    fgRenderer.setSize(window.innerWidth, window.innerHeight);
    fgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    fgRenderer.setClearColor(0x000000, 0);
    fgContainer.appendChild(fgRenderer.domElement);

    const fgSun = new THREE.DirectionalLight(0xfff5e8, 1.5);
    fgSun.position.set(6, 12, 8);
    fgScene.add(fgSun);
    fgScene.add(new THREE.AmbientLight(0xffffff, 1.2));

    interface RealLeafPhysics {
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      rotSpeedX: number;
      rotSpeedY: number;
      rotSpeedZ: number;
      phase: number;
      scale: number;
    }

    const leafCount = 42;
    const realLeaves: RealLeafPhysics[] = [];

    function resetRealLeaf(leaf: RealLeafPhysics, randomizeY = false) {
      // Spawn naturally from top-left corner on the wind
      leaf.mesh.position.x = -14 + Math.random() * 9;
      leaf.mesh.position.y = randomizeY ? -5 + Math.random() * 15 : 8 + Math.random() * 4;

      // Z depth so some drift directly in front of the cards and text
      leaf.mesh.position.z = 2.4 + Math.random() * 4.6;

      leaf.vx = 1.1 + Math.random() * 1.3;
      leaf.vy = -(0.55 + Math.random() * 0.75);
      leaf.vz = (Math.random() - 0.5) * 0.12;

      leaf.rotSpeedX = (Math.random() - 0.5) * 2.2;
      leaf.rotSpeedY = (Math.random() - 0.5) * 1.8;
      leaf.rotSpeedZ = (Math.random() - 0.5) * 2.5;

      leaf.phase = Math.random() * Math.PI * 2;
    }

    for (let i = 0; i < leafCount; i++) {
      const rand = Math.random();
      let mat = leafMats[0];
      if (rand > 0.72) mat = leafMats[1];
      else if (rand > 0.52) mat = leafMats[2];

      const mesh = new THREE.Mesh(leafGeo, mat);
      const scale = 0.42 + Math.random() * 0.32;
      mesh.scale.set(scale, scale, scale);

      const item: RealLeafPhysics = {
        mesh,
        vx: 1.0,
        vy: -0.7,
        vz: 0,
        rotSpeedX: 1,
        rotSpeedY: 1,
        rotSpeedZ: 1,
        phase: 0,
        scale,
      };

      resetRealLeaf(item, true);
      fgScene.add(mesh);
      realLeaves.push(item);
    }

    // Resize handler
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;

      bgCamera.aspect = w / h;
      bgCamera.updateProjectionMatrix();
      bgRenderer.setSize(w, h);
      bgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));

      fgCamera.aspect = w / h;
      fgCamera.updateProjectionMatrix();
      fgRenderer.setSize(w, h);
      fgRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    };

    window.addEventListener('resize', handleResize);

    // ========================================================
    // 4. ANIMATION LOOP: WIND / AIR DRIVEN (NOT MOUSE TETHERED)
    // ========================================================
    let animationFrameId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const delta = Math.min(clock.getDelta(), 0.08);
      const totalTime = clock.getElapsedTime();

      // Atmospheric wind cycles
      const hoursStudied = timeRef.current / 3600;
      const windBoost = runningRef.current ? 1.35 : 1.0;
      const windTime = totalTime * 0.85;

      // Bamboo Canes Swaying Naturally with AIR / WIND (NOT mouse)
      bambooStalks.forEach(stalk => {
        // Wind wave travelling across the grove
        const windWave = Math.sin(windTime + stalk.baseX * 0.22 + stalk.swayPhase);
        const gust = Math.sin(windTime * 2.1 + stalk.swayPhase * 1.5) * 0.25;

        // Flexes naturally rooted from base into the air
        const airSwayZ = (windWave + gust) * 0.038 * windBoost;
        const airSwayX = Math.cos(windTime * 0.65 + stalk.swayPhase) * 0.016 * windBoost;

        stalk.group.rotation.z = stalk.baseLean + airSwayZ;
        stalk.group.rotation.x = airSwayX;

        // Gentle leaf branchlet flutter in the breeze
        stalk.branchGroups.forEach((bg, idx) => {
          bg.rotation.z = 0.65 + Math.sin(windTime * 2.8 + idx + stalk.swayPhase) * 0.05 * windBoost;
        });
      });

      // Realistic Botanical Falling Leaves carried by AIR / WIND
      realLeaves.forEach(leaf => {
        const flutter = Math.sin(totalTime * 2.4 + leaf.phase);
        const flutterRoll = Math.cos(totalTime * 1.9 + leaf.phase);

        leaf.mesh.position.x += (leaf.vx + flutter * 0.35) * delta * windBoost;
        leaf.mesh.position.y += (leaf.vy + flutterRoll * 0.2) * delta;
        leaf.mesh.position.z += leaf.vz * delta;

        leaf.mesh.rotation.x += leaf.rotSpeedX * delta;
        leaf.mesh.rotation.y += leaf.rotSpeedY * delta + flutter * 0.025;
        leaf.mesh.rotation.z += leaf.rotSpeedZ * delta + flutterRoll * 0.035;

        if (leaf.mesh.position.y < -6 || leaf.mesh.position.x > 14) {
          resetRealLeaf(leaf);
        }
      });

      // Spores drift softly upward in the thermal breeze
      const mPos = motes.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < moteCount; i++) {
        const idx = i * 3;
        mPos[idx + 1] += (runningRef.current ? 0.5 : 0.18) * delta;
        mPos[idx] += Math.sin(totalTime * 0.4 + i) * 0.005;

        if (mPos[idx + 1] > 9) {
          mPos[idx + 1] = -4;
          mPos[idx] = (Math.random() - 0.5) * 30;
        }
      }
      motes.geometry.attributes.position.needsUpdate = true;

      // Firefly Light softly weaves through the grove
      fireflyLight.position.x = Math.sin(totalTime * 0.7) * 3.5;
      fireflyLight.position.y = Math.cos(totalTime * 0.5) * 1.8 + 0.8;
      fireflyLight.position.z = Math.sin(totalTime * 0.35) * 2.0 + 2.0;

      // Sunlight warmth evolution as daily study time accumulates
      if (hoursStudied > 2) {
        keySun.color.setRGB(1.0, 0.88, 0.74);
      } else {
        keySun.color.setRGB(1.0, 0.96, 0.90);
      }

      bgRenderer.render(bgScene, bgCamera);
      fgRenderer.render(fgScene, fgCamera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);

      bgRenderer.dispose();
      fgRenderer.dispose();
      leafGeo.dispose();
      leafMats.forEach(m => m.dispose());
      culmMaterials.forEach(m => m.dispose());
      bambooMatNode.dispose();
      bambooFoliageMat.dispose();
      texSage.dispose();
      texTomato.dispose();
      texOffWhite.dispose();
      texFarMtn.dispose();
      texMidMtn.dispose();
      texNearMtn.dispose();
      groundTex.dispose();
      groundGeo.dispose();
      groundMat.dispose();

      if (bgContainer.contains(bgRenderer.domElement)) {
        bgContainer.removeChild(bgRenderer.domElement);
      }
      if (fgContainer.contains(fgRenderer.domElement)) {
        fgContainer.removeChild(fgRenderer.domElement);
      }
    };
  }, [theme]);

  return (
    <>
      {/* Off-White Radiant Sky Gradient (fades from parchment down into horizon mist) */}
      <div
        className="fixed inset-0 pointer-events-none z-0 transition-opacity duration-700"
        style={{
          background:
            theme === 'offwhite'
              ? 'linear-gradient(180deg, #fbf9f4 0%, #f5efe5 35%, #ebe3d3 70%, #dfd6c4 100%)'
              : 'linear-gradient(180deg, #18221b 0%, #111713 55%, #0b0f0c 100%)',
        }}
        aria-hidden="true"
      />

      {/* 3D Distant Mountains, Ground Terrain & Bamboo Grove (z-0) */}
      <div
        ref={bgContainerRef}
        className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-95 transition-opacity duration-700"
        aria-hidden="true"
      />

      {/* Foreground Botanical Falling Leaves (z-30: Drifts across text and cards) */}
      <div
        ref={fgContainerRef}
        className="fixed inset-0 pointer-events-none z-30 overflow-hidden"
        aria-hidden="true"
      />
    </>
  );
}
