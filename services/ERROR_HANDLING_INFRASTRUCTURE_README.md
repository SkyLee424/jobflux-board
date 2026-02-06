# API 错误处理集成系统

## 概述

本系统提供了统一的 API 错误处理机制，让 React 组件能够自动响应不同类型的 API 错误。系统已完全集成到应用中，所有服务层的 API 调用都会自动处理错误。

## 架构组件

### 1. ErrorProvider (React Context)

- 位置：`services/error-context.tsx`
- 功能：提供全局错误状态管理
- 集成：已在 `App.tsx` 中作为最外层 Provider 包装整个应用

### 2. ErrorManager (错误管理器)

- 位置：`services/error-handling.ts`
- 功能：执行具体的错误处理动作
- 初始化：在 `App.tsx` 中创建并设置为全局单例

### 3. NotificationSystem (通知系统)

- 位置：`services/notification-system.ts`
- 功能：显示错误消息、通知和重试提示
- 实现：使用浏览器事件系统，UI 组件可监听事件显示通知

### 4. Router (路由管理)

- 位置：`services/router.ts`
- 功能：处理页面导航和路径保存/恢复
- 集成：与应用的 phase-based 路由系统集成

### 5. BaseService (服务基类)

- 位置：`services/base-service.ts`
- 功能：为所有服务提供自动错误处理
- 使用：所有服务类（AuthService、InterviewService 等）都继承此类

## 错误处理流程

```
API 调用 → 错误发生 → BaseService.handleAPICall
    ↓
APIErrorHandler.handle (解析错误)
    ↓
ErrorManager.executeAction (执行动作)
    ↓
根据 action 类型执行相应操作：
- REDIRECT_LOGIN: 清除认证信息 → 保存当前路径 → 重定向到登录页
- SHOW_MESSAGE: 显示错误消息（位置根据错误来源确定）
- RETRY: 显示重试按钮（支持指数退避）
- NOTIFY: 显示系统通知（配置错误等）
- NONE: 不执行任何操作
```

## 服务实例初始化

所有服务实例在 `App.tsx` 中通过 `useEffect` 自动设置 ErrorManager：

```typescript
useEffect(() => {
  if (errorManager) {
    authService.setErrorManager(errorManager);
    resumeService.setErrorManager(errorManager);
    interviewService.setErrorManager(errorManager);
    abilityService.setErrorManager(errorManager);
    configurationService.setErrorManager(errorManager);
    fileService.setErrorManager(errorManager);

    console.log("ErrorManager initialized and set for all services");
  }
}, [errorManager]);
```

## 错误类型和处理策略

### 1. 认证错误 (2xxxx)

- **动作**: REDIRECT_LOGIN
- **处理**:
  - 清除 localStorage 和 sessionStorage 中的认证信息
  - 保存当前页面路径
  - 显示警告消息
  - 重定向到登录页
  - 登录成功后恢复原路径

### 2. 业务逻辑错误 (3xxxx, 5xxxx, 6xxxx, 7xxxx)

- **动作**: SHOW_MESSAGE
- **处理**:
  - 根据错误码和来源确定显示位置（top/center/bottom）
  - 显示用户友好的错误消息
  - 5 秒后自动隐藏
  - 支持手动关闭

### 3. 系统错误 (1xxxx)

- **动作**: RETRY
- **处理**:
  - 显示重试按钮
  - 支持指数退避重试（1s, 2s, 4s）
  - 显示重试进度
  - 最多重试 3 次
  - 达到最大次数后显示联系支持提示

### 4. 配置错误 (4xxxx)

- **动作**: NOTIFY
- **处理**:
  - 显示系统通知栏
  - 提供"前往配置"操作按钮
  - 不自动隐藏
  - 支持手动关闭

## 使用方法

### 在组件中使用

```typescript
import { useErrorHandler } from './services/error-context';

function MyComponent() {
  const { handleError, errors, clearErrors } = useErrorHandler('my-component');

  const handleAction = async () => {
    try {
      await someAPICall();
    } catch (error) {
      // 错误会自动被 BaseService 处理
      // 组件可以选择显示额外的本地错误处理
      console.error('Action failed:', error);
    }
  };

  return <div>...</div>;
}
```

### 在服务中使用

服务类已经自动继承了错误处理能力，无需额外代码：

```typescript
class MyService extends BaseService {
  async myMethod() {
    // handleAPICall 会自动处理错误
    return this.handleAPICall(
      () => apiClient.post("/endpoint", data),
      "my-service-method",
    );
  }
}
```

## 测试

### 单元测试

- `App.test.tsx`: 验证 ErrorProvider 集成
- `services/error-handling-integration.test.ts`: 验证 ErrorManager 各种错误处理动作
- `services/base-service.test.ts`: 验证 BaseService 错误处理流程

### 运行测试

```bash
npm test -- error-handling-integration.test.ts --run
```

## 调试

在浏览器控制台中，你应该看到：

```
ErrorManager initialized and set for all services
```

如果看到以下错误，说明 ErrorManager 未正确初始化：

```
ErrorManager not available, skipping error handling
```

## 已知问题和解决方案

### 问题：认证错误不重定向

**原因**: 服务实例在模块加载时创建，此时 ErrorManager 还未初始化

**解决方案**: 在 `App.tsx` 的 `useEffect` 中，当 ErrorManager 创建后，立即更新所有服务实例的 errorManager 引用

### 问题：错误消息显示位置不正确

**原因**: 错误来源（source）参数未正确传递

**解决方案**: 在调用 `handleAPICall` 时，确保传递有意义的 source 参数，如 'auth-login', 'interview-create' 等

## 扩展性

### 添加新的错误类型

1. 在 `services/api.ts` 的 `APIErrorHandler.handle()` 中添加新的错误码映射
2. 在 `services/error-handling.ts` 的 `ErrorManager.executeAction()` 中添加新的处理逻辑
3. 其他组件无需修改

### 添加新的通知类型

1. 在 `NotificationSystem` 接口中添加新方法
2. 在 `BasicNotificationSystem` 中实现该方法
3. 在 `ErrorManager` 中调用新方法

## 性能考虑

- ErrorManager 使用单例模式，避免重复创建
- 服务实例在应用启动时创建一次，后续只更新 errorManager 引用
- 错误处理是异步的，不会阻塞主线程
- 通知系统使用浏览器事件，性能开销极小

## 安全性

- 认证错误会清除所有本地存储的敏感信息
- 支持 localStorage 和 sessionStorage 双重清理
- 错误消息不包含敏感的技术细节
- 所有错误都经过 APIErrorHandler 转换为用户友好的消息
