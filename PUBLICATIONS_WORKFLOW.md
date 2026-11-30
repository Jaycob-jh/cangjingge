# 成员成果关联

- 成员简介、经历和原有成果介绍维护在 `data/people.json`；不要手改生成的 `people/*.qmd`。
- 新增成果维护在 `data/publications.json`：使用规范 DOI、`published` 或 `preprint` 状态，以及 `members` 中明确的成员 ID。共同署名可关联多人，不按同名作者自动猜配。
- 对应 DOI 必须已有 `data/catalog.json` 书目。沿用既有 ID、分类和人工字段；原文版本放在同条成果的 `versions` 中。
- 新笔记在 `notes/posts/` 的 front matter 填主 DOI。已存在笔记会按规范 DOI 自动进入对应成员成果卡；没有笔记时不生成空入口。
- 执行 `python scripts/build_site.py`。构建先维护目录、成果和阅读关联，再生成成员页，自动分别展示已发表论文、预印本和直达链接。
- `publications/manual-entries.json` 仍保留成果总页的手写正文；`people.json` 中原来的成果介绍在个人页“成果介绍”中保留，不被书目更新覆盖。
- 测试后正常提交源码与完整 `docs/` 到 main，通过 main/docs 发布，不使用 GitHub Actions。