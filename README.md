# 🌱 树苗生长系统

一个基于 Three.js 的 3D 树苗生长可视化 + 数据管理系统。

## 功能

- **3D 可视化**：5 个生长阶段的树苗 3D 模型，支持旋转/缩放，带粒子动效
- **生长操作**：浇水、施肥、促进生长，实时更新 3D 模型
- **管理系统**：树苗增删、数据概览统计、成长记录查询

## 技术栈

| 层级 | 技术 |
|------|------|
| 3D 渲染 | Three.js 0.162 + OrbitControls |
| 前端 | 原生 HTML / CSS / JS (ES Module) |
| 后端 | Node.js + Express |
| 数据库 | lowdb（JSON 文件，无需安装） |

## 快速开始

**环境要求**：Node.js 18+

```bash
cd backend
npm install
npm start
```

访问 [http://localhost:3000](http://localhost:3000)

## 项目结构

```
├── frontend/
│   ├── index.html        # 3D 展示页
│   ├── admin.html        # 管理系统页
│   ├── css/style.css
│   └── js/
│       ├── tree.js       # Three.js 场景与交互
│       └── admin.js      # 管理系统逻辑
└── backend/
    ├── server.js         # Express REST API
    ├── db.js             # lowdb 数据层
    ├── trees.json        # 数据文件（运行后自动生成）
    └── package.json
```

## API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/trees` | 获取所有树苗 |
| POST | `/api/trees` | 新增树苗 |
| PUT | `/api/trees/:id` | 更新树苗状态 |
| DELETE | `/api/trees/:id` | 删除树苗 |
| GET | `/api/trees/:id/records` | 获取成长记录 |

## 生长阶段

| 阶段 | 名称 | 外观 |
|------|------|------|
| 1 | 种子 | 土堆 + 嫩芽 |
| 2 | 幼苗 | 细茎 + 叶簇 |
| 3 | 小树 | 有分支 |
| 4 | 成树 | 多分支 + 茂密叶冠 |
| 5 | 大树 | 粗壮主干 + 全方位枝叶 |
