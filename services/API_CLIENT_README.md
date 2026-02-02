# API Client 基础架构

本文档描述了 `services/api.ts` 中实现的 API 客户端基础架构。

## 概述

API 客户端提供了与 jobflux-service 后端服务通信的完整功能，包括：

- ✅ 基于 Fetch 的 HTTP 请求封装
- ✅ 自动 JWT Token 注入
- ✅ 统一的响应处理和错误处理
- ✅ Server-Sent Events (SSE) 流式通信支持
- ✅ 请求取消支持 (AbortController)

## 核心类

### 1. APIClient

主要的 HTTP 客户端类，支持所有标准 HTTP 方法。

#### 特性

- **自动认证**: 自动在请求头中注入 JWT Token
- **Token 管理**: 自动保存和加载 Token 到 localStorage
- **错误处理**: 统一处理 API 错误响应
- **类型安全**: 完整的 TypeScript 类型支持

#### 方法

```typescript
// 创建实例
const client = new APIClient('/jobflux-service');

// Token 管理
client.setToken(token: string | null): void
client.getToken(): string | null

// HTTP 方法
client.get<T>(endpoint: string, signal?: AbortSignal): Promise<T>
client.post<T>(endpoint: string, body?: any, signal?: AbortSignal): Promise<T>
client.put<T>(endpoint: string, body?: any, signal?: AbortSignal): Promise<T>
client.patch<T>(endpoint: string, body?: any, signal?: AbortSignal): Promise<T>
client.delete<T>(endpoint: string, signal?: AbortSignal): Promise<T>
```

### 2. SSEClient

处理 Server-Sent Events 流式通信的客户端类。

#### 特性

- **流式数据接收**: 实时接收服务器推送的数据
- **连接管理**: 自动管理连接生命周期
- **错误处理**: 处理连接错误和重连

#### 方法

```typescript
// 创建实例
const sseClient = new SSEClient('/jobflux-service');

// 开始面试对话
sseClient.startInterviewChat(
  interviewId: string,
  fileId: string,
  token: string,
  onMessage: (data: string) => void,
  onComplete: () => void,
  onError: (error: Error) => void
): Promise<void>

// 断开连接
sseClient.disconnect(): void

// 检查连接状态
sseClient.isConnected(): boolean
```

### 3. APIErrorHandler

统一的错误处理器，将 API 错误码映射为用户友好的提示信息。

#### 错误处理策略

| 错误类型 | 错误码范围  | 处理动作                      |
| -------- | ----------- | ----------------------------- |
| 认证错误 | 20000-29999 | REDIRECT_LOGIN (自动跳转登录) |
| 用户错误 | 30000-39999 | SHOW_MESSAGE (显示错误提示)   |
| 系统错误 | 10000-19999 | RETRY (提供重试选项)          |
| 业务错误 | 其他        | SHOW_MESSAGE 或 NOTIFY        |

## 使用示例

### 基础使用

```typescript
import { basicServiceAPIClient, sseClient } from "./services/api";

// 1. 用户登录
const loginResponse = await basicServiceAPIClient.post("/users/login", {
  username: "user",
  password: "pass",
});
basicServiceAPIClient.setToken(loginResponse.access_token);

// 2. 获取用户信息 (自动携带 Token)
const profile = await basicServiceAPIClient.get("/users/profile");

// 3. 创建面试
const interview = await basicServiceAPIClient.post("/interviews", {
  job_description: "后端开发工程师",
  interview_type: 1,
  interview_preference: 2,
  is_stress_test: 0,
});
```

### SSE 流式对话

```typescript
// 开始面试对话
await sseClient.startInterviewChat(
  interviewId,
  audioFileId,
  basicServiceAPIClient.getToken()!,
  // 接收数据片段
  (chunk) => {
    console.log("Received:", chunk);
    updateUI(chunk);
  },
  // 对话完成
  () => {
    console.log("Chat completed");
    enableNextQuestion();
  },
  // 错误处理
  (error) => {
    console.error("Error:", error);
    showErrorMessage(error.message);
  },
);
```

### 请求取消

```typescript
const controller = new AbortController();

// 发起请求
const promise = basicServiceAPIClient.get("/some-endpoint", controller.signal);

// 取消请求
controller.abort();
```

## API 错误码

完整的错误码定义请参考 `ApiCode` 枚举：

```typescript
export enum ApiCode {
  SUCCESS = 0,

  // 系统错误 (1xxxx)
  INTERNAL_ERROR = 10001,

  // 认证错误 (2xxxx)
  TOKEN_EXPIRED = 20001,
  TOKEN_INVALID = 20002,
  NO_PERMISSION = 20003,
  NEED_LOGIN = 20004,

  // 用户错误 (3xxxx)
  USER_ALREADY_EXISTS = 30001,
  USER_NOT_EXIST = 30002,
  USER_PASSWORD_INCORRECT = 30003,

  // ... 更多错误码
}
```

## 认证流程

1. **登录**: 调用 `/users/login` 获取 access_token
2. **保存 Token**: 使用 `basicServiceAPIClient.setToken()` 保存到 localStorage
3. **自动注入**: 后续所有请求自动在 Header 中携带 Token
4. **Token 过期**: 自动触发 `auth:required` 事件，跳转登录页
5. **登出**: 调用 `basicServiceAPIClient.setToken(null)` 清除 Token

## 事件系统

### auth:required 事件

当检测到认证错误时，API 客户端会触发全局事件：

```typescript
window.addEventListener("auth:required", () => {
  // 跳转到登录页
  navigateToLogin();
});
```

## 文件结构

```
services/
├── api.ts                    # 核心实现
├── api-usage-example.ts      # 使用示例
├── api-validation.ts         # 验证脚本
└── API_CLIENT_README.md      # 本文档
```

## 验证

运行验证脚本确认功能正常：

```bash
npx tsx services/api-validation.ts
```

## 下一步

- [ ] Task 1.2: 实现错误处理系统（Toast 通知组件）
- [ ] Task 2.1: 实现认证服务层
- [ ] Task 3.1: 实现文件服务层
- [ ] Task 4.1: 实现简历服务层
- [ ] Task 5.1: 实现面试服务层

## 相关需求

- Requirements 1.2: 集成 jobflux-service API
- Requirements 2.3: 认证状态管理
- Requirements 8.1: SSE 流式通信
