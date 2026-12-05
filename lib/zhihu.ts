import type { Card } from "../types";
import { locations, type Depth, type Place } from "./locations";
import { modelJson, modelMode } from "./ai";

export interface InvestigationRequest {
  topic: string;
  argument: string;
  context: string;
  place: Place;
  depth: Depth;
  keywords: string;
}

export interface SearchProvider {
  search: (query: string, place: Place, precise: boolean) => Promise<Card[]>;
}

export class ZhihuSearchError extends Error {
  constructor(message: string, public status = 502) { super(message); }
}

const searchEndpoint = "https://developer.zhihu.com/api/v1/content/zhihu_search";

const zhihuProvider: SearchProvider = {
  async search(query) {
    const secret = process.env.ZHIHU_ACCESS_SECRET?.trim();
    if (!secret) throw new ZhihuSearchError("未配置知乎 Access Secret。", 503);
    const url = new URL(searchEndpoint);
    url.searchParams.set("Query", query.slice(0, 160));
    url.searchParams.set("Count", "10");
    let response: Response;
    try {
      response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${secret}`,
          "X-Request-Timestamp": String(Math.floor(Date.now() / 1000)),
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(15000),
        cache: "no-store",
      });
    } catch {
      throw new ZhihuSearchError("知乎搜索暂时无法连接，请稍后重试。");
    }
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) throw new ZhihuSearchError("知乎搜索鉴权失败，请检查 Access Secret。");
      if (response.status === 429) throw new ZhihuSearchError("知乎搜索请求过于频繁，请稍后重试。", 429);
      throw new ZhihuSearchError(`知乎搜索返回 HTTP ${response.status}，请稍后重试。`);
    }
    const body: unknown = await response.json().catch(() => null);
    if (!body || typeof body !== "object" || !("Code" in body)) throw new ZhihuSearchError("知乎搜索返回了无法识别的数据。");
    const envelope = body as {Code: unknown; Data?: {Items?: unknown}};
    if (envelope.Code !== 0) {
      if (envelope.Code === 20001) throw new ZhihuSearchError("知乎搜索鉴权失败，请检查 Access Secret。");
      if (envelope.Code === 30001) throw new ZhihuSearchError("知乎搜索额度或频率已达上限，请稍后重试。", 429);
      throw new ZhihuSearchError(`知乎搜索失败（错误码 ${String(envelope.Code)}）。`);
    }
    if (!Array.isArray(envelope.Data?.Items)) throw new ZhihuSearchError("知乎搜索结果缺少列表数据。");
    const cards: Card[] = [];
    const seen = new Set<string>();
    for (const raw of envelope.Data.Items) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as Record<string, unknown>;
      if (!["Title", "ContentType", "ContentID", "ContentText", "Url"].every(key => typeof item[key] === "string")) continue;
      if (!String(item.Title).trim() || !String(item.ContentID).trim() || !String(item.ContentText).trim()) continue;
      const link = String(item.Url);
      let parsed: URL;
      try { parsed = new URL(link); } catch { continue; }
      if (parsed.protocol !== "https:" || !(parsed.hostname === "zhihu.com" || parsed.hostname.endsWith(".zhihu.com"))) continue;
      const id = `zhihu-${item.ContentType}-${item.ContentID}`;
      if (seen.has(id)) continue;
      seen.add(id);
      cards.push({
        id, title: String(item.Title).trim(), summary: String(item.ContentText).replace(/\s+/g, " ").trim().slice(0, 280),
        type: ({Article:"文章", Answer:"回答", Question:"问题"} as Record<string,string>)[String(item.ContentType)] || String(item.ContentType),
        source: "zhihu", relevance: "搜索摘要只能提供线索；请阅读原文，核对事实与论证边界。",
        url: link, author: typeof item.AuthorName === "string" ? item.AuthorName : undefined,
      });
      if (cards.length === 4) break;
    }
    return cards;
  },
};

type Entry = [Place, string, string, string, string, string];
const entries: Entry[] = [
  ["archive","同一道题，两种测法","研究资料","模拟研究设计：一组完成代码生成任务，另一组还需解释并纠正错误。两种测法回答的是不同的能力问题。","区分交付结果与理解代码，尚无实测数据。","评估 基础知识 AI 生成代码 检验 局限"],
  ["archive","一份课程时间账本","事实主张","虚构课程表将固定课时分给算法、调试和专业实践。增加一个单元，意味着压缩另一项练习。","提供检视学习机会成本的具体情境。","时间成本 机会成本 系统学习 课程"],
  ["archive","迁移能力如何检验","研究资料","模拟研究方案：先练习固定模板，再用未见过的任务考察独立排错。此卡只给出方法，没有研究结果。","可用于追问长期价值需要什么证据。","教育 研究 编程基础 学习迁移 适应"],
  ["witness","实习生的报表脚本","个人经验","虚构访谈：市场实习生借助 AI 合并表格，抽查后发现空白订单被重复计入。修正需求来自对业务的理解。","展示一种非技术岗位场景，个人经历无法代表所有岗位。","非技术专业 运营 营销 AI 工具 岗位 报表 自动化"],
  ["witness","凌晨交接的服务","个人经验","虚构访谈：值班开发者接手一段生成的重试逻辑，必须画出调用关系，才能解释请求为何重复。","可讨论维护责任与系统理解的联系。","工程师 职业方向 复杂系统 开发 维护"],
  ["witness","设计生的交互样机","个人经验","虚构访谈：设计学生用 AI 制作点击样机，并只学习了事件和状态。正式上线时由另一组人负责维护。","任务交付边界可能改变所需的学习深度。","轻量应用 非技术 设计 职业目标 编程经验"],
  ["counterexample","样机通过，上线失败","反例","假想压力测试：单人操作时运行正常的预约样机，在两人预约同一时段时重复确认。","用于质疑“能运行一次就能可靠交付”的推论。","AI 生成代码 局限 复杂工程 并发 复杂系统 可靠性"],
  ["counterexample","用完即弃的脚本","反例","假想任务：学生只需一次性重命名图片，先复制样本、核对结果，就能以较低成本发现错误。","检验高风险工程的学习要求能否推广到轻量任务。","轻量应用 常规代码 脚本 复杂工程 区别"],
  ["counterexample","算法课以外的盲区","反例","假想案例：一名学完算法的学生写对了程序，却因误解订单定义而算错指标。","限定“学过编程即可保证正确”的适用范围。","系统学习 基础知识 业务需求 AI 局限"],
  ["forum","两份不同的能力清单","观点","假设两位招聘者分别看重可维护服务与快速验证创意。比较岗位任务，可能比比较课程名称更能解释分歧。","为按职业方向重新提问提供一种思路。","职业方向 岗位要求 不同职业 技术 非技术"],
  ["forum","“系统”究竟指什么","观点","一位虚构教师把系统学习定义为掌握测试与调试，另一位则指完整的计算机课程。两人可能在回答不同问题。","帮助明确学习深度与术语边界。","概念 定义 系统学习 学习深度 编程能力"],
  ["forum","有限学期里的选择","观点","假想课程讨论：学生在加强编程基础和补修专业统计之间权衡，选择取决于未来任务和替代路径。","提示同时考虑学习收益和放弃的选项。","时间 机会成本 就业 专业 目标"],
];

const cards = entries.map(([place,title,type,summary,relevance,tags], index) => ({
  place, tags, card: {id: "demo-" + (index + 1), title, type, summary, relevance, source:"demo"} as Card,
}));

function pairs(input: string) {
  const parts = input.toLowerCase().match(/[\p{Script=Han}]+|[a-z0-9]+/gu) || [];
  return [...new Set(parts.flatMap(part => /^[a-z0-9]+$/.test(part) || part.length === 1 ? [part] : Array.from({length:part.length - 1}, (_,i) => part.slice(i,i+2))))];
}

const demoProvider: SearchProvider = {
  async search(query, place, precise) {
    const tokens = pairs(query);
    const ranked = cards.map(entry => {
      const text = [entry.tags, entry.card.title, entry.card.summary, entry.card.relevance].join(" ").toLowerCase();
      const score = tokens.filter(token => text.includes(token)).length;
      return {card: entry.card, score, weight: score + (place === entry.place ? precise ? 1 : 100 : 0)};
    });
    return ranked.filter(item => precise ? item.score > 0 : item.weight >= 100)
      .sort((a,b) => b.weight - a.weight).slice(0,4).map(item => item.card);
  },
};

export async function investigate(input: InvestigationRequest, provider = demoProvider) {
  const text = input.argument + " " + input.context;
  const matches = (words: RegExp) => words.test(text);
  const chosen: Place = input.depth !== "quick" ? input.place
    : matches(/失效|反例|错误|复杂|局限/) ? "counterexample"
    : matches(/岗位|实习|经历|报表/) ? "witness"
    : matches(/定义|深度|机会成本|目标/) ? "forum" : "archive";
  const location = locations.find(item => item.id === chosen)!;
  let query = input.depth === "deep" ? input.keywords.trim() : [input.topic, location.strategy].filter(Boolean).join(" ");
  if (modelMode() === "真实模型" && input.depth !== "deep") {
    const proposed = await modelJson(
      "你是调查助手，根据当前争议、实际发言和地点策略，提出一组简明中文资料检索关键词。考虑对立解释与适用边界。只输出 JSON：{\"query\":\"检索词\"}。",
      { topic:input.topic, argument:input.argument, recent:input.context, strategy:location.strategy }
    );
    if (!proposed || typeof proposed !== "object" || !("query" in proposed) || typeof proposed.query !== "string" || !proposed.query.trim()) {
      throw new Error("模型未返回可用检索词，请重试或使用深度调查。");
    }
    query = proposed.query.trim().slice(0,160);
  }
  const activeProvider = provider === demoProvider && process.env.ZHIHU_ACCESS_SECRET?.trim() ? zhihuProvider : provider;
  const mode = activeProvider === demoProvider ? "demo" : "zhihu";
  return {mode, place:chosen, query, cards:await activeProvider.search(query, chosen, input.depth === "deep")};
}
