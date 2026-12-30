# Local AI · Career Ops 求职工作台 · 开发指南

[使用说明](README.md) · [English](README.en.md)

## 运行路径

```mermaid
flowchart TD
    A["求职工作台"] --> B["本地接口"]
    B --> C["简历解析与预览"]
    B --> D["岗位与生成记录"]
    B --> E["模型健康检查与生成"]
    E --> F["本机 Ollama"]
```

`web/src/app/local-ai/page.tsx` 组织页面交互，`web/src/app/api/local-ai/` 按功能划分路由。`web/src/lib/local-ai/core.ts` 定义任务、岗位阶段、运行记录和模型调用。使用单独的上游副本，保留本仓库作为补丁来源。

## 怎样验证改动

1. 按英文 README 创建一个名称不同于本仓库的上游目录。核对提交后先执行 `git apply --check`，再按步骤应用补丁与复制文件。
2. 在上游根目录安装两套依赖后执行 `npm --prefix web run typecheck`。上游版本不符时不要强制套用补丁。
3. 在回环地址启动服务，打开 `/local-ai`。提交虚构样例，分别检查简历预览、保存后的岗位状态和模型不可用时的提示。不要公开测试目录。

## 后续计划

- 在写入已有简历前显示文本差异。
- 增加一组模型离线时仍可浏览和更新岗位的浏览器测试。
