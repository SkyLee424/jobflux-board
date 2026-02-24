# Interview Service

面试服务层，提供与 jobflux-service 后端的面试管理功能集成。

## 功能概述

InterviewService 提供以下核心功能：

1. **创建面试会话** - 配置并启动新的模拟面试
2. **终止面试** - 强制结束进行中的面试会话
3. **获取面试结果** - 查看面试评估报告和详细评分
4. **查询面试历史** - 分页获取历史面试记录
5. **获取对话历史** - 查看面试过程中的完整对话记录

## 使用方法

### 导入服务

```typescript
import { interviewService } from "./services/interview";
```

### 1. 创建面试会话

```typescript
const config = {
  job_description: "资深后端开发工程师，负责微服务架构设计...",
  interview_type: 1, // 1: 技术面试, 2: HR面试
  interview_preference: 2, // 1: 中性, 2: 偏八股, 3: 偏项目
  is_stress_test: 0, // 0: 否, 1: 是
};

try {
  const response = await interviewService.createInterview(config);
  console.log("面试ID:", response.interview_id);
  console.log("状态:", response.status); // 1: 进行中
} catch (error) {
  console.error("创建面试失败:", error);
}
```

### 2. 终止面试会话

```typescript
const interviewId = "123";

try {
  await interviewService.terminateInterview(interviewId);
  console.log("面试已终止");
} catch (error) {
  console.error("终止面试失败:", error);
}
```

### 3. 获取面试结果

```typescript
const interviewId = "123";

try {
  const result = await interviewService.getInterviewResults(interviewId);

  console.log("整体反馈:", result.overall_feedback);
  console.log("优势:", result.strengths);
  console.log("劣势:", result.weaknesses);
  console.log("改进建议:", result.improvement_suggestions);

  // 雷达图数据
  result.radar_data_snapshot.forEach((dimension) => {
    console.log(`维度 ${dimension.dimension_id}: ${dimension.score}分`);
  });
} catch (error) {
  console.error("获取面试结果失败:", error);
}
```

### 4. 查询面试历史

```typescript
const pagination = {
  page: 1,
  size: 10,
};

try {
  const history = await interviewService.getInterviewHistory(pagination);

  console.log("总记录数:", history.total);

  history.list.forEach((item) => {
    console.log("面试ID:", item.interview_id);
    console.log("类型:", item.interview_type === 1 ? "技术面试" : "HR面试");
    console.log("状态:", item.status); // 1: 进行中, 2: 已完成, 3: 已中断
    console.log("创建时间:", item.created_at);
  });
} catch (error) {
  console.error("获取面试历史失败:", error);
}
```

### 5. 获取对话历史

```typescript
const interviewId = "123";
const pagination = {
  page: 1,
  size: 20,
};

try {
  const chatHistory = await interviewService.getChatHistory(
    interviewId,
    pagination,
  );

  console.log("总消息数:", chatHistory.total);

  chatHistory.list.forEach((message) => {
    const role = message.role === 1 ? "面试官" : "候选人";
    console.log(`[${role}] ${message.created_at}`);
    console.log(message.content);
  });
} catch (error) {
  console.error("获取对话历史失败:", error);
}
```

## 数据类型

### InterviewCreateRequest

```typescript
interface InterviewCreateRequest {
  job_description: string; // 职位描述
  interview_type: number; // 1: Tech, 2: HR
  interview_preference: number; // 1: 中性, 2: 偏八股, 3: 偏项目
  is_stress_test: number; // 0: 否, 1: 是
}
```

### InterviewResponse

```typescript
interface InterviewResponse {
  interview_id: string; // 面试会话ID
  status: number; // 1: 进行中, 2: 已完成, 3: 已中断
}
```

### InterviewResult

```typescript
interface InterviewResult {
  status: number; // 面试状态
  interview_type: number; // 面试类型
  is_stress_test: boolean; // 是否压力测试
  overall_feedback: string; // 整体反馈
  strengths: string[]; // 优势列表
  weaknesses: string[]; // 劣势列表
  improvement_suggestions: string[]; // 改进建议
  radar_data_snapshot: DimensionScore[]; // 雷达图数据快照
}
```

### DimensionScore

```typescript
interface DimensionScore {
  dimension_id: number; // 维度ID (1-5)
  score: number; // 评分 (0-100)
}
```

维度说明：

- 1: 专业技术深度 (Technical Depth)
- 2: 逻辑思维能力 (Cognitive & Logical Ability)
- 3: 沟通表达能力 (Communication & Interpersonal)
- 4: 工程实战经验 (Practical Experience)
- 5: 职业行为素质 (Behavioral & Professionalism)

### InterviewHistoryResponse

```typescript
interface InterviewHistoryResponse {
  total: number; // 总记录数
  list: InterviewHistoryItem[]; // 面试记录列表
}
```

### ChatHistoryResponse

```typescript
interface ChatHistoryResponse {
  total: number; // 总消息数
  list: ChatHistoryMessage[]; // 消息列表
}
```

### ChatHistoryMessage

```typescript
interface ChatHistoryMessage {
  role: number; // 1: 面试官 (AI), 2: 候选人 (User)
  content: string; // 消息内容（面试官为文本，候选人为音频URL）
  created_at: string; // 创建时间
}
```

## 错误处理

所有方法都会抛出错误，建议使用 try-catch 进行错误处理：

```typescript
try {
  const result = await interviewService.createInterview(config);
  // 处理成功结果
} catch (error) {
  if (error instanceof Error) {
    // 显示用户友好的错误消息
    console.error("操作失败:", error.message);
  }
}
```

常见错误：

- `登录已失效，请重新登录` - Token 过期或无效
- `当前面试状态无法强制结束` - 面试已完成或已中断
- `系统繁忙，请稍后再试` - 服务器错误

## 注意事项

1. **认证要求**：所有 API 调用都需要有效的 JWT Token
2. **分页参数**：page 从 1 开始，size 建议设置为 10-50
3. **面试状态**：
   - 1: 进行中 - 可以继续对话或终止
   - 2: 已完成 - 正常结束，有完整结果
   - 3: 已中断 - 异常中断，可能结果不完整
4. **对话内容**：候选人的 content 字段为音频文件 URL，需要额外处理播放

## 集成示例

### React 组件中使用

```typescript
import { useState, useEffect } from 'react';
import { interviewService } from './services/interview';

function InterviewHistory() {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        loadHistory();
    }, []);

    const loadHistory = async () => {
        setLoading(true);
        try {
            const result = await interviewService.getInterviewHistory({
                page: 1,
                size: 10,
            });
            setHistory(result.list);
        } catch (error) {
            console.error('加载历史失败:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            {loading ? (
                <p>加载中...</p>
            ) : (
                <ul>
                    {history.map(item => (
                        <li key={item.interview_id}>
                            {item.created_at} - {item.overall_feedback}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
```

## 相关文档

- [API 客户端文档](./API_CLIENT_README.md)
- [认证服务文档](./AUTH_SERVICE_README.md)
- [错误处理文档](./API_ERROR_HANDLING_README.md)
