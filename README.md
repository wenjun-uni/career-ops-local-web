# Local AI · Career Ops 求职工作台

![Career Ops Local Web](showcase/cover.svg)

[English](README.en.md) · [架构、开发与路线图](DEVELOPMENT.md) · [自动测试](https://github.com/wenjun-uni/career-ops-local-web/actions/workflows/checks.yml) · [发布版本](https://github.com/wenjun-uni/career-ops-local-web/releases)

在 [Career Ops](https://github.com/career-ops-hq/career-ops) 中加入 `/local-ai` 页面。可以预览中英文简历解析结果、录入职位信息、保存岗位状态，并使用本机模型生成匹配分析、面试问题和草稿。每次生成后仍需本人复核。

## 准备环境

需要 Git、Node.js 22.13 或更新的 22.x 版本、npm 和本机 Ollama。扩展依赖上游 Web 框架、简历接口与数据目录。以下命令从本扩展根目录运行，创建单独的上游副本。

```sh
EXT="$PWD"
git clone https://github.com/career-ops-hq/career-ops.git ../career-ops-local-web-demo
cd ../career-ops-local-web-demo
git checkout --detach 9b023db8196f95dff7efc2c33029620c701c2729
git apply --check "$EXT/integration.patch"
git apply "$EXT/integration.patch"
cp -R "$EXT/web/src/." web/src/
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci
npm --prefix web ci
npm --prefix web run typecheck
```

补丁加入导航入口和 DOCX 解析依赖，扩展目录只包含新增页面、接口与本地服务逻辑。上游版本不同可能无法套用补丁。

## 启动与核对

先启动本机 Ollama，然后使用以下命令。

```sh
ollama pull qwen3:4b
export OLLAMA_MODEL=qwen3:4b
export OLLAMA_BASE_URL=http://127.0.0.1:11434
npm --prefix web run dev -- --hostname 127.0.0.1 -p 3100
```

在本机打开 [求职工作台](http://127.0.0.1:3100/local-ai)，先看模型健康状态。粘贴一份虚构职位描述，上传测试简历预览文本，确认无误后再保存。写入会更新本机的 cv.md，先备份已有资料。岗位、简历与生成记录需要放在私有工作副本中。

公开版本的模型地址仅限本机。不要将此工作台部署到公网。没有提供个人简历、投递记录、上游仓库副本或账号设置。

已在固定版本上离线验证补丁可应用，并检查服务端 TypeScript 语法。完整安装、类型检查和模型推理需在准备好上游环境后进行。保留 [上游 MIT 许可](LICENSE)。

## 相关项目

[Jobhunt CLI](https://github.com/wenjun-uni/jobhunt-local-cli) · [Zhixuan](https://github.com/wenjun-uni/zhixuan-job-fit) · [作品目录](https://github.com/wenjun-uni/wenjun-uni)

## 许可范围

本项目的原创代码采用 [MIT 许可](LICENSE)。上游代码、第三方数据、素材和商标分别遵循原有条款。此授权不涵盖上游应用本身。
