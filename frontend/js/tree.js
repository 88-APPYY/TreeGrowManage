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
camera.position.set(0, 8, 15);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 5;
controls.maxDistance = 30;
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
    groundColor: 0x1a3a0a,
    bgColor: 0x87ceeb,
    fogColor: 0x87ceeb,
    fogNear: 30,
    fogFar: 80,
    elements: ['benches', 'lampPosts', 'flowerBeds']
  },
  street: {
    name: '马路街道',
    groundColor: 0x333333,
    bgColor: 0x87ceeb,
    fogColor: 0xaaaaaa,
    fogNear: 20,
    fogFar: 60,
    elements: ['sidewalks', 'roadLines', 'streetLamps']
  },
  forest: {
    name: '树林',
    groundColor: 0x0a2a05,
    bgColor: 0x0a1628,
    fogColor: 0x0a1628,
    fogNear: 15,
    fogFar: 40,
    elements: ['rocks', 'bushes', 'backgroundTrees']
  }
};

let currentScene = 'park';
let allTreeGroups = [];
let selectedTreeId = null;
let trees = [];
let currentTree = null;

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
  clearSceneElements();
  
  const groundGeo = new THREE.PlaneGeometry(60, 60);
  const groundMat = new THREE.MeshLambertMaterial({ color: 0x2a5a1a });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  groundGroup.add(ground);

  const pathGeo = new THREE.PlaneGeometry(3, 60);
  const pathMat = new THREE.MeshLambertMaterial({ color: 0x8b7355 });
  const path = new THREE.Mesh(pathGeo, pathMat);
  path.rotation.x = -Math.PI / 2;
  path.position.y = 0.01;
  groundGroup.add(path);

  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const benchGeo = new THREE.BoxGeometry(1.5, 0.1, 0.6);
    const benchMat = new THREE.MeshLambertMaterial({ color: 0x5a3a1a });
    const bench = new THREE.Mesh(benchGeo, benchMat);
    bench.position.set(i * 8, 0.4, -8);
    groundGroup.add(bench);

    const benchBackGeo = new THREE.BoxGeometry(1.5, 0.5, 0.1);
    const benchBack = new THREE.Mesh(benchBackGeo, benchMat);
    benchBack.position.set(i * 8, 0.7, -8.3);
    groundGroup.add(benchBack);
  }

  for (let i = -2; i <= 2; i++) {
    const lampBaseGeo = new THREE.CylinderGeometry(0.1, 0.15, 0.3, 8);
    const lampBaseMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
    const lampBase = new THREE.Mesh(lampBaseGeo, lampBaseMat);
    lampBase.position.set(i * 12, 0.15, 8);
    groundGroup.add(lampBase);

    const lampPoleGeo = new THREE.CylinderGeometry(0.03, 0.03, 2, 8);
    const lampPole = new THREE.Mesh(lampPoleGeo, lampBaseMat);
    lampPole.position.set(i * 12, 1.3, 8);
    groundGroup.add(lampPole);

    const lampTopGeo = new THREE.SphereGeometry(0.2, 8, 8);
    const lampTopMat = new THREE.MeshLambertMaterial({ color: 0xffffaa, emissive: 0x222200 });
    const lampTop = new THREE.Mesh(lampTopGeo, lampTopMat);
    lampTop.position.set(i * 12, 2.4, 8);
    groundGroup.add(lampTop);
  }

  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0x87ceeb, 30, 80);
}

function createStreetScene() {
  clearSceneElements();
  
  const roadGeo = new THREE.PlaneGeometry(60, 12);
  const roadMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  groundGroup.add(road);

  for (let i = -30; i < 30; i += 4) {
    const lineGeo = new THREE.PlaneGeometry(1.5, 0.15);
    const lineMat = new THREE.MeshLambertMaterial({ color: 0xffff00 });
    const line = new THREE.Mesh(lineGeo, lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(i, 0.02, 0);
    groundGroup.add(line);
  }

  const sidewalkGeo = new THREE.PlaneGeometry(60, 4);
  const sidewalkMat = new THREE.MeshLambertMaterial({ color: 0x888888 });
  
  const sidewalk1 = new THREE.Mesh(sidewalkGeo, sidewalkMat);
  sidewalk1.rotation.x = -Math.PI / 2;
  sidewalk1.position.set(0, 0.01, 8);
  sidewalk1.receiveShadow = true;
  groundGroup.add(sidewalk1);

  const sidewalk2 = new THREE.Mesh(sidewalkGeo, sidewalkMat);
  sidewalk2.rotation.x = -Math.PI / 2;
  sidewalk2.position.set(0, 0.01, -8);
  sidewalk2.receiveShadow = true;
  groundGroup.add(sidewalk2);

  for (let i = -3; i <= 3; i++) {
    const curbGeo = new THREE.BoxGeometry(1, 0.2, 0.3);
    const curbMat = new THREE.MeshLambertMaterial({ color: 0xaaaaaa });
    const curb1 = new THREE.Mesh(curbGeo, curbMat);
    curb1.position.set(i * 10, 0.1, 5.9);
    groundGroup.add(curb1);

    const curb2 = new THREE.Mesh(curbGeo, curbMat);
    curb2.position.set(i * 10, 0.1, -5.9);
    groundGroup.add(curb2);
  }

  for (let i = -2; i <= 2; i++) {
    const streetLampBaseGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    const streetLampMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
    const streetLampBase = new THREE.Mesh(streetLampBaseGeo, streetLampMat);
    streetLampBase.position.set(i * 15, 0.2, 8);
    groundGroup.add(streetLampBase);

    const streetLampPoleGeo = new THREE.CylinderGeometry(0.05, 0.05, 4, 8);
    const streetLampPole = new THREE.Mesh(streetLampPoleGeo, streetLampMat);
    streetLampPole.position.set(i * 15, 2.4, 8);
    groundGroup.add(streetLampPole);

    const streetLampArmGeo = new THREE.BoxGeometry(1.5, 0.05, 0.05);
    const streetLampArm = new THREE.Mesh(streetLampArmGeo, streetLampMat);
    streetLampArm.position.set(i * 15 + 0.75, 4.3, 8);
    groundGroup.add(streetLampArm);

    const streetLampLightGeo = new THREE.BoxGeometry(0.5, 0.2, 0.3);
    const streetLampLightMat = new THREE.MeshLambertMaterial({ color: 0xffffaa, emissive: 0x333300 });
    const streetLampLight = new THREE.Mesh(streetLampLightGeo, streetLampLightMat);
    streetLampLight.position.set(i * 15 + 1.5, 4.3, 8);
    groundGroup.add(streetLampLight);
  }

  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0xaaaaaa, 20, 60);
}

function createForestScene() {
  clearSceneElements();
  
  const groundGeo = new THREE.PlaneGeometry(60, 60);
  const groundMat = new THREE.MeshLambertMaterial({ color: 0x0a2a05 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  groundGroup.add(ground);

  for (let i = 0; i < 20; i++) {
    const x = (Math.random() - 0.5) * 50;
    const z = (Math.random() - 0.5) * 50;
    const size = 0.2 + Math.random() * 0.5;
    const rockGeo = new THREE.SphereGeometry(size, 6, 6);
    const rockMat = new THREE.MeshLambertMaterial({ color: 0x555555 });
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.position.set(x, size * 0.5, z);
    rock.castShadow = true;
    groundGroup.add(rock);
  }

  for (let i = 0; i < 15; i++) {
    const x = (Math.random() - 0.5) * 40;
    const z = (Math.random() - 0.5) * 40;
    const size = 0.3 + Math.random() * 0.4;
    const bushGeo = new THREE.SphereGeometry(size, 8, 6);
    const bushMat = new THREE.MeshLambertMaterial({ color: 0x1a4a1a });
    const bush = new THREE.Mesh(bushGeo, bushMat);
    bush.position.set(x, size * 0.5, z);
    bush.castShadow = true;
    groundGroup.add(bush);
  }

  for (let i = 0; i < 30; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = 25 + Math.random() * 15;
    const x = Math.cos(angle) * distance;
    const z = Math.sin(angle) * distance;
    const height = 3 + Math.random() * 5;
    const thickness = 0.1 + Math.random() * 0.15;

    const trunkGeo = new THREE.CylinderGeometry(thickness * 0.6, thickness, height, 6);
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x3a2a1a });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(x, height / 2, z);
    trunk.castShadow = true;
    backgroundGroup.add(trunk);

    const leafSize = 0.8 + Math.random() * 1.2;
    const leafGeo = new THREE.SphereGeometry(leafSize, 6, 6);
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x1a3a1a });
    const leaves = new THREE.Mesh(leafGeo, leafMat);
    leaves.position.set(x, height + leafSize * 0.5, z);
    leaves.castShadow = true;
    backgroundGroup.add(leaves);
  }

  scene.background = new THREE.Color(0x0a1628);
  scene.fog = new THREE.Fog(0x0a1628, 15, 40);
}

function setScene(sceneKey) {
  currentScene = sceneKey;
  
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

  const spacing = 4;
  const maxPerRow = 5;
  
  treesData.forEach((tree, index) => {
    const row = Math.floor(index / maxPerRow);
    const col = index % maxPerRow;
    const totalRows = Math.ceil(treesData.length / maxPerRow);
    
    const x = (col - (maxPerRow - 1) / 2) * spacing;
    const z = (row - (totalRows - 1) / 2) * spacing;

    const treeGroup = buildTree(tree.stage, tree.health, tree.species);
    treeGroup.position.set(x, 0, z);
    
    const ringGeo = new THREE.RingGeometry(0.8, 1.0, 32);
    const ringMat = new THREE.MeshBasicMaterial({ 
      color: selectedTreeId === tree.id ? 0x7fff7f : 0x2a5a1a, 
      side: THREE.DoubleSide 
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.01, z);
    treeGroup.add(ring);

    treesGroup.add(treeGroup);
    allTreeGroups.push({
      id: tree.id,
      group: treeGroup,
      x: x,
      z: z,
      ring: ring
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

  const ringGeo = new THREE.RingGeometry(0.8, 1.0, 32);
  const ringMat = new THREE.MeshBasicMaterial({ 
    color: selectedTreeId === treeData.id ? 0x7fff7f : 0x2a5a1a, 
    side: THREE.DoubleSide 
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, 0.01, z);
  newTreeGroup.add(ring);

  treesGroup.add(newTreeGroup);
  allTreeGroups[treeIndex] = {
    id: treeData.id,
    group: newTreeGroup,
    x: x,
    z: z,
    ring: ring
  };
}

let animTime = 0;
function animate() {
  requestAnimationFrame(animate);
  animTime += 0.01;

  controls.update();

  allTreeGroups.forEach((treeData, index) => {
    const offset = index * 0.3;
    treeData.group.rotation.z = Math.sin(animTime * 0.8 + offset) * 0.02;
    treeData.group.rotation.x = Math.sin(animTime * 0.6 + offset) * 0.01;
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

const particleCount = 80;
const particleGeo = new THREE.BufferGeometry();
const positions = new Float32Array(particleCount * 3);
for (let i = 0; i < particleCount; i++) {
  positions[i * 3] = (Math.random() - 0.5) * 20;
  positions[i * 3 + 1] = Math.random() * 10;
  positions[i * 3 + 2] = (Math.random() - 0.5) * 20;
}
particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
const particleMat = new THREE.PointsMaterial({ color: 0x88ff88, size: 0.06, transparent: true, opacity: 0.6 });
const particles = new THREE.Points(particleGeo, particleMat);
scene.add(particles);

function animateParticles() {
  requestAnimationFrame(animateParticles);
  const pos = particles.geometry.attributes.position.array;
  for (let i = 0; i < particleCount; i++) {
    pos[i * 3 + 1] += 0.005;
    if (pos[i * 3 + 1] > 10) pos[i * 3 + 1] = 0;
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

    setScene(currentScene);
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
  
  currentTree = trees.find(t => t.id == id);
  if (!currentTree) return;
  updateUI();
};

window.selectScene = function(sceneKey) {
  setScene(sceneKey);
  showToast(`已切换到 ${SCENES[sceneKey].name} 场景`);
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
