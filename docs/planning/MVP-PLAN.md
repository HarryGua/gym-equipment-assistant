# 健身器械 AI 助手：MVP 执行方案

## 1. 目标

用户在 Codex、Claude Code 或豆包中上传器械照片，AI 调用知识库后返回：

**器械名称与候选 → 调机方法 → 使用步骤 → 常见错误 → 安全结束方式 → 视频/手册链接。**

## 2. 首期内容

建立 **30–50 个常见器械档案**，包含中文名、英文名、别名、铭牌关键词、外观特征和易混器械。

先为以下 **8–12 类高频器械**完成详细新手指南：

- 腿举机
- 高位下拉机
- 坐姿推胸机
- 坐姿划船机
- 肩推机
- 腿屈伸机
- 腿弯举机
- 史密斯架
- 龙门架
- 其他实际测试中高频出现的器械

每份指南统一包含：

1. 器械用途和主要训练部位；
2. 座椅、靠背、压垫、把手和附件的调节；
3. 起始姿势与动作步骤；
4. 常见错误及纠正；
5. 结束动作、安全锁和离开器械的方法；
6. 5 步速查版；
7. 通用安全提示；
8. B 站、YouTube 或厂商手册参考链接；
9. 来源、内容状态、版本和更新日期。

其他档案先提供名称、通用使用流程、安全检查和搜索链接。

## 3. 数据结构

使用 TypeScript、JSON Schema 和版本化 JSON 文件。

```text
data/
  equipment.json    # 器械身份、别名、外观、易混关系
  guides.json       # 新手使用步骤、速查、安全提示
  references.json   # 视频、手册、搜索入口及来源
```

### equipment

```json
{
  "id": "leg_press",
  "names": {
    "zh-CN": ["腿举机", "蹬腿机", "倒蹬机"],
    "en": ["leg press", "leg press machine"]
  },
  "ocr_keywords": ["LEG PRESS"],
  "visual_features": ["斜置座椅", "大面积踏板"],
  "confusable_with": ["hack_squat"],
  "guide_id": "leg_press_beginner"
}
```

### guide

```json
{
  "id": "leg_press_beginner",
  "equipment_id": "leg_press",
  "level": "beginner",
  "setup": [],
  "start_position": [],
  "movement": [],
  "common_mistakes": [],
  "finish_and_exit": [],
  "quick_steps": [],
  "safety_notes": [],
  "reference_ids": [],
  "status": "draft",
  "version": "0.1.0",
  "updated_at": "2026-12-30"
}
```

### reference

```json
{
  "id": "leg_press_video_01",
  "equipment_id": "leg_press",
  "type": "video",
  "platform": "bilibili",
  "title": "",
  "creator": "",
  "url": "",
  "language": "zh-CN",
  "covers": ["setup", "movement"],
  "verified": false
}
```

未核实的具体视频不填写虚构标题或 URL；可以保存明确标注为“搜索入口”的链接。

## 4. 只开发三个工具

### `resolve_equipment`

接收 AI 从图片中得到的名称、品牌、OCR 文字和外观特征，返回：

- 1–3 个候选器械 ID；
- 匹配依据；
- 是否需要用户确认；
- 建议补拍的部位，如铭牌或调节区域。

匹配顺序：别名/型号精确匹配 → OCR 关键词 → 外观特征与易混关系 → 模糊搜索。

### `get_equipment_guide`

接收：

```json
{
  "equipment_id": "leg_press",
  "mode": "full",
  "locale": "zh-CN"
}
```

`mode` 支持：

- `full`：完整教程；
- `quick`：站在器械前的短步骤；
- `setup`：只看调节；
- `safety`：只看安全与常见错误。

返回指南、来源、内容状态、版本和相关参考资料。

### `find_references`

按器械、语言和资料类型返回：

- 已核实的视频或手册；
- 对应时间戳或内容范围；
- B 站、YouTube、网页搜索入口；
- 链接是否经过人工核实。

## 5. AI 行为规则

在 `SKILL.md` 中固定：

- 不确定时给候选并请求确认，不硬报型号；
- 先讲调机和安全，再讲动作；
- 用户要求简短时直接输出速查步骤；
- 机械结构和安全锁无法确认时，明确提示按现场型号核对或请工作人员确认；
- 只使用数据库内容和真实来源，不编造视频、型号、重量或次数；
- 用户出现疼痛、麻木、眩晕或无法控制重量时，提示立即停止并寻求现场或专业帮助。

## 6. 工程结构

```text
core/         # 数据校验、别名匹配、搜索、指南查询
mcp-server/   # 本地 stdio 与远程 HTTP 入口
skill/        # SKILL.md 和各平台安装说明
data/         # 三类 JSON 数据
```

MCP 与其他函数调用方式共用 `core`，不重复实现业务逻辑。

## 7. 开发顺序

1. 完成 Schema、30–50 个器械词条和第一批 8–12 份指南；
2. 实现 `resolve_equipment`、`get_equipment_guide`、`find_references`；
3. 启动本地 MCP，在 MCP Inspector 中检查正常、空结果、错误 ID 和未知器械；
4. 接入 Codex、Claude Code，分别用图片、本地图片路径和铭牌文字测试；
5. 部署公开 HTTPS MCP 服务，按豆包当前 Skills + MCP 插件文档接入并实测；
6. 用不同场馆、角度和光线的真实照片测试 Top-1、Top-3、易混器械及未知情况，优先修正别名、OCR 匹配和候选排序；
7. 根据真实对话中的高频器械和重复追问，持续补充指南与参考链接。

Kaggle 的 [gym-tools](https://www.kaggle.com/datasets/teguhbudi/gym-tools) 和 [GymEquipmentClassification](https://www.kaggle.com/datasets/osman0/gymdata) 可作为初期识别测试图；[Kinetic](https://github.com/kinetic-place/exercises-json) 和 [MoveKit](https://www.kaggle.com/datasets/movekit/exercise-database) 可辅助整理动作、肌肉和别名字段。

## 8. 验收标准

- 输入常见别名、英文名或铭牌文字，能返回正确标准器械 ID；
- 上传模糊或易混器械图片时，AI 会给候选或要求补拍，不输出确定但无依据的答案；
- 每台首批器械都能返回调机、动作、错误纠正、安全结束和速查内容；
- 每条具体视频和手册链接均真实可访问，搜索入口明确标注；
- Codex、Claude Code、豆包均完成至少一次“图片或名称 → 确认器械 → 获取指南 → 打开参考资料”的真实对话测试。
