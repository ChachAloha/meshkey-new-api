---
name: meshkey-project-records
description: 查阅或更新 MeshKey 项目记录。处理本项目的本地测试、页面预览、演示账号、浏览器回归、构建验收或测试入口变更时使用。
---

# MeshKey 项目记录

## 2026-12-24 统一测试环境

用户指定 **4175 为唯一日常测试入口**。登录用 [http://localhost:4175/sign-in](http://localhost:4175/sign-in)，模型广场、画布、Spicy、套餐和管理后台共用这个站点。远程开发时私有转发 4175 到本机同端口，浏览器统一使用 localhost。

- 从同时包含 `new-api/` 和 `offline-tests/` 的工作区根目录（当前为 `/root/newapi`）运行 `bash offline-tests/full-site/preview status`。服务已启动就直接复用。停止时运行 `bash offline-tests/full-site/preview start`，之后用 `bash offline-tests/full-site/preview probe` 验证。
- 前端改动需要在测试站验收时运行 `bash offline-tests/full-site/preview build`，复用现有测试账号和数据库。更换入口进程会清空临时模拟任务和报价。
- 4173 的模型广场预览、4174 的旧全站预览已停用。保留旧数据，勿因旧文档或端口故障重启旧站、另开常驻端口或创建另一套测试账号。排查 4175 本身，遇到登录限流时停止反复登录。
- 4175 使用隔离后端和模拟生成。历史估价回放不能证明上游当前可用或实际扣费。需要真实调用、付费测试或生产变更时，按用户另行授权的范围处理。
- 测试账号信息由本地环境保管。项目记录里不保存密码、会话、密钥或用户数据。

维护说明见 [测试环境说明](../../../../offline-tests/full-site/README.md)。用户调整项目约定时同步更新本记录及对应入口。

## Spicy 入口

管理员、超级管理员和已手动开通权限的账号可从桌面及手机菜单进入 `/spicy`。未手动开通的管理员可只读查看模型、价格和详情，预览不改变账号分组、画布或 API 调用权限。用户管理中的授权开关保持独立。访客、未授权普通账号和权限未确认的账号均隐藏菜单入口。无权访问时直达 `/spicy` 返回首页，避免显示介绍、未开通提示或 FAQ。通过 4175 上的 `CHECK_CASES=spicy-access` 验证。
