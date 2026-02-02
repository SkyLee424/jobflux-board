# Resume Service

简历服务层，用于处理简历上传、解析和管理功能。

## 功能概述

- 触发简历解析
- 获取简历详情
- 轮询解析状态
- 完整的上传和解析工作流

## API 接口

### 1. 解析简历

触发简历文件的异步解析：

```typescript
import { resumeService } from "./services/resume";

const response = await resumeService.parseResume(fileId);
// response: { resume_id: string, status: number }
```

### 2. 获取简历详情

获取当前用户的简历信息：

```typescript
const resumeData = await resumeService.getResume();
// resumeData: {
//   resume_id: string,
//   resume_file_id: string,
//   resume_json: string,
//   target_job: string,
//   status: number,
//   updated_at: string
// }
```

### 3. 解析简历 JSON

将 `resume_json` 字段解析为结构化对象：

```typescript
const parsed = resumeService.parseResumeJson(resumeData.resume_json);
// parsed: {
//   skills?: string[],
//   projects?: string[],
//   educations?: string[],
//   work_experience?: string[]
// }
```

### 4. 轮询解析状态

持续轮询直到解析完成或失败：

```typescript
const finalData = await resumeService.pollResumeStatus({
  maxAttempts: 30, // 最大轮询次数（默认 30）
  interval: 2000, // 轮询间隔（毫秒，默认 2000）
  onProgress: (attempt, status) => {
    console.log(`Attempt ${attempt}, Status: ${status}`);
  },
});
```

### 5. 完整工作流

组合上传和解析的完整流程：

```typescript
// 假设已经通过 FileService 上传了文件
const fileResult = await fileService.uploadFile(1, resumeFile);

// 触发解析并等待完成
const resumeData = await resumeService.uploadAndParseResume(
  Number(fileResult.file_id),
  {
    maxAttempts: 30,
    interval: 2000,
    onProgress: (attempt, status) => {
      // 更新 UI 显示解析进度
      updateProgressUI(attempt, status);
    },
  },
);

// 解析完成，获取结构化数据
const parsedContent = resumeService.parseResumeJson(resumeData.resume_json);
```

## 状态码

简历解析状态使用 `ResumeStatus` 枚举：

```typescript
enum ResumeStatus {
  PARSING = 1, // 解析中
  SUCCESS = 2, // 解析成功
  FAILED = 3, // 解析失败
}
```

## 辅助方法

### 检查解析状态

```typescript
// 检查是否完成（成功或失败）
const isComplete = resumeService.isParsingComplete(status);

// 检查是否成功
const isSuccess = resumeService.isParsingSuccess(status);

// 检查是否失败
const isFailed = resumeService.isParsingFailed(status);
```

## 使用示例

### 完整的简历上传和解析流程

```typescript
import { fileService } from "./services/file";
import { resumeService, ResumeStatus } from "./services/resume";

async function handleResumeUpload(file: File) {
  try {
    // 1. 上传文件到对象存储
    setUploadStatus("uploading");
    const fileResult = await fileService.uploadFile(
      1, // file_type for resume
      file,
      (progress) => {
        setUploadProgress(progress);
      },
    );

    // 2. 触发简历解析
    setUploadStatus("parsing");
    const resumeData = await resumeService.uploadAndParseResume(
      Number(fileResult.file_id),
      {
        maxAttempts: 30,
        interval: 2000,
        onProgress: (attempt, status) => {
          console.log(`Parsing attempt ${attempt}, status: ${status}`);

          if (status === ResumeStatus.PARSING) {
            setParseStatus("parsing");
          } else if (status === ResumeStatus.SUCCESS) {
            setParseStatus("success");
          } else if (status === ResumeStatus.FAILED) {
            setParseStatus("failed");
          }
        },
      },
    );

    // 3. 解析成功，提取结构化数据
    const parsedContent = resumeService.parseResumeJson(resumeData.resume_json);

    // 4. 更新 UI 显示
    setResumeData({
      fileId: resumeData.resume_file_id,
      targetJob: resumeData.target_job,
      skills: parsedContent.skills || [],
      projects: parsedContent.projects || [],
      educations: parsedContent.educations || [],
      workExperience: parsedContent.work_experience || [],
    });

    setUploadStatus("complete");
  } catch (error) {
    console.error("Resume upload/parse failed:", error);
    setUploadStatus("error");
    setErrorMessage(error.message);
  }
}
```

### 仅查询现有简历

```typescript
async function loadExistingResume() {
  try {
    const resumeData = await resumeService.getResume();

    if (resumeData.status === ResumeStatus.SUCCESS) {
      const parsedContent = resumeService.parseResumeJson(
        resumeData.resume_json,
      );
      displayResumeContent(parsedContent);
    } else if (resumeData.status === ResumeStatus.PARSING) {
      // 继续轮询
      const finalData = await resumeService.pollResumeStatus({
        onProgress: (attempt, status) => {
          updateParsingStatus(status);
        },
      });
      const parsedContent = resumeService.parseResumeJson(
        finalData.resume_json,
      );
      displayResumeContent(parsedContent);
    } else {
      showError("Resume parsing failed");
    }
  } catch (error) {
    console.error("Failed to load resume:", error);
  }
}
```

## 错误处理

服务会抛出以下错误：

- `Resume parsing failed` - 简历解析失败（status = 3）
- `Resume parsing timeout: max polling attempts exceeded` - 轮询超时
- `Failed to poll resume status: max attempts exceeded` - 网络错误导致的轮询失败

建议在调用时使用 try-catch 捕获错误并提供用户友好的提示。

## 注意事项

1. **异步解析**：简历解析是异步操作，需要轮询状态直到完成
2. **轮询配置**：根据实际情况调整 `maxAttempts` 和 `interval`
3. **进度反馈**：使用 `onProgress` 回调向用户展示解析进度
4. **错误处理**：妥善处理解析失败的情况，提供重试选项
5. **JSON 解析**：`resume_json` 字段是 JSON 字符串，需要解析后使用

## 相关服务

- `FileService` - 文件上传和下载服务
- `APIClient` - HTTP 请求客户端
- `AuthService` - 用户认证服务
