import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const API = 'http://localhost:3000/api';

const canvas = document.getElementById('three-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1628);
scene.fog = new THREE.Fog(0x0a1628, 20, 60);

const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
camera.position.set(0, 10, 18);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 5;
controls.maxDistance = 35;
controls.maxPolarAngle = Math.PI / 2;

const ambientLight = new THREE.AmbientLight(0x334433, 1.5);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffeedd, 2);
sunLight.position.set(10, 15, 10);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0x334466, 0.5);
fillLight.position.set(-5, 3, -5);
scene.add(fillLight);

let groundGroup = new THREE.Group();
scene.add(groundGroup);

let treesGroup = new THREE.Group();
scene.add(treesGroup);

let backgroundGroup = new THREE.Group();
scene.add(backgroundGroup);

const STAGE_NAMES = ['', '种子', '幼苗', '小树', '成树', '大树'];
const STAGE_COLORS = [0, 0x2d8a2d, 0x3aaa3a, 0x4abb4a, 0x5acc5a, 0x7fff7f];

const TREE_SPECIES_COLORS = {
  '普通树苗': 0x2d8a2d,
  '松树': 0x1a6a1a,
  '柳树': 0x4a9a4a,
  '枫树': 0x8a4a1a,
  '橡树': 0x3a7a3a,
  '樱花树': 0xffaacc
};

const SCENES = {
  park: {
    name: '公园',
    groundColor: 0x2a5a1a,
    bgColor: 0x87ceeb,
    fogColor: 0x87ceeb,
    fogNear: 30,
    fogFar: 80,
    ambientIntensity: 1.5,
    sunIntensity: 2,
    elements: ['benches', 'lampPosts', 'flowerBeds']
  },
  street: {
    name: '马路街道',
    groundColor: 0x333333,
    bgColor: 0x87ceeb,
    fogColor: 0xaaaaaa,
    fogNear: 20,
    fogFar: 60,
    ambientIntensity: 1.3,
    sunIntensity: 1.8,
    elements: ['sidewalks', 'roadLines', 'streetLamps']
  },
  forest: {
    name: '树林',
    groundColor: 0x0a2a05,
    bgColor: 0x0a1628,
    fogColor: 0x0a1628,
    fogNear: 15,
    fogFar: 40,
    ambientIntensity: 0.8,
    sunIntensity: 1.2,
    elements: ['rocks', 'bushes', 'backgroundTrees']
  }
};

let currentScene = 'park';
let allTreeGroups = [];
let selectedTreeId = null;
let trees = [];
let currentTree = null;

let isTransitioning = false;
let sceneTransitionProgress = 1;
let targetBgColor = new THREE.Color(0x0a1628);
let currentBgColor = new THREE.Color(0x0a1628);

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let hoveredTreeId = null;
let lastMouseMoveTime = 0;

function getSpeciesColor(species) {
  return TREE_SPECIES_COLORS[species] || 0x2d8a2d;
}

function buildTree(stage, health, species) {
  const group = new THREE.Group();
  const healthFactor = health / 100;
  const baseColor = getSpeciesColor(species);
  const color = new THREE.Color(baseColor);
  color.lerp(new THREE.Color(0xaaaa33), 1 - healthFactor * 0.8);

  if (stage === 1) {
    const moundGeo = new THREE.SphereGeometry(0.15, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    const moundMat = new THREE.MeshLambertMaterial({ color: 0x5a3a1a });
    const mound = new THREE.Mesh(moundGeo, moundMat);
    mound.position.y = 0;
    group.add(mound);

    const sproutGeo = new THREE.ConeGeometry(0.04, 0.2, 6);
    const sproutMat = new THREE.MeshLambertMaterial({ color });
    const sprout = new THREE.Mesh(sproutGeo, sproutMat);
    sprout.position.y = 0.2;
    group.add(sprout);

  } else if (stage === 2) {
    addTrunk(group, 0.04, 0.6, 0x5a3a1a);
    addLeafCluster(group, 0, 0.7, 0, 0.35, color);

  } else if (stage === 3) {
    addTrunk(group, 0.07, 1.2, 0x6b4423);
    addBranch(group, 0.6, 0.3, Math.PI * 0.15, color, 0.5);
    addBranch(group, 0.8, -0.3, -Math.PI * 0.15, color, 0.45);
    addLeafCluster(group, 0, 1.4, 0, 0.55, color);

  } else if (stage === 4) {
    addTrunk(group, 0.12, 2.0, 0x7a5030);
    addBranch(group, 0.8, 0.5, Math.PI * 0.2, color, 0.7);
    addBranch(group, 1.0, -0.5, -Math.PI * 0.2, color, 0.65);
    addBranch(group, 1.4, 0.4, Math.PI * 0.15, color, 0.6);
    addLeafCluster(group, 0, 2.2, 0, 0.85, color);
    addLeafCluster(group, 0.5, 1.6, 0.3, 0.5, color);
    addLeafCluster(group, -0.5, 1.5, -0.3, 0.45, color);

  } else if (stage === 5) {
    addTrunk(group, 0.18, 2.8, 0x8b6040);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const h = 1.2 + i * 0.3;
      addBranch(group, h, Math.cos(angle) * 0.6, angle, color, 0.8);
    }
    addLeafCluster(group, 0, 3.0, 0, 1.2, color);
    addLeafCluster(group, 0.8, 2.2, 0.5, 0.7, color);
    addLeafCluster(group, -0.8, 2.1, -0.5, 0.65, color);
    addLeafCluster(group, 0.5, 2.5, -0.6, 0.6, color);
    addLeafCluster(group, -0.5, 2.4, 0.6, 0.55, color);
  }

  return group;
}

function addTrunk(group, radius, height, color) {
  const geo = new THREE.CylinderGeometry(radius * 0.6, radius, height, 8);
  const mat = new THREE.MeshLambertMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = height / 2;
  mesh.castShadow = true;
  group.add(mesh);
}

function addBranch(group, y, xOffset, angle, leafColor, leafSize) {
  const branchGeo = new THREE.CylinderGeometry(0.02, 0.04, 0.6, 6);
  const branchMat = new THREE.MeshLambertMaterial({ color: 0x7a5030 });
  const branch = new THREE.Mesh(branchGeo, branchMat);
  branch.position.set(xOffset * 0.5, y, 0);
  branch.rotation.z = angle;
  branch.castShadow = true;
  group.add(branch);
  addLeafCluster(group, xOffset, y + 0.3, 0, leafSize, leafColor);
}

function addLeafCluster(group, x, y, z, size, color) {
  const geo = new THREE.SphereGeometry(size, 8, 6);
  const mat = new THREE.MeshLambertMaterial({ color, transparent: true, opacity: 0.92 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  group.add(mesh);
}

function clearSceneElements() {
  while (groundGroup.children.length > 0) {
    const child = groundGroup.children[0];
    groundGroup.remove(child);
    if (child.geometry) child.geometry.dispose();
    if (child.material) child.material.dispose();
  }

  while (backgroundGroup.children.length > 0) {
    const child = backgroundGroup.children[0];
    backgroundGroup.remove(child);
    if (child.geometry) child.geometry.dispose();
    if (child.material) child.material.dispose();
  }
}

function createParkScene() {
  const groundGeo = new THREE.PlaneGeometry(80, 80);
  const groundMat = new THREE.MeshLambertMaterial({ color: 0x2a5a1a });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  groundGroup.add(ground);

  const pathGeo = new THREE.PlaneGeometry(3, 80);
  const pathMat = new THREE.MeshLambertMaterial({ color: 0x8b7355 });
  const path = new THREE.Mesh(pathGeo, pathMat);
  path.rotation.x = -Math.PI / 2;
  path.position.y = 0.01;
  groundGroup.add(path);

  for (let i = -4; i <= 4; i++) {
    if (i === 0) continue;
    const benchGeo = new THREE.BoxGeometry(1.5, 0.1, 0.6);
    const benchMat = new THREE.MeshLambertMaterial({ color: 0x5a3a1a });
    const bench = new THREE.Mesh(benchGeo, benchMat);
    bench.position.set(i * 8, 0.4, -10);
    groundGroup.add(bench);

    const benchBackGeo = new THREE.BoxGeometry(1.5, 0.5, 0.1);
    const benchBack = new THREE.Mesh(benchBackGeo, benchMat);
    benchBack.position.set(i * 8, 0.7, -10.3);
    groundGroup.add(benchBack);
  }

  for (let i = -3; i <= 3; i++) {
    const lampBaseGeo = new THREE.CylinderGeometry(0.1, 0.15, 0.3, 8);
    const lampBaseMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
    const lampBase = new THREE.Mesh(lampBaseGeo, lampBaseMat);
    lampBase.position.set(i * 12, 0.15, 10);
    groundGroup.add(lampBase);

    const lampPoleGeo = new THREE.CylinderGeometry(0.03, 0.03, 2, 8);
    const lampPole = new THREE.Mesh(lampPoleGeo, lampBaseMat);
    lampPole.position.set(i * 12, 1.3, 10);
    groundGroup.add(lampPole);

    const lampTopGeo = new THREE.SphereGeometry(0.2, 8, 8);
    const lampTopMat = new THREE.MeshLambertMaterial({ color: 0xffffaa, emissive: 0x222200 });
    const lampTop = new THREE.Mesh(lampTopGeo, lampTopMat);
    lampTop.position.set(i * 12, 2.4, 10);
    groundGroup.add(lampTop);
  }

  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    const flowerBedGeo = new THREE.CircleGeometry(1.5, 32);
    const flowerBedMat = new THREE.MeshLambertMaterial({ color: 0x4a8a2a });
    const flowerBed = new THREE.Mesh(flowerBedGeo, flowerBedMat);
    flowerBed.rotation.x = -Math.PI / 2;
    flowerBed.position.set(i * 6, 0.02, -5);
    groundGroup.add(flowerBed);

    for (let j = 0; j < 8; j++) {
      const angle = (j / 8) * Math.PI * 2;
      const flowerGeo = new THREE.SphereGeometry(0.15, 6, 6);
      const flowerColors = [0xff69b4, 0xff6347, 0xffd700, 0x9370db, 0x00ced1];
      const flowerMat = new THREE.MeshLambertMaterial({ 
        color: flowerColors[j % flowerColors.length] 
      });
      const flower = new THREE.Mesh(flowerGeo, flowerMat);
      flower.position.set(
        i * 6 + Math.cos(angle) * 0.8,
        0.25,
        -5 + Math.sin(angle) * 0.8
      );
      groundGroup.add(flower);
    }
  }
}

function createStreetScene() {
  const roadGeo = new THREE.PlaneGeometry(100, 16);
  const roadMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  groundGroup.add(road);

  for (let i = -50; i < 50; i += 4) {
    const lineGeo = new THREE.PlaneGeometry(1.5, 0.15);
    const lineMat = new THREE.MeshLambertMaterial({ color: 0xffff00 });
    const line = new THREE.Mesh(lineGeo, lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(i, 0.02, 0);
    groundGroup.add(line);
  }

  const sidewalkGeo = new THREE.PlaneGeometry(100, 5);
  const sidewalkMat = new THREE.MeshLambertMaterial({ color: 0x888888 });
  
  const sidewalk1 = new THREE.Mesh(sidewalkGeo, sidewalkMat);
  sidewalk1.rotation.x = -Math.PI / 2;
  sidewalk1.position.set(0, 0.01, 10);
  sidewalk1.receiveShadow = true;
  groundGroup.add(sidewalk1);

  const sidewalk2 = new THREE.Mesh(sidewalkGeo, sidewalkMat);
  sidewalk2.rotation.x = -Math.PI / 2;
  sidewalk2.position.set(0, 0.01, -10);
  sidewalk2.receiveShadow = true;
  groundGroup.add(sidewalk2);

  for (let i = -5; i <= 5; i++) {
    const curbGeo = new THREE.BoxGeometry(1.5, 0.2, 0.3);
    const curbMat = new THREE.MeshLambertMaterial({ color: 0xaaaaaa });
    const curb1 = new THREE.Mesh(curbGeo, curbMat);
    curb1.position.set(i * 10, 0.1, 7.9);
    groundGroup.add(curb1);

    const curb2 = new THREE.Mesh(curbGeo, curbMat);
    curb2.position.set(i * 10, 0.1, -7.9);
    groundGroup.add(curb2);
  }

  for (let i = -3; i <= 3; i++) {
    const streetLampBaseGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    const streetLampMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
    const streetLampBase = new THREE.Mesh(streetLampBaseGeo, streetLampMat);
    streetLampBase.position.set(i * 18, 0.2, 10);
    groundGroup.add(streetLampBase);

    const streetLampPoleGeo = new THREE.CylinderGeometry(0.05, 0.05, 5, 8);
    const streetLampPole = new THREE.Mesh(streetLampPoleGeo, streetLampMat);
    streetLampPole.position.set(i * 18, 2.9, 10);
    groundGroup.add(streetLampPole);

    const streetLampArmGeo = new THREE.BoxGeometry(2, 0.05, 0.05);
    const streetLampArm = new THREE.Mesh(streetLampArmGeo, streetLampMat);
    streetLampArm.position.set(i * 18 + 1, 5.3, 10);
    groundGroup.add(streetLampArm);

    const streetLampLightGeo = new THREE.BoxGeometry(0.6, 0.25, 0.4);
    const streetLampLightMat = new THREE.MeshLambertMaterial({ 
      color: 0xffffaa, 
      emissive: 0x444400 
    });
    const streetLampLight = new THREE.Mesh(streetLampLightGeo, streetLampLightMat);
    streetLampLight.position.set(i * 18 + 2, 5.3, 10);
    groundGroup.add(streetLampLight);
  }

  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    const buildingBaseGeo = new THREE.BoxGeometry(8, 0.5, 8);
    const buildingBaseMat = new THREE.MeshLambertMaterial({ color: 0x444444 });
    const buildingBase = new THREE.Mesh(buildingBaseGeo, buildingBaseMat);
    buildingBase.position.set(i * 25, 0.25, 18);
    groundGroup.add(buildingBase);

    const buildingHeight = 8 + Math.random() * 8;
    const buildingGeo = new THREE.BoxGeometry(7.5, buildingHeight, 7.5);
    const buildingMat = new THREE.MeshLambertMaterial({ color: 0x666688 });
    const building = new THREE.Mesh(buildingGeo, buildingMat);
    building.position.set(i * 25, 0.25 + buildingHeight / 2, 18);
    building.castShadow = true;
    groundGroup.add(building);

    for (let floor = 0; floor < Math.floor(buildingHeight / 2); floor++) {
      for (let col = 0; col < 3; col++) {
        const windowGeo = new THREE.PlaneGeometry(0.8, 0.8);
        const windowBright = Math.random() > 0.3 ? 0xffffcc : 0x222233;
        const windowMat = new THREE.MeshBasicMaterial({ color: windowBright });
        const windowFront = new THREE.Mesh(windowGeo, windowMat);
        windowFront.position.set(
          i * 25 + (col - 1) * 2.2,
          2 + floor * 2,
          18 + 3.8
        );
        groundGroup.add(windowFront);

        const windowBack = new THREE.Mesh(windowGeo, windowMat);
        windowBack.position.set(
          i * 25 + (col - 1) * 2.2,
          2 + floor * 2,
          18 - 3.8
        );
        windowBack.rotation.y = Math.PI;
        groundGroup.add(windowBack);
      }
    }
  }
}

function createForestScene() {
  const groundGeo = new THREE.PlaneGeometry(80, 80);
  const groundMat = new THREE.MeshLambertMaterial({ color: 0x0a2a05 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  groundGroup.add(ground);

  for (let i = 0; i < 25; i++) {
    const x = (Math.random() - 0.5) * 60;
    const z = (Math.random() - 0.5) * 60;
    const size = 0.2 + Math.random() * 0.6;
    const rockGeo = new THREE.SphereGeometry(size, 6, 6);
    const rockColors = [0x555555, 0x444444, 0x666666, 0x3a3a3a];
    const rockMat = new THREE.MeshLambertMaterial({ 
      color: rockColors[Math.floor(Math.random() * rockColors.length)] 
    });
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.position.set(x, size * 0.5, z);
    rock.rotation.set(
      Math.random() * 0.5,
      Math.random() * Math.PI,
      Math.random() * 0.5
    );
    rock.castShadow = true;
    groundGroup.add(rock);
  }

  for (let i = 0; i < 20; i++) {
    const x = (Math.random() - 0.5) * 50;
    const z = (Math.random() - 0.5) * 50;
    const size = 0.3 + Math.random() * 0.5;
    const bushGeo = new THREE.SphereGeometry(size, 8, 6);
    const bushColors = [0x1a4a1a, 0x2a5a2a, 0x1a3a1a, 0x2a4a2a];
    const bushMat = new THREE.MeshLambertMaterial({ 
      color: bushColors[Math.floor(Math.random() * bushColors.length)] 
    });
    const bush = new THREE.Mesh(bushGeo, bushMat);
    bush.position.set(x, size * 0.5, z);
    bush.castShadow = true;
    groundGroup.add(bush);
  }

  for (let i = 0; i < 40; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 20 + Math.random() * 20;
    const x = Math.cos(angle) * distance;
    const z = Math.sin(angle) * distance;
    const height = 4 + Math.random() * 6;
    const thickness = 0.12 + Math.random() * 0.15;

    const trunkGeo = new THREE.CylinderGeometry(thickness * 0.6, thickness, height, 6);
    const trunkMat = new THREE.MeshLambertMaterial({ 
      color: 0x3a2a1a + Math.random() * 0x101010 
    });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(x, height / 2, z);
    trunk.castShadow = true;
    backgroundGroup.add(trunk);

    const leafSize = 0.8 + Math.random() * 1.5;
    const leafLayers = 2 + Math.floor(Math.random() * 2);
    for (let l = 0; l < leafLayers; l++) {
      const leafGeo = new THREE.SphereGeometry(leafSize * (1 - l * 0.2), 6, 6);
      const leafMat = new THREE.MeshLambertMaterial({ 
        color: 0x1a3a1a + Math.random() * 0x102010 
      });
      const leaves = new THREE.Mesh(leafGeo, leafMat);
      leaves.position.set(x, height + leafSize * 0.3 + l * leafSize * 0.5, z);
      leaves.castShadow = true;
      backgroundGroup.add(leaves);
    }
  }

  for (let i = 0; i < 15; i++) {
    const x = (Math.random() - 0.5) * 70;
    const z = (Math.random() - 0.5) * 70;
    const stumpHeight = 0.3 + Math.random() * 0.5;
    const stumpRadius = 0.2 + Math.random() * 0.2;
    
    const stumpGeo = new THREE.CylinderGeometry(stumpRadius * 0.7, stumpRadius, stumpHeight, 6);
    const stumpMat = new THREE.MeshLambertMaterial({ color: 0x2a1a0a });
    const stump = new THREE.Mesh(stumpGeo, stumpMat);
    stump.position.set(x, stumpHeight / 2, z);
    stump.castShadow = true;
    groundGroup.add(stump);
  }
}

function setSceneImmediate(sceneKey) {
  clearSceneElements();
  currentScene = sceneKey;
  const sceneConfig = SCENES[sceneKey];

  scene.background = new THREE.Color(sceneConfig.bgColor);
  scene.fog = new THREE.Fog(sceneConfig.fogColor, sceneConfig.fogNear, sceneConfig.fogFar);

  ambientLight.intensity = sceneConfig.ambientIntensity;
  sunLight.intensity = sceneConfig.sunIntensity;

  switch (sceneKey) {
    case 'park':
      createParkScene();
      break;
    case 'street':
      createStreetScene();
      break;
    case 'forest':
      createForestScene();
      break;
    default:
      createParkScene();
  }
}

function transitionToScene(sceneKey) {
  if (isTransitioning || sceneKey === currentScene) return;
  
  isTransitioning = true;
  sceneTransitionProgress = 0;
  
  const targetConfig = SCENES[sceneKey];
  targetBgColor = new THREE.Color(targetConfig.bgColor);
  currentBgColor = scene.background.clone();

  const fadeOutDuration = 500;
  const fadeInDuration = 500;
  const totalDuration = fadeOutDuration + fadeInDuration;
  const startTime = Date.now();

  function animateTransition() {
    const elapsed = Date.now() - startTime;
    
    if (elapsed < fadeOutDuration) {
      const t = elapsed / fadeOutDuration;
      const easeOut = 1 - Math.pow(1 - t, 3);
      sceneTransitionProgress = 1 - easeOut * 0.5;
      
      const lerpFactor = easeOut;
      scene.background.lerpColors(currentBgColor, new THREE.Color(0x000000), lerpFactor);
      treesGroup.position.y = -easeOut * 5;
      treesGroup.rotation.y = easeOut * Math.PI * 0.5;
      
      requestAnimationFrame(animateTransition);
    } else if (elapsed < totalDuration) {
      if (elapsed - fadeOutDuration < 50) {
        setSceneImmediate(sceneKey);
        treesGroup.position.y = 5;
        treesGroup.rotation.y = -Math.PI * 0.5;
      }
      
      const t = (elapsed - fadeOutDuration) / fadeInDuration;
      const easeIn = t * t * t;
      const easeOut = 1 - Math.pow(1 - t, 3);
      sceneTransitionProgress = 0.5 + easeOut * 0.5;
      
      const lerpFactor = easeOut;
      scene.background.lerpColors(new THREE.Color(0x000000), targetBgColor, lerpFactor);
      treesGroup.position.y = 5 * (1 - easeOut);
      treesGroup.rotation.y = -Math.PI * 0.5 * (1 - easeOut);
      
      requestAnimationFrame(animateTransition);
    } else {
      scene.background = targetBgColor.clone();
      treesGroup.position.y = 0;
      treesGroup.rotation.y = 0;
      sceneTransitionProgress = 1;
      isTransitioning = false;
    }
    
    renderer.render(scene, camera);
  }

  animateTransition();
}

function clearAllTrees() {
  allTreeGroups.forEach(treeData => {
    treesGroup.remove(treeData.group);
    treeData.group.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  });
  allTreeGroups = [];
}

function createAllTrees(treesData) {
  clearAllTrees();
  
  if (treesData.length === 0) return;

  const baseSpacing = 4.5;
  const maxPerRow = 5;
  
  treesData.forEach((tree, index) => {
    const row = Math.floor(index / maxPerRow);
    const col = index % maxPerRow;
    const totalRows = Math.ceil(treesData.length / maxPerRow);
    
    const x = (col - (maxPerRow - 1) / 2) * baseSpacing;
    const z = (row - (totalRows - 1) / 2) * baseSpacing;

    const treeGroup = buildTree(tree.stage, tree.health, tree.species);
    treeGroup.position.set(x, 0, z);
    treeGroup.userData.treeId = tree.id;
    
    const ringGeo = new THREE.RingGeometry(0.8, 1.0, 32);
    const ringMat = new THREE.MeshBasicMaterial({ 
      color: selectedTreeId === tree.id ? 0x7fff7f : 0x2a5a1a, 
      side: THREE.DoubleSide 
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.01, z);
    treeGroup.add(ring);

    const glowGeo = new THREE.RingGeometry(0.7, 1.2, 32);
    const glowMat = new THREE.MeshBasicMaterial({ 
      color: 0x44ff44, 
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(x, 0.02, z);
    treeGroup.add(glow);

    treesGroup.add(treeGroup);
    allTreeGroups.push({
      id: tree.id,
      group: treeGroup,
      x: x,
      z: z,
      ring: ring,
      glow: glow,
      baseScale: 1,
      targetScale: 1,
      hoverScale: 1.1,
      selectedScale: 1.15,
      animOffset: Math.random() * Math.PI * 2,
      swaySpeed: 0.8 + Math.random() * 0.4,
      swayAmount: 0.015 + Math.random() * 0.01
    });
  });
}

function updateTreeRing(treeId, selected) {
  const treeData = allTreeGroups.find(t => t.id === treeId);
  if (treeData && treeData.ring) {
    treeData.ring.material.color.set(selected ? 0x7fff7f : 0x2a5a1a);
  }
}

function updateSingleTree(treeData) {
  const treeIndex = allTreeGroups.findIndex(t => t.id === treeData.id);
  if (treeIndex === -1) return;

  const oldTreeData = allTreeGroups[treeIndex];
  const { x, z } = oldTreeData;

  treesGroup.remove(oldTreeData.group);
  oldTreeData.group.traverse(obj => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) obj.material.dispose();
  });

  const newTreeGroup = buildTree(treeData.stage, treeData.health, treeData.species);
  newTreeGroup.position.set(x, 0, z);
  newTreeGroup.userData.treeId = treeData.id;

  const ringGeo = new THREE.RingGeometry(0.8, 1.0, 32);
  const ringMat = new THREE.MeshBasicMaterial({ 
    color: selectedTreeId === treeData.id ? 0x7fff7f : 0x2a5a1a, 
    side: THREE.DoubleSide 
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, 0.01, z);
  newTreeGroup.add(ring);

  const glowGeo = new THREE.RingGeometry(0.7, 1.2, 32);
  const glowMat = new THREE.MeshBasicMaterial({ 
    color: 0x44ff44, 
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0
  });
  const glow = new THREE.Mesh(glowGeo, glowMat);
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(x, 0.02, z);
  newTreeGroup.add(glow);

  treesGroup.add(newTreeGroup);
  allTreeGroups[treeIndex] = {
    ...oldTreeData,
    group: newTreeGroup,
    ring: ring,
    glow: glow
  };
}

function handleTreeInteraction(event) {
  if (isTransitioning) return;
  
  const now = Date.now();
  if (now - lastMouseMoveTime < 50) return;
  lastMouseMoveTime = now;

  const rect = canvas.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  const allMeshes = [];
  allTreeGroups.forEach(treeData => {
    treeData.group.traverse(obj => {
      if (obj.isMesh) {
        allMeshes.push({ mesh: obj, treeId: treeData.id });
      }
    });
  });

  const meshesOnly = allMeshes.map(item => item.mesh);
  const intersects = raycaster.intersectObjects(meshesOnly, false);

  let newHoveredId = null;
  
  if (intersects.length > 0) {
    const intersectedMesh = intersects[0].object;
    const found = allMeshes.find(item => item.mesh === intersectedMesh);
    if (found) {
      newHoveredId = found.treeId;
    }
  }

  if (newHoveredId !== hoveredTreeId) {
    if (hoveredTreeId !== null) {
      const oldTreeData = allTreeGroups.find(t => t.id === hoveredTreeId);
      if (oldTreeData) {
        oldTreeData.targetScale = hoveredTreeId === selectedTreeId ? 1.15 : 1;
        if (oldTreeData.glow) {
          oldTreeData.glow.material.opacity = hoveredTreeId === selectedTreeId ? 0.3 : 0;
        }
      }
    }
    
    hoveredTreeId = newHoveredId;
    
    if (hoveredTreeId !== null) {
      const treeData = allTreeGroups.find(t => t.id === hoveredTreeId);
      if (treeData) {
        treeData.targetScale = hoveredTreeId === selectedTreeId ? 1.2 : 1.1;
        if (treeData.glow) {
          treeData.glow.material.opacity = 0.5;
        }
        document.body.style.cursor = 'pointer';
      }
    } else {
      document.body.style.cursor = 'default';
    }
  }
}

canvas.addEventListener('mousemove', handleTreeInteraction);

canvas.addEventListener('click', (event) => {
  if (isTransitioning) return;
  
  const rect = canvas.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  const allMeshes = [];
  allTreeGroups.forEach(treeData => {
    treeData.group.traverse(obj => {
      if (obj.isMesh) {
        allMeshes.push({ mesh: obj, treeId: treeData.id });
      }
    });
  });

  const meshesOnly = allMeshes.map(item => item.mesh);
  const intersects = raycaster.intersectObjects(meshesOnly, false);

  if (intersects.length > 0) {
    const intersectedMesh = intersects[0].object;
    const found = allMeshes.find(item => item.mesh === intersectedMesh);
    if (found) {
      const sel = document.getElementById('treeSelect');
      sel.value = found.treeId;
      selectTree(found.treeId);
    }
  }
});

let animTime = 0;
function animate() {
  requestAnimationFrame(animate);
  animTime += 0.01;

  controls.update();

  allTreeGroups.forEach((treeData) => {
    const { group, animOffset, swaySpeed, swayAmount } = treeData;
    
    group.rotation.z = Math.sin(animTime * swaySpeed + animOffset) * swayAmount;
    group.rotation.x = Math.sin(animTime * swaySpeed * 0.75 + animOffset) * swayAmount * 0.5;
    
    const currentScale = group.scale.x;
    const targetScale = treeData.targetScale;
    const scaleDiff = targetScale - currentScale;
    if (Math.abs(scaleDiff) > 0.001) {
      const newScale = currentScale + scaleDiff * 0.1;
      group.scale.set(newScale, newScale, newScale);
    }
  });

  renderer.render(scene, camera);
}

function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

window.addEventListener('resize', resize);
resize();
animate();

const particleCount = 100;
const particleGeo = new THREE.BufferGeometry();
const positions = new Float32Array(particleCount * 3);
const velocities = [];
for (let i = 0; i < particleCount; i++) {
  positions[i * 3] = (Math.random() - 0.5) * 30;
  positions[i * 3 + 1] = Math.random() * 15;
  positions[i * 3 + 2] = (Math.random() - 0.5) * 30;
  velocities.push({
    x: (Math.random() - 0.5) * 0.01,
    y: 0.005 + Math.random() * 0.01,
    z: (Math.random() - 0.5) * 0.01
  });
}
particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
const particleMat = new THREE.PointsMaterial({ 
  color: 0x88ff88, 
  size: 0.08, 
  transparent: true, 
  opacity: 0.7 
});
const particles = new THREE.Points(particleGeo, particleMat);
scene.add(particles);

function animateParticles() {
  requestAnimationFrame(animateParticles);
  const pos = particles.geometry.attributes.position.array;
  for (let i = 0; i < particleCount; i++) {
    pos[i * 3] += velocities[i].x;
    pos[i * 3 + 1] += velocities[i].y;
    pos[i * 3 + 2] += velocities[i].z;
    
    if (pos[i * 3 + 1] > 15) {
      pos[i * 3] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 1] = 0;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 30;
    }
    
    if (Math.abs(pos[i * 3]) > 15) {
      velocities[i].x = -velocities[i].x;
    }
    if (Math.abs(pos[i * 3 + 2]) > 15) {
      velocities[i].z = -velocities[i].z;
    }
  }
  particles.geometry.attributes.position.needsUpdate = true;
}
animateParticles();

async function loadTrees() {
  try {
    const res = await fetch(`${API}/trees`);
    trees = await res.json();
    
    const sel = document.getElementById('treeSelect');
    sel.innerHTML = '<option value="">-- 请选择 --</option>';
    trees.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.id;
      opt.textContent = `${t.name} (${STAGE_NAMES[t.stage] || '未知'})`;
      sel.appendChild(opt);
    });

    const sceneSel = document.getElementById('sceneSelect');
    sceneSel.innerHTML = '';
    Object.keys(SCENES).forEach(key => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = SCENES[key].name;
      if (key === currentScene) opt.selected = true;
      sceneSel.appendChild(opt);
    });

    setSceneImmediate(currentScene);
    createAllTrees(trees);

    if (trees.length === 0) {
      document.getElementById('noTreeMsg').style.display = 'block';
    } else {
      document.getElementById('noTreeMsg').style.display = 'none';
      sel.value = trees[0].id;
      selectTree(trees[0].id);
    }
  } catch (e) {
    showToast('无法连接后端服务');
  }
}

window.selectTree = function(id) {
  if (selectedTreeId) {
    updateTreeRing(selectedTreeId, false);
    const oldTreeData = allTreeGroups.find(t => t.id === selectedTreeId);
    if (oldTreeData) {
      oldTreeData.targetScale = hoveredTreeId === selectedTreeId ? 1.1 : 1;
      if (oldTreeData.glow) {
        oldTreeData.glow.material.opacity = hoveredTreeId === selectedTreeId ? 0.5 : 0;
      }
    }
  }

  if (!id) {
    currentTree = null;
    selectedTreeId = null;
    document.getElementById('infoPanel').style.display = 'none';
    ['btnWater','btnFertilize','btnGrow'].forEach(b => document.getElementById(b).disabled = true);
    return;
  }

  selectedTreeId = parseInt(id);
  updateTreeRing(selectedTreeId, true);
  
  const treeData = allTreeGroups.find(t => t.id === selectedTreeId);
  if (treeData) {
    treeData.targetScale = 1.15;
    if (treeData.glow) {
      treeData.glow.material.opacity = 0.3;
    }
  }
  
  currentTree = trees.find(t => t.id == id);
  if (!currentTree) return;
  updateUI();
};

window.selectScene = function(sceneKey) {
  transitionToScene(sceneKey);
  showToast(`正在切换到 ${SCENES[sceneKey].name} 场景...`);
};

function updateUI() {
  if (!currentTree) return;
  document.getElementById('infoPanel').style.display = 'block';
  document.getElementById('treeName').textContent = `🌱 ${currentTree.name}`;
  document.getElementById('treeSpecies').textContent = currentTree.species;
  document.getElementById('treeStage').textContent = `${STAGE_NAMES[currentTree.stage] || '?'} (${currentTree.stage}/5)`;
  document.getElementById('treeHeight').textContent = `${currentTree.height.toFixed(2)} m`;
  document.getElementById('treeHealth').textContent = `${currentTree.health}%`;
  document.getElementById('healthBar').style.width = `${currentTree.health}%`;
  document.getElementById('treePlanted').textContent = currentTree.planted_at;
  ['btnWater','btnFertilize','btnGrow'].forEach(b => document.getElementById(b).disabled = false);
}

window.doAction = async function(action) {
  if (!currentTree) return;
  let update = {};
  if (action === 'water') {
    update = { health: Math.min(100, currentTree.health + 15), notes: '浇水' };
    showToast('💧 浇水完成，健康值+15');
  } else if (action === 'fertilize') {
    update = { health: Math.min(100, currentTree.health + 10), height: +(currentTree.height + 0.05).toFixed(2), notes: '施肥' };
    showToast('🌿 施肥完成，高度+0.05m');
  } else if (action === 'grow') {
    if (currentTree.stage >= 5) { showToast('🌳 已是最高阶段！'); return; }
    const newStage = currentTree.stage + 1;
    const newHeight = +(currentTree.height * 1.8 + 0.3).toFixed(2);
    update = { stage: newStage, height: newHeight, notes: `成长到${STAGE_NAMES[newStage]}` };
    showToast(`⬆️ 成长！进入 ${STAGE_NAMES[newStage]} 阶段`);
  }

  try {
    const res = await fetch(`${API}/trees/${currentTree.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(update)
    });
    currentTree = await res.json();
    
    const treeIndex = trees.findIndex(t => t.id === currentTree.id);
    if (treeIndex !== -1) {
      trees[treeIndex] = currentTree;
    }

    const sel = document.getElementById('treeSelect');
    const opt = sel.querySelector(`option[value="${currentTree.id}"]`);
    if (opt) opt.textContent = `${currentTree.name} (${STAGE_NAMES[currentTree.stage] || '未知'})`;

    updateUI();
    updateSingleTree(currentTree);
  } catch (e) {
    showToast('操作失败，请检查后端连接');
  }
};

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

loadTrees();
