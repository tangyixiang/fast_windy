# Fast Windy

Fast Windy 是一个前后端分离的管理系统模板：
- 后端：Fastify + Prisma + MySQL + Redis
- 前端：React + Vite + Ant Design

## 技术栈

- 后端：TypeScript、Fastify、Prisma、MySQL、Redis、JWT、node-cron、Pino
- 前端：React 19、Vite 7、TypeScript、Ant Design 5、Axios、React Router
- 工具链：npm、ts-node、nodemon

## 环境要求

- Node.js 18+（建议 20+）
- MySQL 8+
- Redis 6+

## 安装依赖

在项目根目录执行：

```bash
npm install
npm --prefix front install
```

## 初始化数据库

1. 创建数据库（示例名：`fast_windy`）：

```sql
CREATE DATABASE fast_windy CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. 配置环境变量：复制并修改根目录 `.env`（参考 `.env.example`）。

关键配置：
- `DATABASE_URL`（MySQL 连接串）
- `REDIS_URL`（Redis 连接串）
- `JWT_SECRET`
- `PORT`（后端端口，默认 `3000`）

3. 执行 Prisma 迁移并写入种子数据：

```bash
npx prisma migrate deploy
npm run prisma:seed
```

如果你在本地开发并且希望按开发模式管理迁移，也可以使用：

```bash
npx prisma migrate dev
```

## 运行指令

### 启动后端（开发模式）

```bash
npm run dev
```

后端默认地址：`http://127.0.0.1:3000`
健康检查：`GET /api/health`

### 启动前端（开发模式）

```bash
npm --prefix front run dev
```

前端默认地址：`http://127.0.0.1:5173`
Vite 已将 `/api` 代理到 `http://127.0.0.1:3000`。

## 默认种子账号

执行 `npm run prisma:seed` 后会创建：
- 管理员：`admin / admin123`
- 运维账号：`ops / ops123456`

## 生产构建与启动

后端：

```bash
npm run build
npm run start:prod
```

前端：

```bash
npm --prefix front run build
npm --prefix front run preview
```
