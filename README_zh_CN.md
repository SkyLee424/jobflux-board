# JobFlux Board

JobFlux Board 是一个 AI 模拟面试平台，专为开发者打造，提供实时语音交互、简历解析和深度分析功能。

## 核心特性

- **AI 驱动的模拟面试**: 基于 JobFlux 服务的技术面试和 HR 面试模拟
- **实时语音交互**: 语音转文字和文字转语音功能，实现自然对话流程
- **简历分析**: 上传并解析简历，定制化面试问题
- **性能分析**: 五维度综合评估，包含雷达图和详细指标
- **多语言支持**: 支持中英文双语
- **面试类型**: 技术面试（基础/项目/综合）和 HR 面试
- **压力模式**: 可选的高压面试模拟
- **会话历史**: 追踪多次面试进度

## 技术栈

- **前端框架**: React 19.2.3 + TypeScript
- **构建工具**: Vite 6.2.0
- **路由**: React Router 7.13.0
- **图表**: Recharts 3.6.0
- **图标**: Lucide React
- **测试**: Vitest + Testing Library

## 快速开始

### 前置要求

- Node.js 18+
- npm 或 yarn

### 本地开发

1. 克隆仓库并安装依赖:

```bash
git clone git@github.com:SkyLee424/jobflux-board.git
cd jobflux-board
npm install
```

2. 配置环境变量:

在根目录创建一个 `.env.local` 文件，用于配置 jobflux-service 的 API 端点：

```bash
touch .env.local
```

并添加如下内容到 `.env.local`:

```env
# JobFlux API Configuration
VITE_API_BASIC_SERVICE_BASE_URL=http://localhost:6657/jobflux-service
VITE_API_COGNITIVE_SERVICE_BASE_URL=http://localhost:6658/jobflux-service
VITE_API_TIMEOUT=30000
```

3. 启动开发服务器:

```bash
npm run dev
```

应用将在 `http://localhost:3000` 启动

### 构建生产版本

在构建前，确保环境变量正确设置（可以通过设置 `.env.production` 或者设置 CI/CD 的环境变量）

```bash
npm run build
```

构建产物将输出到 `dist` 目录

### 预览生产构建

```bash
npm run preview
```

## Docker 部署

### 构建镜像

```bash
docker build -t jobflux-board:latest .
```

### 运行容器

```bash
docker run -d -p 3000:80 \
  -e BASIC_SERVICE_URL=http://localhost:6657/jobflux-service \
  -e COGNITIVE_SERVICE_URL=http://localhost:6658/jobflux-service \
  jobflux-board:latest
```

### 使用 Makefile

```bash
# 构建镜像
make build

# 推送镜像到仓库
make push

# 构建并推送
make all
```

## 测试

```bash
# 运行测试
npm run test

# 运行测试并生成覆盖率报告
npm run test:coverage

# 运行测试 UI
npm run test:ui

# 单次运行测试
npm run test:run
```

## 项目结构

```
src/
├── features/          # 功能模块
│   ├── auth/         # 用户认证
│   ├── interview/    # 面试功能
│   ├── profile/      # 用户资料
│   ├── resume/       # 简历管理
│   ├── ability/      # 能力评估
│   └── configuration/# 系统配置
├── shared/           # 共享资源
│   ├── components/   # 通用组件
│   ├── services/     # 服务层
│   ├── contexts/     # React Context
│   ├── types/        # 类型定义
│   └── constants/    # 常量配置
├── routes/           # 路由配置
└── assets/           # 静态资源
```

## License

本项目采用 [GNU General Public License v3.0 (GPLv3)](./LICENSE) 协议开源。

Copyright (c) 2026 [SkyLee424](https://github.com/SkyLee424). All rights reserved.

根据 GPLv3 协议，任何人都可以自由地使用、修改和分发本项目。但**核心限制**如下：

1. **源码公开**：如果任何人基于本项目进行二次开发、修改并分发，其衍生软件的源代码**必须强制以 GPLv3 协议向公众开源**。
2. **版权保留**：任何人在任何衍生版本中，**必须完整保留原作者的版权声明**。
3. **禁止剽窃**：禁止任何人隐匿源码、将本项目据为己有用于评奖、大作业提交或商业闭源。
