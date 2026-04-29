import express from 'express';
import cors from 'cors';
import { getDb } from './db.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('../frontend'));

function now() {
  return new Date().toLocaleString('zh-CN', { hour12: false });
}

// 获取所有树苗
app.get('/api/trees', async (req, res) => {
  const db = await getDb();
  res.json([...db.data.trees].reverse());
});

// 获取单棵树苗
app.get('/api/trees/:id', async (req, res) => {
  const db = await getDb();
  const tree = db.data.trees.find(t => t.id == req.params.id);
  if (!tree) return res.status(404).json({ error: '未找到该树苗' });
  res.json(tree);
});

// 新增树苗
app.post('/api/trees', async (req, res) => {
  const { name, species, notes } = req.body;
  if (!name) return res.status(400).json({ error: '名称不能为空' });
  const db = await getDb();
  const tree = {
    id: db.data.nextTreeId++,
    name,
    species: species || '普通树苗',
    stage: 1,
    health: 100,
    height: 0.1,
    planted_at: now(),
    updated_at: now(),
    notes: notes || ''
  };
  db.data.trees.push(tree);
  await db.write();
  res.json(tree);
});

// 更新树苗
app.put('/api/trees/:id', async (req, res) => {
  const db = await getDb();
  const tree = db.data.trees.find(t => t.id == req.params.id);
  if (!tree) return res.status(404).json({ error: '未找到该树苗' });

  const { stage, health, height, notes } = req.body;
  if (stage !== undefined) tree.stage = stage;
  if (health !== undefined) tree.health = Math.min(100, Math.max(0, health));
  if (height !== undefined) tree.height = height;
  if (notes !== undefined) tree.notes = notes;
  tree.updated_at = now();

  const record = {
    id: db.data.nextRecordId++,
    tree_id: tree.id,
    stage: tree.stage,
    height: tree.height,
    health: tree.health,
    recorded_at: now(),
    note: notes || ''
  };
  db.data.records.push(record);
  await db.write();
  res.json(tree);
});

// 删除树苗
app.delete('/api/trees/:id', async (req, res) => {
  const db = await getDb();
  db.data.trees = db.data.trees.filter(t => t.id != req.params.id);
  db.data.records = db.data.records.filter(r => r.tree_id != req.params.id);
  await db.write();
  res.json({ success: true });
});

// 获取成长记录
app.get('/api/trees/:id/records', async (req, res) => {
  const db = await getDb();
  const records = db.data.records
    .filter(r => r.tree_id == req.params.id)
    .slice(-50)
    .reverse();
  res.json(records);
});

const PORT = 3000;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
