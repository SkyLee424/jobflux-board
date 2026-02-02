# API 错误处理系统

## 概述

本文档描述了 JobFlux AI 面试平台的完整错误处理系统实现。该系统提供了统一的错误处理、重试机制和用户通知功能。

## 已实现的组件

### 1. ApiCode 枚举 (`services/api.ts`)

定义了所有 API 错误码，完全基于后端 API 文档：

- **系统级错误 (1xxxx)**: INTERNAL_ERROR
- **认证错误 (2xxxx)**: TOKEN_EXPIRED, TOKEN_INVALID, NO_PERMISSION, NEED_LOGIN, UNSUPPORTED_AUTH_PROTOCOL
- **用户模块 (3xxxx)**: USER_ALREADY_EXISTS, USER_NOT_EXIST, USER_PASSWORD_INCORRECT
- **LLM 配置 (4xxxx)**: LLM_CONFIG_INVALID, UNSUPPORT_LLM_PROVIDER_TYPE, LLM_API_KEY_INVALID, LLM_BASE_URL_INVALID, LLM_UNEXPECTED_RESPONSE
- **简历模块 (5xxxx)**: RESUME_NOT_EXIST
- **面试会话 (6xxxx)**: INTERVIEW_SESSION_NOT_EXIST, INTERVIEW_CANNOT_TERMINATE
- **文件模块 (7xxxx)**: FILE_NOT_EXIST, UNKNOWN_FILE_TYPE

### 2. APIErrorHandler 类 (`services/api.ts`)

将 API 错误码映射为用户友好的提示信息，并决定处理动作：

**错误处理动作类型**:

- `NONE`: 成功响应
- `REDIRECT_LOGIN`: 认证失败，重定向到登录页
- `SHOW_MESSAGE`: 显示错误消息
- `RETRY`: 可重试的错误
- `NOTIFY`: 通知类错误

**特性**:

- ✅ 自动识别认证错误并触发登录重定向
- ✅ 为每种错误类型提供中文友好提示
- ✅ 支持自定义错误消息回退
- ✅ 包含 request_id 用于问题追踪

### 3. RetryManager 类 (`services/api.ts`)

提供指数退避重试机制：

**特性**:

- ✅ 可配置的最大重试次数
- ✅ 指数退避延迟策略
- ✅ 智能识别可重试错误（网络错误、超时、系统繁忙）
- ✅ 自动跳过不可重试的业务错误

**默认配置**:

- 最大重试次数: 3
- 初始延迟: 1000ms
- 退避倍数: 2 (1s → 2s → 4s)

### 4. 全局通知系统 (`services/notification.ts`)

React Context 实现的 Toast 通知组件：

**通知类型**:

- `success`: 成功操作（绿色）
- `error`: 错误提示（红色）
- `warning`: 警告信息（黄色）
- `info`: 一般信息（蓝色）

**特性**:

- ✅ 自动消失（可配置持续时间）
- ✅ 手动关闭按钮
- ✅ 滑入动画效果
- ✅ 支持多个通知同时显示
- ✅ 响应式设计
- ✅ 可在 React 组件外使用（通过 notify 对象）

## 文件结构

```
services/
├── api.ts                          # API 客户端、错误处理、重试管理
├── notification.ts                 # 全局通知系统
├── API_ERROR_HANDLING_README.md    # 本文档
├── ERROR_HANDLING_USAGE.md         # 使用指南
├── error-handling-example.tsx      # 集成示例
└── verify-error-handling.ts        # 验证脚本
```

## 验证结果

所有核心功能已通过验证：

```
✅ ApiCode 枚举定义正确
✅ APIErrorHandler 正确处理所有错误类型
✅ RetryManager 重试机制工作正常
✅ 错误消息映射准确
✅ 错误动作分类合理
```

运行验证脚本：

```bash
npx tsx services/verify-error-handling.ts
```

## 快速开始

### 1. 在 App.tsx 中集成通知系统

```typescript
import { NotificationProvider } from './services/notification';

function App() {
    return (
        <NotificationProvider>
            {/* 你的应用组件 */}
        </NotificationProvider>
    );
}
```

### 2. 在组件中使用

```typescript
import { useNotification } from './services/notification';
import { basicServiceAPIClient, RetryManager } from './services/api';

function MyComponent() {
    const notification = useNotification();

    const handleLogin = async () => {
        try {
            const result = await RetryManager.withRetry(
                () => basicServiceAPIClient.post('/users/login', { username, password })
            );
            notification.success('登录成功！');
        } catch (error) {
            notification.error(error.message);
        }
    };

    return <button onClick={handleLogin}>登录</button>;
}
```

### 3. 监听全局认证事件

```typescript
useEffect(() => {
  const handleAuthRequired = () => {
    window.location.href = "/login";
  };
  window.addEventListener("auth:required", handleAuthRequired);
  return () => window.removeEventListener("auth:required", handleAuthRequired);
}, []);
```

## 错误场景覆盖

| 错误类型     | 错误码 | 用户提示                         | 处理动作       |
| ------------ | ------ | -------------------------------- | -------------- |
| 成功         | 0      | 操作成功                         | NONE           |
| Token 过期   | 20001  | 登录已失效，请重新登录           | REDIRECT_LOGIN |
| 无权限       | 20003  | 您没有权限执行此操作             | REDIRECT_LOGIN |
| 用户已存在   | 30001  | 该邮箱或手机号已被注册           | SHOW_MESSAGE   |
| 密码错误     | 30003  | 用户名或密码错误                 | SHOW_MESSAGE   |
| AI 配置错误  | 40001  | AI 配置异常，请检查 API Key 设置 | NOTIFY         |
| 简历不存在   | 50001  | 简历文件不存在或已被删除         | SHOW_MESSAGE   |
| 无法结束面试 | 60002  | 当前面试状态无法强制结束         | SHOW_MESSAGE   |
| 文件不存在   | 70001  | 文件不存在                       | SHOW_MESSAGE   |
| 文件格式错误 | 70002  | 不支持的文件格式                 | SHOW_MESSAGE   |
| 系统错误     | 10001  | 系统繁忙，请稍后再试             | RETRY          |

## 最佳实践

1. **始终使用 RetryManager 包装网络请求**

   ```typescript
   await RetryManager.withRetry(() => basicServiceAPIClient.get("/data"));
   ```

2. **使用通知系统提供即时反馈**

   ```typescript
   notification.success("操作成功");
   notification.error("操作失败");
   ```

3. **处理 SSE 连接错误时实现重连**

   ```typescript
   onError: (error) => {
     notification.error("连接中断");
     setTimeout(() => reconnect(), 3000);
   };
   ```

4. **关键操作前显示确认对话框**
   ```typescript
   if (window.confirm("确定要删除吗？")) {
     await deleteOperation();
   }
   ```

## 下一步

该错误处理系统已准备好在以下任务中使用：

- ✅ Task 2.1: 实现认证服务层
- ✅ Task 2.2: 重构 Auth 组件
- ✅ Task 3.1: 实现文件服务层
- ✅ Task 4.1: 实现简历服务层
- ✅ Task 5.1: 实现面试服务层
- ✅ Task 5.2: 重构 InterviewRoom 组件

所有后续的 API 集成都应该使用这个统一的错误处理系统。

## 相关文档

- [使用指南](./ERROR_HANDLING_USAGE.md) - 详细的使用说明和验证步骤
- [集成示例](./error-handling-example.tsx) - 实际应用场景的代码示例
- [API 文档](../.kiro/steering/apis.md) - 后端 API 接口文档

## 技术细节

### APIClient 集成

APIClient 已经集成了错误处理：

- 自动注入 JWT Token
- 自动处理 API 响应
- 认证错误时自动清除 Token 并触发 `auth:required` 事件
- 统一的错误抛出机制

### SSEClient 集成

SSEClient 支持流式通信的错误处理：

- 连接错误回调
- 消息解析错误处理
- 自动断开连接清理

### 通知系统架构

- React Context 提供全局状态
- 自动管理通知生命周期
- 支持组件内外使用
- 响应式 UI 设计

## 维护说明

### 添加新的错误码

1. 在 `ApiCode` 枚举中添加新的错误码
2. 在 `APIErrorHandler.handle()` 方法中添加对应的处理逻辑
3. 更新本文档的错误场景覆盖表格
4. 在验证脚本中添加测试用例

### 修改错误提示文案

在 `APIErrorHandler.handle()` 方法中找到对应的错误码，修改 `message` 字段即可。

### 调整重试策略

修改 `RetryManager.isRetryableError()` 方法来调整哪些错误应该被重试。

## 总结

错误处理系统已完整实现并验证通过，包括：

- ✅ 完整的错误码枚举（基于 API 文档）
- ✅ 智能的错误处理器（用户友好提示 + 自动化处理）
- ✅ 可靠的重试管理器（指数退避 + 智能识别）
- ✅ 美观的通知系统（四种类型 + 动画效果）
- ✅ 完善的文档和示例
- ✅ 验证脚本确保质量

系统已准备好在后续的 API 集成任务中使用。
