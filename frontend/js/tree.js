import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const API = 'http://localhost:3000/api';

// ===== Three.js 场景初始化 =====
const canvas = document.getElementById('three-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a1628);
scene.fog = new THREE.Fog(0x0a1628, 20, 60);

const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
camera.position.set(0, 3, 8);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 2;
controls.maxDistance = 20;
controls.maxPolarAngle = Math.PI / 2;

// 光照
const ambientLight = new THREE.AmbientLight(0x334433, 1.5);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffeedd, 2);
sunLight.position.set(5, 10, 5);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0x334466, 0.5);
fillLight.position.set(-5, 3, -5);
scene.add(fillLight);

// 地面
const groundGeo = new THREE.CircleGeometry(8, 64);
const groundMat = new THREE.MeshLambertMaterial({ color: 0x1a3a0a });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// 地面装饰圆圈
const ringGeo = new THREE.RingGeometry(1.8, 2.0, 32);
const ringMat = new THREE.MeshBasicMaterial({ color: 0x2a5a1a, side: THREE.DoubleSide });
const ring = new THREE.Mesh(ringGeo, ringMat);
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.01;
scene.add(ring);

// 粒子系统（漂浮光点）
const particleCount = 80;
const particleGeo = new THREE.BufferGeometry();
const positions = new Float32Array(particleCount * 3);
for (let i = 0; i < particleCount; i++) {
  positions[i * 3] = (Math.random() - 0.5) * 12;
  positions[i * 3 + 1] = Math.random() * 6;
  positions[i * 3 + 2] = (Math.random() - 0.5) * 12;
}
particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
const particleMat = new THREE.PointsMaterial({ color: 0x88ff88, size: 0.06, transparent: true, opacity: 0.6 });
const particles = new THREE.Points(particleGeo, particleMat);
scene.add(particles);

// ===== 树苗构建函数 =====
let treeGroup = null;

const STAGE_NAMES = ['', '种子', '幼苗', '小树', '成树', '大树'];
const STAGE_COLORS = [0, 0x2d8a2d, 0x3aaa3a, 0x4abb4a, 0x5acc5a, 0x7fff7f];

function buildTree(stage, health) {
  if (treeGroup) {
    scene.remove(treeGroup);
    treeGroup.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  }

  treeGroup = new THREE.Group();
  const healthFactor = health / 100;
  const color = new THREE.Color(STAGE_COLORS[stage] || 0x3aaa3a);
  color.lerp(new THREE.Color(0xaaaa33), 1 - healthFactor * 0.8);

  if (stage === 1) {
    // 种子阶段：小土堆 + 嫩芽
    const moundGeo = new THREE.SphereGeometry(0.15, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    const moundMat = new THREE.MeshLambertMaterial({ color: 0x5a3a1a });
    const mound = new THREE.Mesh(moundGeo, moundMat);
    mound.position.y = 0;
    treeGroup.add(mound);

    const sproutGeo = new THREE.ConeGeometry(0.04, 0.2, 6);
    const sproutMat = new THREE.MeshLambertMaterial({ color });
    const sprout = new THREE.Mesh(sproutGeo, sproutMat);
    sprout.position.y = 0.2;
    treeGroup.add(sprout);

  } else if (stage === 2) {
    // 幼苗：细茎 + 几片叶子
    addTrunk(treeGroup, 0.04, 0.6, 0x5a3a1a);
    addLeafCluster(treeGroup, 0, 0.7, 0, 0.35, color);

  } else if (stage === 3) {
    // 小树：有分支
    addTrunk(treeGroup, 0.07, 1.2, 0x6b4423);
    addBranch(treeGroup, 0.6, 0.3, Math.PI * 0.15, color, 0.5);
    addBranch(treeGroup, 0.8, -0.3, -Math.PI * 0.15, color, 0.45);
    addLeafCluster(treeGroup, 0, 1.4, 0, 0.55, color);

  } else if (stage === 4) {
    // 成树：粗干 + 多分支
    addTrunk(treeGroup, 0.12, 2.0, 0x7a5030);
    addBranch(treeGroup, 0.8, 0.5, Math.PI * 0.2, color, 0.7);
    addBranch(treeGroup, 1.0, -0.5, -Math.PI * 0.2, color, 0.65);
    addBranch(treeGroup, 1.4, 0.4, Math.PI * 0.15, color, 0.6);
    addLeafCluster(treeGroup, 0, 2.2, 0, 0.85, color);
    addLeafCluster(treeGroup, 0.5, 1.6, 0.3, 0.5, color);
    addLeafCluster(treeGroup, -0.5, 1.5, -0.3, 0.45, color);

  } else if (stage === 5) {
    // 大树：粗壮 + 茂密
    addTrunk(treeGroup, 0.18, 2.8, 0x8b6040);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const h = 1.2 + i * 0.3;
      addBranch(treeGroup, h, Math.cos(angle) * 0.6, angle, color, 0.8);
    }
    addLeafCluster(treeGroup, 0, 3.0, 0, 1.2, color);
    addLeafCluster(treeGroup, 0.8, 2.2, 0.5, 0.7, color);
    addLeafCluster(treeGroup, -0.8, 2.1, -0.5, 0.65, color);
    addLeafCluster(treeGroup, 0.5, 2.5, -0.6, 0.6, color);
    addLeafCluster(treeGroup, -0.5, 2.4, 0.6, 0.55, color);
  }

  scene.add(treeGroup);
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

// ===== 动画循环 =====
let animTime = 0;
function animate() {
  requestAnimationFrame(animate);
  animTime += 0.01;

  controls.update();

  // 树苗轻微摇摆
  if (treeGroup) {
    treeGroup.rotation.z = Math.sin(animTime * 0.8) * 0.02;
    treeGroup.rotation.x = Math.sin(animTime * 0.6) * 0.01;
  }

  // 粒子漂浮
  const pos = particles.geometry.attributes.position.array;
  for (let i = 0; i < particleCount; i++) {
    pos[i * 3 + 1] += 0.005;
    if (pos[i * 3 + 1] > 6) pos[i * 3 + 1] = 0;
  }
  particles.geometry.attributes.position.needsUpdate = true;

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

// ===== 数据逻辑 =====
let currentTree = null;
let trees = [];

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
    if (trees.length === 0) {
      document.getElementById('noTreeMsg').style.display = 'block';
    } else {
      document.getElementById('noTreeMsg').style.display = 'none';
      // 自动选第一棵
      sel.value = trees[0].id;
      selectTree(trees[0].id);
    }
  } catch (e) {
    showToast('无法连接后端服务');
  }
}

window.selectTree = function(id) {
  if (!id) {
    currentTree = null;
    document.getElementById('infoPanel').style.display = 'none';
    ['btnWater','btnFertilize','btnGrow'].forEach(b => document.getElementById(b).disabled = true);
    return;
  }
  currentTree = trees.find(t => t.id == id);
  if (!currentTree) return;
  updateUI();
  buildTree(currentTree.stage, currentTree.health);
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
    // 更新下拉选项文字
    const sel = document.getElementById('treeSelect');
    const opt = sel.querySelector(`option[value="${currentTree.id}"]`);
    if (opt) opt.textContent = `${currentTree.name} (${STAGE_NAMES[currentTree.stage] || '未知'})`;
    updateUI();
    buildTree(currentTree.stage, currentTree.health);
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
