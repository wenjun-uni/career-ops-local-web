# Local AI · Career Ops web extension

![Career Ops Local Web](showcase/cover.svg)

[简体中文](README.md) · [Architecture & roadmap · 中文](DEVELOPMENT.md) · [Checks](https://github.com/wenjun-uni/career-ops-local-web/actions/workflows/checks.yml) · [Releases](https://github.com/wenjun-uni/career-ops-local-web/releases)

Add a local résumé and job workspace to [Career Ops](https://github.com/career-ops-hq/career-ops). Preview Chinese or English résumé text, track a role and generate questions or drafts with Ollama. Review each result before using it.

## Integrate with the pinned upstream version

The extension depends on upstream web routes and data directories. Use Git, npm, Node.js 22.13 or later in the 22.x line and a local Ollama installation. Start at this extension's root. Use a fresh sibling directory and stop if the patch check fails.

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

## Start and check

Start Ollama on your computer. In the upstream checkout, run the following commands.

```sh
ollama pull qwen3:4b
export OLLAMA_MODEL=qwen3:4b
export OLLAMA_BASE_URL=http://127.0.0.1:11434
npm --prefix web run dev -- -p 3100 --hostname 127.0.0.1
```

Open the [workspace](http://127.0.0.1:3100/local-ai) and inspect model health. Paste a fictional job description, upload a sample résumé and review the parsed text. Saving can update `cv.md`. Back up existing data first.

Keep this workspace local. Store résumés, job records and generation history in a private checkout. Model addresses are restricted to the local machine. See the [upstream MIT license](LICENSE).

## Related projects

[Jobhunt CLI](https://github.com/wenjun-uni/jobhunt-local-cli) · [Zhixuan](https://github.com/wenjun-uni/zhixuan-job-fit) · [All projects](https://github.com/wenjun-uni/wenjun-uni)

## License

[MIT](LICENSE) applies to the original code contributed here. Upstream code, third-party data, assets and trademarks retain their own terms. This does not grant rights over the upstream application.
