# Ability Service

能力评估服务层，用于与 jobflux-service 的能力评估 API 进行交互。

## 功能概述

AbilityService 提供以下功能：

1. **获取维度列表** - 获取所有能力评估维度
2. **获取标签列表** - 获取所有能力评估标签
3. **获取能力评分** - 获取特定维度下的能力评分
4. **获取能力趋势** - 获取特定维度的时间序列趋势数据
5. **批量获取** - 获取所有维度的能力评分或趋势

## 使用方法

### 导入服务

```typescript
import { abilityService } from "./services/ability";
// 或者创建新实例
import { createAbilityService } from "./services/ability";
const customService = createAbilityService();
```

### 获取维度列表

```typescript
const dimensionsData = await abilityService.getDimensions();
console.log(dimensionsData.dimensions);
// [
//   { id: 1, name: 'Technical Depth', cn_name: '专业技术深度' },
//   { id: 2, name: 'Cognitive & Logical Ability', cn_name: '逻辑思维能力' },
//   ...
// ]
```

### 获取标签列表

```typescript
const tagsData = await abilityService.getTags();
console.log(tagsData.tags);
// [
//   { id: 1, dimension_id: 1, name: '', cn_name: '基础理论功底' },
//   { id: 2, dimension_id: 1, name: '', cn_name: '技术栈熟练度' },
//   ...
// ]
```

### 获取特定维度的能力评分

```typescript
// 获取维度 1（专业技术深度）的能力评分
const abilities = await abilityService.getAbilities(1);
console.log(abilities.weighted_score); // 78.1
console.log(abilities.abilities);
// [
//   { tag_id: 1, current_score: 78.1 },
//   { tag_id: 2, current_score: 75.5 },
//   ...
// ]
```

### 获取能力趋势

```typescript
// 获取最近 7 天的趋势
const trends7d = await abilityService.getAbilityTrends(1, "7d");
console.log(trends7d.labels); // ['2026-01-12', '2026-01-16', ...]
console.log(trends7d.scores); // [45, 48.5, ...]

// 获取最近 30 天的趋势
const trends30d = await abilityService.getAbilityTrends(1, "30d");
```

### 批量获取所有维度的能力评分

```typescript
const allAbilities = await abilityService.getAllAbilities();
console.log(allAbilities[1]); // 维度 1 的能力评分
console.log(allAbilities[2]); // 维度 2 的能力评分
// ...
```

### 批量获取所有维度的趋势

```typescript
const allTrends = await abilityService.getAllTrends("7d");
console.log(allTrends[1]); // 维度 1 的趋势数据
console.log(allTrends[2]); // 维度 2 的趋势数据
// ...
```

## 数据结构

### Dimension（维度）

```typescript
interface Dimension {
  id: number; // 维度 ID (1-5)
  name: string; // 英文名称
  cn_name: string; // 中文名称
}
```

### Tag（标签）

```typescript
interface Tag {
  id: number; // 标签 ID
  dimension_id: number; // 所属维度 ID
  name: string; // 英文名称
  cn_name: string; // 中文名称
}
```

### AbilityScore（能力评分）

```typescript
interface AbilityScore {
  tag_id: number; // 标签 ID
  current_score: number; // 当前评分
}
```

### AbilitiesResponse（能力评分响应）

```typescript
interface AbilitiesResponse {
  weighted_score: number; // 加权总分
  abilities: AbilityScore[]; // 各标签评分
}
```

### TrendsResponse（趋势响应）

```typescript
interface TrendsResponse {
  labels: string[]; // 时间标签数组
  scores: number[]; // 对应的评分数组
}
```

## 维度说明

系统支持 5 个能力评估维度：

1. **Technical Depth（专业技术深度）**
2. **Cognitive & Logical Ability（逻辑思维能力）**
3. **Communication & Interpersonal（沟通表达能力）**
4. **Practical Experience（工程实战经验）**
5. **Behavioral & Professionalism（职业行为素质）**

## 错误处理

服务会对输入参数进行验证：

```typescript
// 维度类型必须在 1-5 之间
try {
  await abilityService.getAbilities(0); // 抛出错误
} catch (error) {
  console.error(error.message); // "Invalid dimension type. Must be between 1 and 5."
}

// 时间范围必须是 '7d' 或 '30d'
try {
  await abilityService.getAbilityTrends(1, "90d"); // 抛出错误
} catch (error) {
  console.error(error.message); // "Invalid range. Must be "7d" or "30d"."
}
```

## 容错机制

批量获取方法（`getAllAbilities` 和 `getAllTrends`）具有容错机制：

- 如果某个维度的请求失败，不会影响其他维度的数据获取
- 失败的维度会在控制台输出错误日志
- 返回的结果中不包含失败维度的数据

```typescript
const allAbilities = await abilityService.getAllAbilities();
// 即使维度 2 请求失败，仍然可以获取其他维度的数据
console.log(allAbilities[1]); // 成功获取
console.log(allAbilities[2]); // undefined（请求失败）
console.log(allAbilities[3]); // 成功获取
```

## API 端点

服务使用以下 API 端点：

- `GET /abilities/dimensions` - 获取维度列表
- `GET /abilities/tags` - 获取标签列表
- `GET /abilities?dimension_type={type}` - 获取能力评分
- `GET /abilities/trends?dimension_type={type}&range={range}` - 获取能力趋势

## 依赖

- `basicServiceAPIClient` - 基础服务 API 客户端
- 需要用户已登录并具有有效的认证令牌

## 测试

运行测试：

```bash
npm test -- services/ability.test.ts --run
```

测试覆盖：

- ✅ 获取维度列表
- ✅ 获取标签列表
- ✅ 获取特定维度的能力评分
- ✅ 获取能力趋势（7天/30天）
- ✅ 参数验证（维度类型、时间范围）
- ✅ 批量获取所有维度数据
- ✅ 容错机制测试
