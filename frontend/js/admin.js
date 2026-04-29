const API = 'http://localhost:3000/api';
const STAGE_NAMES = ['', '种子', '幼苗', '小树', '成树', '大树'];

let trees = [];
let editingId = null;
let currentPage = 'dashboard';

async function loadTrees() {
  try {
    const res = await fetch(`${API}/trees`);
    trees = await res.json();
  } catch (e) {
    showToast('无法连接后端，请确认服务已启动');
    trees = [];
  }
}

// ===== 页面路由 =====
window.showPage = async function(page) {
  currentPage = page;
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  event && event.target && event.target.classList.add('active');
  await loadTrees();
  const main = document.getElementById('mainContent');

  if (page === 'dashboard') {
    renderDashboard(main);
  } else if (page === 'trees') {
    renderTrees(main);
  } else if (page === 'records') {
    renderRecordsPage(main);
  }
}

function renderDashboard(main) {
  const total = trees.length;
  const avgHealth = total ? Math.round(trees.reduce((s, t) => s + t.health, 0) / total) : 0;
  const mature = trees.filter(t => t.stage >= 4).length;
  const stageCounts = [0,0,0,0,0,0];
  trees.forEach(t => stageCounts[t.stage]++);

  main.innerHTML = `
    <div class="page-header">
      <h2>📊 数据概览</h2>
    </div>
    <div class="stats-grid">
      <div class="stat-card"><div class="num">${total}</div><div class="desc">树苗总数</div></div>
      <div class="stat-card"><div class="num">${avgHealth}%</div><div class="desc">平均健康值</div></div>
      <div class="stat-card"><div class="num">${mature}</div><div class="desc">成熟树木</div></div>
      <div class="stat-card"><div class="num">${trees.filter(t=>t.stage===5).length}</div><div class="desc">大树数量</div></div>
    </div>
    <div class="card">
      <h3>各阶段分布</h3>
      <table>
        <thead><tr><th>阶段</th><th>数量</th><th>占比</th><th>分布</th></tr></thead>
        <tbody>
          ${[1,2,3,4,5].map(s => `
            <tr>
              <td><span class="stage-badge stage-${s}">${STAGE_NAMES[s]}</span></td>
              <td>${stageCounts[s]}</td>
              <td>${total ? Math.round(stageCounts[s]/total*100) : 0}%</td>
              <td>
                <div class="progress-bar" style="width:120px;display:inline-block">
                  <div class="progress-fill" style="width:${total ? stageCounts[s]/total*100 : 0}%"></div>
                </div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
    <div class="card">
      <h3>最近更新的树苗</h3>
      <table>
        <thead><tr><th>名称</th><th>品种</th><th>阶段</th><th>健康值</th><th>高度</th></tr></thead>
        <tbody>
          ${trees.slice(0,5).map(t => `
            <tr>
              <td>${t.name}</td>
              <td>${t.species}</td>
              <td><span class="stage-badge stage-${t.stage}">${STAGE_NAMES[t.stage]}</span></td>
              <td>
                <span class="health-bar"><span class="health-fill" style="width:${t.health}%"></span></span>
                ${t.health}%
              </td>
              <td>${t.height.toFixed(2)}m</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderTrees(main) {
  main.innerHTML = `
    <div class="page-header">
      <h2>🌱 树苗列表</h2>
      <button class="btn btn-grow" style="padding:8px 18px;font-size:0.85rem" onclick="openAddModal()">+ 新增树苗</button>
    </div>
    <div class="card">
      <table>
        <thead>
          <tr>
            <th>ID</th><th>名称</th><th>品种</th><th>阶段</th>
            <th>健康值</th><th>高度</th><th>种植时间</th><th>操作</th>
          </tr>
        </thead>
        <tbody>
          ${trees.length === 0 ? '<tr><td colspan="8" style="text-align:center;color:#4a7a4a;padding:30px">暂无树苗，点击右上角新增</td></tr>' :
            trees.map(t => `
              <tr>
                <td style="color:#4a7a4a">#${t.id}</td>
                <td>${t.name}</td>
                <td>${t.species}</td>
                <td><span class="stage-badge stage-${t.stage}">${STAGE_NAMES[t.stage]}</span></td>
                <td>
                  <span class="health-bar"><span class="health-fill" style="width:${t.health}%"></span></span>
                  ${t.health}%
                </td>
                <td>${t.height.toFixed(2)}m</td>
                <td style="font-size:0.78rem;color:#4a7a4a">${t.planted_at}</td>
                <td>
                  <button class="btn-sm btn-primary" onclick="viewRecords(${t.id},'${t.name}')">记录</button>
                  <button class="btn-sm btn-danger" onclick="deleteTree(${t.id})" style="margin-left:4px">删除</button>
                </td>
              </tr>
            `).join('')
          }
        </tbody>
      </table>
    </div>
  `;
}

function renderRecordsPage(main) {
  main.innerHTML = `
    <div class="page-header">
      <h2>📋 成长记录</h2>
    </div>
    <div class="card">
      <h3>选择树苗查看记录</h3>
      <select onchange="loadRecordsInline(this.value)" style="background:#061410;border:1px solid #2a5a2a;border-radius:6px;padding:8px 12px;color:#c0e0c0;font-size:0.9rem;margin-bottom:16px">
        <option value="">-- 请选择 --</option>
        ${trees.map(t => `<option value="${t.id}">${t.name}</option>`).join('')}
      </select>
      <div id="inlineRecords"></div>
    </div>
  `;
}

window.loadRecordsInline = async function(id) {
  if (!id) return;
  const container = document.getElementById('inlineRecords');
  container.innerHTML = '<p style="color:#4a7a4a">加载中...</p>';
  try {
    const res = await fetch(`${API}/trees/${id}/records`);
    const records = await res.json();
    if (records.length === 0) {
      container.innerHTML = '<p style="color:#4a7a4a;padding:20px 0">暂无成长记录</p>';
      return;
    }
    container.innerHTML = `
      <table>
        <thead><tr><th>时间</th><th>阶段</th><th>高度</th><th>健康值</th><th>备注</th></tr></thead>
        <tbody>
          ${records.map(r => `
            <tr>
              <td style="font-size:0.78rem;color:#4a7a4a">${r.recorded_at}</td>
              <td><span class="stage-badge stage-${r.stage}">${STAGE_NAMES[r.stage]}</span></td>
              <td>${r.height.toFixed(2)}m</td>
              <td>${r.health}%</td>
              <td style="color:#88aa88">${r.note || '-'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } catch (e) {
    container.innerHTML = '<p style="color:#aa4444">加载失败</p>';
  }
};

// ===== 弹窗操作 =====
window.openAddModal = function() {
  editingId = null;
  document.getElementById('modalTitle').textContent = '新增树苗';
  document.getElementById('fName').value = '';
  document.getElementById('fSpecies').value = '普通树苗';
  document.getElementById('fNotes').value = '';
  document.getElementById('treeModal').classList.add('show');
};

window.closeModal = function() {
  document.getElementById('treeModal').classList.remove('show');
};

window.saveTree = async function() {
  const name = document.getElementById('fName').value.trim();
  if (!name) { showToast('请输入树苗名称'); return; }
  const body = {
    name,
    species: document.getElementById('fSpecies').value,
    notes: document.getElementById('fNotes').value
  };
  try {
    await fetch(`${API}/trees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    closeModal();
    showToast('🌱 树苗添加成功');
    showPage('trees');
  } catch (e) {
    showToast('保存失败');
  }
};

window.deleteTree = async function(id) {
  if (!confirm('确定要删除这棵树苗吗？相关记录也会一并删除。')) return;
  try {
    await fetch(`${API}/trees/${id}`, { method: 'DELETE' });
    showToast('已删除');
    showPage('trees');
  } catch (e) {
    showToast('删除失败');
  }
};

window.viewRecords = async function(id, name) {
  document.getElementById('recordTreeName').textContent = name;
  document.getElementById('recordsList').innerHTML = '<p style="color:#4a7a4a">加载中...</p>';
  document.getElementById('recordModal').classList.add('show');
  try {
    const res = await fetch(`${API}/trees/${id}/records`);
    const records = await res.json();
    const list = document.getElementById('recordsList');
    if (records.length === 0) {
      list.innerHTML = '<p style="color:#4a7a4a;padding:10px 0">暂无记录</p>';
      return;
    }
    list.innerHTML = records.map(r => `
      <div class="record-item">
        <div>${STAGE_NAMES[r.stage]} · ${r.height.toFixed(2)}m · 健康${r.health}% ${r.note ? '· ' + r.note : ''}</div>
        <div class="time">${r.recorded_at}</div>
      </div>
    `).join('');
  } catch (e) {
    document.getElementById('recordsList').innerHTML = '<p style="color:#aa4444">加载失败</p>';
  }
};

window.closeRecordModal = function() {
  document.getElementById('recordModal').classList.remove('show');
};

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}

// 初始化
showPage('dashboard');
