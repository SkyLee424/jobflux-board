# API 错误处理基础设施

本文档描述了 API 错误处理集成系统的核心基础设施组件。

## 概述

错误处理基础设施提供了统一的方式来处理 API 错误，包括：

- 错误状态管理（ErrorProvider Context）
- 错误动作执行（ErrorManager）
- 通知系统（NotificationSystem）
- 路由导航（Router）

## 核心组件

### 1. ErrorManager

`ErrorManager` 类负责执行具体的错误处理动作。

**主要功能：**

- 根据错误类型执行不同的处理动作
- 认证错误：清除 token 并重定向到登录页
- 业务错误：显示用户友好的错误消息
- 系统错误：提供重试机制
- 配置错误：显示系统通知

**使用示例：**

```typescript
import { ErrorManager } from "./error-handling";
import { BrowserRouter } from "./router";
import { BasicNotificationSystem } from "./notification-system";

// 创建实例
const router = new BrowserRouter();
const notificationSystem = new BasicNotificationSystem();
const errorManager = new ErrorManager(router, notificationSystem);

// 设置全局实例
ErrorManager.setInstance(errorManager);

// 执行错误处理
await errorManager.executeAction(userFriendlyError, "auth-login");
```

### 2. ErrorProvider Context

`ErrorProvider` 是一个 React Context，用于在组件树中管理错误状态。

**主要功能：**

- 添加、移除、清除错误
- 处理错误并执行相应动作
- 管理多个错误状态
- 自动清理过期错误

**使用示例：**

```typescript
import { ErrorProvider } from './error-context';

function App() {
  return (
    <ErrorProvider errorManager={errorManager}>
      <YourApp />
    </ErrorProvider>
  );
}
```

### 3. NotificationSystem

`NotificationSystem` 接口定义了通知系统的标准方法。

**主要功能：**

- 显示错误消息
- 显示系统通知
- 显示重试提示
- 自动隐藏和手动关闭

**实现：**

- `BasicNotificationSystem`：基础实现，使用浏览器事件系统

**使用示例：**

```typescript
import { BasicNotificationSystem } from "./notification-system";

const notificationSystem = new BasicNotificationSystem();

// 显示消息
notificationSystem.showMessage("操作失败", "error", {
  duration: 5000,
  closable: true,
});

// 显示通知
notificationSystem.showNotification("配置错误", "API Key 无效", {
  actions: [{ label: "前往配置", onClick: () => router.push("/config") }],
});

// 显示重试提示
notificationSystem.showRetryPrompt(
  "系统繁忙",
  () => {
    // 重试逻辑
  },
  { maxRetries: 3 },
);
```

### 4. Router

`Router` 接口定义了路由导航的标准方法。

**主要功能：**

- 页面导航（push/replace）
- 保存和恢复重定向路径
- 获取当前路径

**实现：**

- `BrowserRouter`：基于浏览器 History API 的实现

**使用示例：**

```typescript
import { BrowserRouter } from "./router";

const router = new BrowserRouter();

// 保存当前路径
router.saveCurrentPath();

// 重定向到登录
router.replace("/login");

// 登录成功后恢复路径
const redirectPath = router.getRedirectPath();
if (redirectPath) {
  router.push(redirectPath);
  router.clearRedirectPath();
}
```

## 类型定义

### ErrorState

```typescript
interface ErrorState {
  id: string; // 唯一标识符
  code: number; // API 错误码
  message: string; // 用户友好的错误消息
  action: ErrorAction; // 错误处理动作
  requestId?: string; // API 请求 ID
  timestamp: number; // 错误发生时间戳
  source?: string; // 错误来源
  retryCount?: number; // 重试次数
  maxRetries?: number; // 最大重试次数
  retryable?: boolean; // 是否可重试
}
```

### ErrorAction

```typescript
enum ErrorAction {
  REDIRECT_LOGIN = "REDIRECT_LOGIN", // 重定向到登录页
  SHOW_MESSAGE = "SHOW_MESSAGE", // 显示错误消息
  RETRY = "RETRY", // 提供重试机制
  NOTIFY = "NOTIFY", // 显示系统通知
  NONE = "NONE", // 不执行任何操作
}
```

## 事件系统

通知系统使用浏览器自定义事件进行通信：

- `notification:message` - 显示消息
- `notification:notify` - 显示通知
- `notification:retry` - 显示重试提示
- `notification:hide-message` - 隐藏消息
- `notification:hide-notification` - 隐藏通知

UI 组件可以监听这些事件来显示相应的通知界面。

## 集成步骤

1. 创建 ErrorManager 实例
2. 在应用根组件中添加 ErrorProvider
3. 在服务层集成错误处理
4. 在组件中使用 useErrorContext hook

详细的集成步骤将在后续任务中实现。

## 注意事项

- ErrorManager 使用单例模式，确保全局只有一个实例
- ErrorProvider 必须在组件树的顶层使用
- 通知系统的 UI 实现需要在后续任务中完成
- Router 实现可以根据实际使用的路由库进行替换
