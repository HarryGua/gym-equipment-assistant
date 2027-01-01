# 本地图片测试说明

## 两类文件

- `image-sources.json`：每张图片的原始页面、直链、作者、许可、下载日期、SHA-256 和是否允许再分发。
- `image-cases.json`：人工或视觉模型对图片的实际观察，以及仅用于评分的预期器械标签。

不要把 `expected_equipment_ids`、文件名中的类别或答案写进 `observation`。匹配器只接收观察字段；`image-smoke.ts` 会在调用前丢弃预期标签。

找不到来源记录或 SHA-256 不匹配时，`source_found` / `source_hash_verified` 会如实为 false，并且该用例不能判为通过。许可可再分发不等于可以省略署名；请按各图片许可保留作者、来源、许可及 SA 条款。

## 运行 3 张图片

```powershell
node --import tsx tests/image-smoke.ts --cases tests/image-cases.json --limit 3
```

如果 `image-cases.json` 不存在，脚本会使用 `image-cases.example.json`，其中占位图片不存在时会如实失败，不会伪造通过。

默认按 Top-3 判定候选是否包含可接受标签；设置 `"accept_top3": false` 可改为严格 Top-1。`match_score` 不是概率，报告也不计算置信度或准确率置信区间。

## 可选：本地 CLIP 视觉候选

当前开发模型没有图片输入。为提供可复跑的本地视觉观察，可使用可选的 Transformers.js + 量化 CLIP，对全部 43 个英文器械类别做零样本分类：

```powershell
$env:HF_ENDPOINT="https://hf-mirror.com"  # 仅在 huggingface.co 不可达时使用
npm install --no-save --no-package-lock "@huggingface/transformers@^4.4.0"
node --import tsx scripts/vision-classify.ts --images "tests/images/leg-press-001.jpg,tests/images/lat-pulldown-001.jpg,tests/images/chest-press-001.jpg" --limit 3
node --import tsx tests/image-smoke.ts --cases tests/image-cases.actual.json --limit 3
```

该依赖不包含在默认 `npm ci` 中；上述命令只安装到本机 `node_modules`，不修改 `package.json` 或锁文件。

首次运行会下载模型到 `.models/`（已忽略），大小以模型仓库为准。CLIP 的 softmax 分数不是知识库的 `match_score`，也不是经过校准的识别置信度。该实验没有训练或验证专用分类器，结果不能外推到真实场馆。

`vision-classify.ts` 只把 CLIP top-1 的英文类别写入 `observation.name`，并把 top-5 单独保存到 `vision-results.json`；来源标签不会进入观察。也可以完全不用 CLIP，改由支持视觉的宿主模型填写观察。

## 图片审核清单

每张图应检查：

- 文件可解码、内容与来源描述一致，不是重复图、截图或无关图。
- 是整机、局部、铭牌、商品图还是合成图；记录真实场馆/商品图等场景。
- 是否能看见品牌、型号、OCR、座椅、压垫、钢线、安全锁和易混结构。
- 是否含人脸、屏幕、其他隐私信息；公开使用前需另行处理授权。
- 来源与许可是否允许当前用途。`redistribution=false` 的文件只保留在本机，不提交到公开仓库。

## 推荐后续评测

按场馆、品牌、拍摄批次隔离训练/参考和测试图片；分别统计 Top-1、Top-3、未知器械拒识、需确认率和补拍后改善。不要把同一台器械的近似照片同时放入训练与测试集。
