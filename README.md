# 文炼 WenLian

文炼是一个面向公众号创作者的 AI 内容工作台，核心流程为：

`创意 → 大纲 → 写作 → 优化`

当前版本已包含文章持久化、自动保存、版本快照、AI 对话修改、结构化 Diff 和网页端 AI 服务商配置。

## 本地开发

需要 Node.js `>=22.13.0`。

```bash
npm install
npm run dev
```

默认访问 `http://localhost:3000`。

## AI 服务商配置

打开工作台右上角的「AI 设置」，可选择：

- OpenAI
- DeepSeek
- Moonshot
- 自定义 OpenAI 兼容服务

填写 API 地址、模型名和 API Key 后，先点击「测试连接」，成功后保存。

API Key 仅保存在用户当前浏览器的本地存储中，不会写入 D1 数据库或 Git 代码库。AI 请求由 `/api/ai` 代理转发，只允许 HTTPS 外部地址，并拒绝本地及内网地址。

未配置服务商时，AI 操作会被阻止并自动打开网页端「AI 设置」；应用不会伪造模型成功结果。

创意选题、大纲调整、初稿生成、文案改写和文章体检都在 `/api/ai` 中使用独立的任务 Prompt 与 JSON 输出约束。

## 数据层

- Cloudflare D1 保存文章、阶段、大纲、正文和版本快照。
- Drizzle 模型位于 `db/schema.ts`。
- SQL 迁移位于 `drizzle/`。
- 运行时文章仓库位于 `db/articles.ts`。

## 验证

```bash
npm run build
npm test
```
