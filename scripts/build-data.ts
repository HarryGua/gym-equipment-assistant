import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Guide, Reference } from "../core/types.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const today = "2026-12-30";
const equipment = JSON.parse(readFileSync(`${root}data/equipment.json`, "utf8")) as {
  equipment: Array<{ id: string; names: { "zh-CN": string[]; en: string[] }; category: string; guide_id: string }>;
};

function readOptional<T>(path: string): T[] {
  if (!existsSync(path)) return [];
  return (JSON.parse(readFileSync(path, "utf8")) as { references?: T[]; guides?: T[] }).references
    ?? (JSON.parse(readFileSync(path, "utf8")) as { guides?: T[] }).guides
    ?? [];
}

const fullGuides = readOptional<Guide>(`${root}data/guides.full.json`);
const specificReferences = readOptional<Reference>(`${root}data/references.specific.json`);
const fullByEquipment = new Map(fullGuides.map((guide) => [guide.equipment_id, guide]));

const basicGuides: Guide[] = equipment.equipment.map((item) => {
  const existing = fullByEquipment.get(item.id);
  if (existing) return existing;
  const name = item.names["zh-CN"][0] ?? item.id;
  const template = basicTemplate(item.id, item.category, name);
  return {
    id: `${item.id}_beginner`,
    equipment_id: item.id,
    level: "beginner",
    detail_level: "basic",
    summary: `${name}的通用基础流程；这不是针对某一品牌型号的完整操作手册。`,
    target_areas: [],
    ...template,
    reference_ids: [`${item.id}_bilibili_search`, `${item.id}_youtube_search`, `${item.id}_web_search`],
    source_ids: [],
    content_origin: "基于通用器械安全原则生成的基础初稿，未核对具体品牌型号，未经教练审核；不替代现场说明和工作人员指导。",
    reviewer: null,
    reviewed_at: null,
    status: "draft",
    version: "0.1.0",
    updated_at: today,
  };
});

const searchReferences: Reference[] = equipment.equipment.flatMap((item) => {
  const name = item.names["zh-CN"][0] ?? item.id;
  const english = item.names.en[0] ?? item.id;
  const query = encodeURIComponent(`${name} 器械 使用 教程`);
  const englishQuery = encodeURIComponent(`${english} machine setup how to use`);
  const base = {
    equipment_id: item.id,
    language: "zh-CN",
    covers: ["overview", "setup", "movement"] as string[],
    verified: false,
    verified_at: null,
    http_status: null,
    is_search_entry: true,
    notes: "动态搜索入口；不是已核实的具体视频。搜索结果可能包含错误或不适合新手的内容，请核对器械型号和来源。",
  } as const;
  return [
    {
      ...base,
      id: `${item.id}_bilibili_search`,
      type: "search",
      platform: "bilibili",
      title: `在 B 站搜索“${name} 使用教程”（搜索入口）`,
      url: `https://search.bilibili.com/all?keyword=${query}`,
    },
    {
      ...base,
      id: `${item.id}_youtube_search`,
      type: "search",
      platform: "youtube",
      language: "en",
      title: `在 YouTube 搜索“${english} machine setup”（搜索入口）`,
      url: `https://www.youtube.com/results?search_query=${englishQuery}`,
    },
    {
      ...base,
      id: `${item.id}_web_search`,
      type: "search",
      platform: "web",
      title: `搜索“${name} 说明书 使用方法”（网页搜索入口）`,
      url: `https://www.bing.com/search?q=${encodeURIComponent(`${name} 说明书 使用方法`)}`,
    },
  ];
});

writeJson("guides.basic.json", {
  schema_version: "1.0.0",
  updated_at: today,
  guides: basicGuides.filter((guide) => guide.detail_level === "basic"),
});
writeJson("guides.json", { schema_version: "1.0.0", updated_at: today, guides: basicGuides });
writeJson("references.search.json", { schema_version: "1.0.0", updated_at: today, references: searchReferences });
writeJson("references.json", {
  schema_version: "1.0.0",
  updated_at: today,
  references: [...specificReferences, ...searchReferences],
});
console.log(`Built ${basicGuides.length} guides (${fullGuides.length} full, ${basicGuides.length - fullGuides.length} basic), ${specificReferences.length} specific references, ${searchReferences.length} search entries.`);

function writeJson(name: string, value: unknown): void {
  writeFileSync(`${root}data/${name}`, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function basicTemplate(id: string, category: string, name: string): Pick<Guide, "setup" | "start_position" | "movement" | "common_mistakes" | "finish_and_exit" | "quick_steps" | "safety_notes" | "stop_signals"> {
  const stopSignals = ["出现锐痛、麻木、眩晕、胸痛或无法控制重量时立即停止；不要自行硬撑，寻求现场工作人员或专业医疗帮助。"];
  if (category === "cardio") {
    return {
      setup: [`确认${name}放置平稳，了解控制台、阻力/坡度调节和紧急停止方式；不会操作时先请工作人员演示。`, "从低强度开始，检查鞋带和衣物，避免毛巾或松散物品卷入活动部件。", "如有安全夹或急停装置，按现场说明正确使用。"],
      start_position: ["先站稳或坐稳，再启动设备；循序渐进地增加速度或阻力。", "保持自然姿势和可交谈的强度，不要一开始使用高速或高阻力。"],
      movement: ["目视前方，动作平滑，不抓握扶手过度借力。", "出现不适时降低强度并停止，不要突然跳下仍在运行的设备。"],
      common_mistakes: [
        { mistake: "一开始速度或阻力过高", correction: "降低强度，先熟悉启动、停止和平衡。" },
        { mistake: "长时间低头或过度倚靠扶手", correction: "保持自然头颈和躯干姿势，仅在需要轻扶时使用扶手。" },
      ],
      finish_and_exit: ["逐渐降低速度和阻力，让身体缓和。", "待跑带、踏板或其他活动部件完全停止后再下机；按说明关闭设备。"],
      quick_steps: ["检查急停与活动部件", "低强度启动", "保持自然动作", "不适立即停止", "减速停稳再下机"],
      safety_notes: ["不同设备的急停和启动方式不同，以机身说明和工作人员指导为准。", "心肺疾病、孕期或有相关症状者应先咨询专业人员并谨慎选择强度。"],
      stop_signals: stopSignals,
    };
  }
  if (category === "free_weight" || category === "rack") {
    return {
      setup: [`确认${name}及周围空间足够，检查杆件、锁扣、支脚、保护杠和杠铃片是否完好。`, "使用杠铃或哑铃时选择可控制的重量，并按需使用卡扣、保护杠或请熟悉该器械的人保护。", "把凳子、挂钩和安全保护装置调到与自己身高及动作相匹配的位置；不确定时请工作人员确认。"],
      start_position: ["先在无负重或很轻重量下确认握法、站位、平衡和活动范围。", "保持可控的躯干姿势，避免为追求重量而憋气猛发力或强行脱离挂钩。"],
      movement: ["以平稳、可控的速度完成动作，重量始终在自己的控制范围内。", "不要撞击、反弹或力竭后强行抛放器械；需要停止时按原路径安全回到支架或地面。"],
      common_mistakes: [
        { mistake: "重量过大或没有设置保护", correction: "减重，使用安全保护装置并寻求合格保护者。" },
        { mistake: "动作失控、借助反弹", correction: "放慢节奏，缩小到无痛且可控制的范围。" },
      ],
      finish_and_exit: ["完成动作后将杠铃稳妥放回挂钩或把哑铃放至安全位置。", "确认器械停稳、杠铃片和卡扣安全后再离开；不要把哑铃随意丢在通行区域。"],
      quick_steps: ["检查锁扣与保护装置", "从轻重量确认位置", "平稳控制动作", "力竭前停止", "稳妥归位再离开"],
      safety_notes: ["大重量训练不要独自尝试；深蹲、卧推等动作的保护架和挂钩位置必须按具体器械确认。", "本词条只识别器材大类，不代表已掌握适用于你的具体动作技术。"],
      stop_signals: stopSignals,
    };
  }
  if (category === "accessory") {
    return {
      setup: [`检查${name}是否破损、漏气、打滑或握把松动，并清理周围障碍物。`, "选择适合自己当前能力的版本和活动范围，先在无疲劳状态下低速尝试。"],
      start_position: ["保持稳定支撑和自然呼吸，先做小幅度动作。", "不要在松软、湿滑或狭窄地面使用滚动、挥动或抛掷类器械。"],
      movement: ["全程控制器械，不追求幅度、速度或次数而牺牲姿势。", "出现腰背、肩腕或其他部位不适时立即停止，不强行完成计划。"],
      common_mistakes: [
        { mistake: "一开始幅度或强度过大", correction: "缩小范围、降低速度，必要时改用更基础的替代动作。" },
        { mistake: "忽视周围空间和器械状态", correction: "清理空间并检查器械，破损或打滑时不要使用。" },
      ],
      finish_and_exit: ["逐渐减速并回到稳定姿势，等器械完全静止后再收起。", "将器械放回指定位置，避免留在通道造成绊倒风险。"],
      quick_steps: ["检查器械与周围空间", "小幅度低速尝试", "保持稳定和可控", "不适立即停止", "停稳后收纳归位"],
      safety_notes: ["辅助器械并不意味着低风险；健腹轮、战绳和药球等同样需要与能力匹配。", "不要向人、镜面或易碎物方向抛掷或挥动。"],
      stop_signals: stopSignals,
    };
  }

  const cable = category === "cable" || id === "cable_crossover";
  return {
    setup: [
      cable ? "确认两侧滑轮、钢线、挂钩和附件连接牢靠，选择合适的把手与滑轮高度。" : `找到${name}的座椅、靠背、压垫和限位调节，确认调节销完全入位。`,
      "先从不熟悉的轻重量开始，检查配重插销完全插入，活动路径上没有其他人员或障碍物。",
      "在无负重或轻重量下试走一遍完整轨迹，确认关节角度、压垫位置和安全限位合适；无法确认时请工作人员协助。",
    ],
    start_position: ["坐稳或站稳，背部和肢体得到必要支撑，握住把手或放置好踝垫。", "从有控制的起始位置开始，不要让配重片猛撞或钢线松弛。"],
    movement: ["沿器械既定轨迹缓慢发力并回收，保持动作可控，不借助惯性猛拉或猛推。", "保持自然呼吸，避免耸肩、躯干过度借力或强行扩大到疼痛的活动范围。"],
    common_mistakes: [
      { mistake: "座椅、压垫或滑轮未调好", correction: "停止动作并重新调节，确认锁定后再开始；不要用身体硬凑器械轨迹。" },
      { mistake: "重量过大、借力或配重撞击", correction: "降低重量并放慢速度，缩小到可控、无痛的范围。" },
      { mistake: "结束时突然松手或直接离开", correction: "先回到起始位置并控制配重，再取下附件或离开。" },
    ],
    finish_and_exit: ["完成后回到稳定的起始位置，让配重片缓慢、完全落稳。", cable ? "取下或归位附件，确认钢线和挂钩不会弹回，再调节滑轮或离开。" : "确认器械已停稳；如有安全锁或支撑，按现场型号要求复位后再起身离开。"],
    quick_steps: ["调好座椅/压垫或滑轮", "确认插销、钢线与限位", "轻重量试走轨迹", "平稳完成动作", "配重停稳后再离开"],
    safety_notes: ["不同品牌的调节杆、安全锁和起始位置可能不同；图片无法确认时必须查看机身说明或请现场人员确认。", "不要将手指、衣物或毛巾靠近滑轮、链条、配重和活动转轴。"],
    stop_signals: stopSignals,
  };
}
