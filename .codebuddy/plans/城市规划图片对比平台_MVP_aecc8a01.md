---
name: 城市规划图片对比平台 MVP
overview: 创建一个城市规划图片对比网站MVP，含图片库管理、随机/分类对比、三选一投票、专题对比、管理员数据看板。
design:
  architecture:
    framework: react
  fontSystem:
    fontFamily: PingFang SC
    heading:
      size: 28px
      weight: 600
    subheading:
      size: 20px
      weight: 500
    body:
      size: 16px
      weight: 400
todos:
  - id: init-project-structure
    content: 初始化项目目录结构，分别用 Vite 创建前端 React+TS 项目、Express+TS 后端项目，配置 package.json 和基础依赖
    status: completed
  - id: setup-database
    content: 创建 MySQL 数据库和全部表结构（admins/categories/images/topics/topic_images/votes/settings），编写建表SQL和初始管理员数据脚本
    status: completed
  - id: implement-backend-api-public
    content: 实现后端公开API：分类列表、随机图片对、专题列表、专题对比、提交投票(防重复)、获取全局设置
    status: completed
    dependencies:
      - setup-database
  - id: implement-backend-api-admin
    content: 实现后端管理API：管理员登录(JWT中间件)、图片CRUD(multer上传)、分类CRUD、专题CRUD、系统设置、全部统计数据接口
    status: completed
    dependencies:
      - setup-database
  - id: implement-frontend-public
    content: 实现访客端：导航栏、分类筛选栏、双图并排对比组件(react-zoom-pan-pinch)、三选一投票面板、专题列表和专题对比页面
    status: completed
    dependencies:
      - init-project-structure
  - id: implement-frontend-admin
    content: 实现管理端：登录页、侧边栏布局、图片管理页(上传Modal+Table)、分类管理、专题管理、数据总览(含图表统计)、系统设置页
    status: completed
    dependencies:
      - init-project-structure
  - id: generate-sample-data
    content: 使用 [skill:多模态内容生成] 生成6-10张城市规划测试图片，创建示例分类并导入数据库作为演示数据
    status: completed
  - id: integration-testing
    content: 前后端联调测试完整流程：访客查看对比/投票 -> 管理员登录查看数据统计，修复集成问题
    status: completed
    dependencies:
      - implement-backend-api-public
      - implement-backend-api-admin
      - implement-frontend-public
      - implement-frontend-admin
      - generate-sample-data
---

## 产品概述

一个面向城市规划领域的图片对比调研平台。访客可以对比两张城市规划相关图片并投票表达倾向，管理员管理图片库并查看统计数据。

## 核心功能

1. **访客端 - 图片对比与投票**

- 从全图库随机抽取两张图片，左右并排展示，各自支持放大/缩小
- 用户可通过分类筛选器切换到指定分类内的随机对比
- 三选一投票：左图更贴合 / 右图更贴合 / 两者相似
- 管理员创建的固定专题对比，带有自定义问题

2. **管理端 - 图片与数据管理**

- 管理员登录（账号密码）
- 图片管理：上传、分类、删除（支持几百到上千张图片）
- 分类管理：创建/编辑/删除分类
- 固定专题管理：创建对比专题，选择专题内图片，自定义对比问题
- 系统设置：可修改全局默认对比问题
- 数据统计：查看投票结果（按图片、按分类、按专题汇总）

3. **权限控制**

- 游客：可浏览对比页面并投票，无法查看统计数据
- 管理员：登录后可访问管理后台查看全部数据

## 推荐技术栈

| 层 | 技术选型 | 说明 |
| --- | --- | --- |
| 前端框架 | **React 18 + TypeScript** | 组件化开发，生态丰富 |
| 构建工具 | **Vite** | 快速开发构建 |
| 前端UI | 访客端：**Tailwind CSS**（自定义精美界面）<br>管理端：**Ant Design 5**（表格/表单/图表） | 两者结合，兼顾美观与开发效率 |
| 状态管理 | **React Context + useReducer** | MVP无需引入Redux等重型方案 |
| 后端框架 | **Node.js + Express + TypeScript** | 前后端统一语言 |
| 数据库 | **MySQL** | 关系型数据库，成熟稳定 |
| 图片存储 | **本地文件系统**（server/uploads/） | MVP阶段本地存储，后续可迁移至对象存储 |
| 认证方式 | **JWT（JSON Web Token）** | 无状态认证，适合API服务 |
| 图片缩放 | **react-zoom-pan-pinch** | 成熟的React图片缩放平移库 |


## 实现方案

### 系统架构

采用前后端分离的单页应用架构，前端React SPA通过RESTful API与后端通信，后端处理业务逻辑和数据持久化。

```
用户浏览器 (React SPA)
     |
     | HTTP REST API
     v
Express 服务器 (TypeScript)
     |
     | MySQL2
     v
MySQL 数据库
     |
     v
文件系统 (uploads/ 图片存储)
```

### 数据库设计

6张核心表：

| 表名 | 用途 | 关键字段 |
| --- | --- | --- |
| **admins** | 管理员账号 | id, username, password_hash, created_at |
| **categories** | 图片分类 | id, name, description, created_at |
| **images** | 图片信息 | id, title, filename, original_name, category_id, url, width, height, created_at |
| **topics** | 固定对比专题 | id, title, question_text(自定义问题), created_at |
| **topic_images** | 专题关联图片 | id, topic_id, image_id |
| **votes** | 投票记录 | id, left_image_id, right_image_id, result(enum:left/right/both), topic_id(nullable), session_id, created_at |
| **settings** | 系统设置 | id, key, value |


### API接口设计

**公开接口（无需登录）：**

- `GET /api/categories` — 获取所有分类
- `GET /api/images/random?category_id=xxx` — 获取随机两张图片
- `GET /api/topics` — 获取固定专题列表
- `GET /api/topics/:id` — 获取专题详情及关联图片
- `GET /api/topics/:id/compare` — 获取专题的随机一对对比图片
- `POST /api/votes` — 提交投票
- `GET /api/settings/public` — 获取全局设置（默认对比问题）

**管理接口（需JWT认证，中间件校验）：**

- `POST /api/admin/login` — 管理员登录，返回JWT
- `GET /api/admin/stats/overview` — 总览统计数据（图片数、投票数、分类数、专题数）
- `GET /api/admin/stats/by-image` — 按图片统计投票结果
- `GET /api/admin/stats/by-category` — 按分类统计投票分布
- `GET /api/admin/stats/by-topic` — 按专题统计投票结果
- `GET /api/admin/stats/trends` — 近7天投票趋势
- `GET /api/admin/stats/top-images` — 被选为"更贴合"最多的Top10图片
- `POST /api/admin/images` — 上传图片（multer处理文件）
- `GET /api/admin/images` — 获取图片列表（分页）
- `DELETE /api/admin/images/:id` — 删除图片
- `CRUD /api/admin/categories` — 分类的增删改查
- `CRUD /api/admin/topics` — 专题的增删改查（含关联图片管理）
- `PUT /api/admin/settings` — 更新系统设置

### 关键设计决策

1. **防重复投票**：使用 session_id（localStorage生成UUID）标记匿名用户，同一session对同一对图片只允许投一次票；专题内同一session对同一专题只允许投一次
2. **随机配对性能**：几百到上千张图片量级，使用 `ORDER BY RAND() LIMIT 2` 配合分类筛选即可满足性能，无需额外优化
3. **图片缩放**：使用 `react-zoom-pan-pinch` 库，支持鼠标滚轮缩放、拖拽平移，开箱即用
4. **文件上传**：使用 multer 中间件处理图片上传，限制仅为图片格式（jpg/png/webp），单文件上限10MB
5. **专题与随机模式共存**：设计上专题和随机模式是完全独立的两个入口。首页默认随机模式（可筛选分类），专题作为单独的导航入口

### 实施注意事项

1. **图片性能**：上传时生成缩略图（sharp库 400px宽）用于管理列表展示。对比页加载原图，使用 loading="lazy" 优化
2. **日志**：使用 console.log/warn/error 分级记录，仅记录操作摘要（上传成功/失败、投票提交、登录尝试），不记录图片二进制数据
3. **向后兼容**：session_id 字段设计为 varchar(36) UUID格式，后续如需用户系统可添加 users 表关联 votes.session_id
4. **图片扩展性**：存储路径设计为 `/uploads/{timestamp}_{filename}` 避免重名冲突，后续迁移对象存储只需修改文件读写逻辑

## 设计架构

### 页面规划

共 **4个核心页面** + **1个管理后台**：

#### 1. 首页 - 随机图片对比页

- **顶部导航栏**：左侧Logo + 导航链接（"随机对比"默认高亮 + "专题对比" + "管理后台"）
- **分类筛选栏**：横向可滑动标签式分类筛选器，默认选中"全部"，点击切换分类，活跃标签有下划线高亮效果
- **对比问题区**：居中显示对比引导问题（系统默认或专题自定义），灰色次要文本
- **双图对比区**：左右两张图片等宽并排展示，各自独立包裹在 `react-zoom-pan-pinch` 组件中，底部有缩放控制按钮（+ / - / 重置）和当前缩放比例显示
- **图片标签**：每张图下方显示图片标题（加粗）和所属分类标签（小圆角标签）
- **投票面板**：三个等宽大圆角按钮横排 — [左图更贴合] / [两者相似] / [右图更贴合]，选中状态有绿色边框高亮，点击后显示"投票成功"的简短过渡动画
- **换一组/继续对比按钮**：投票成功后出现，点击刷新图片对
- **底部**：简约版权信息

#### 2. 专题对比页

- 顶部复用导航栏
- **专题列表**：卡片式网格布局展示所有固定专题，每个卡片包含专题标题、图片对数量、累计投票数
- 点击卡片进入专题内对比页面，布局同首页但：不可切换分类筛选、显示专题自定义问题、只从专题内图片随机配对

#### 3. 管理后台 - 登录页

- 居中简约登录卡片，背景使用柔和的渐变绿
- Logo + 用户名输入框 + 密码输入框 + 登录按钮
- 输入框统一样式，圆角

#### 4. 管理后台 - 数据总览 Dashboard

- **侧边栏**：深色背景，5个导航项（数据总览 / 图片管理 / 分类管理 / 专题管理 / 系统设置），当前选中项高亮
- **顶部栏**：显示系统名称 + 管理员用户名 + 退出按钮
- **统计卡片**：4个卡片横排（总图片数、总投票数、分类数、专题数），带小图标
- **投票趋势图**：近7天投票数柱状图（Ant Design Charts 或简单CSS柱状图）
- **热门图片排行**：被选为"更贴合"次数最多的Top10图片列表，带排名序号和缩略图

#### 5. 管理后台 - 图片管理

- **操作栏**：顶部"上传图片"按钮，点击弹出Modal弹窗（选择文件 + 输入标题 + 选择分类下拉）
- **图片列表**：Ant Design Table，列含缩略图（小）、标题、所属分类标签、上传时间、投票次数、操作（删除按钮带二次确认）
- **顶部分类筛选**：下拉筛选器快速过滤

#### 6. 管理后台 - 分类/专题/设置

- **分类管理**：Table列表 + 新建/编辑Modal（名称+描述）
- **专题管理**：Table列表 + 新建/编辑Modal（标题+问题+从图片库多选图片），详情可查看专题内投票统计
- **系统设置**：表单页，默认对比问题文本输入框 + 保存按钮

## Agent Extensions

### Skill: 多模态内容生成

- **用途**：生成城市规划相关的测试样例图片，用于开发阶段快速填充图片库进行功能验证和UI展示
- **预期产出**：生成6-10张不同风格/类别的城市规划示意图片，涵盖公园、道路、建筑、公共空间等分类

### SubAgent: code-explorer

- **用途**：在项目搭建过程中，如需快速查阅第三方库（react-zoom-pan-pinch、Ant Design）的API文档或配置方式，可使用此子代理进行高效检索