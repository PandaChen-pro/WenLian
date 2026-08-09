"use client";

import { useEffect, useRef, useState } from "react";

type Suggestion = {
  action: string;
  before: string;
  after: string;
  reason: string;
};

type PersistedArticle = {
  id: string;
  title: string;
  idea?: string;
  audience?: string;
  goal?: string;
  tone?: string;
  length_target?: string;
  status: string;
  outline_json?: string;
  content?: string;
  revision: number;
  updated_at: string;
};

type IdeaCandidate = { score: number; tag: string; title: string; angle: string; type: string; hook: string };

type AiResult = {
  summary: string;
  changes: Array<{ type: "add" | "remove"; value: string }>;
  ideas?: IdeaCandidate[];
  draft?: GeneratedDraft;
  issues?: Array<{ severity: string; title: string; evidence: string; suggestion: string }>;
  outline?: Array<{ heading: string; summary: string }>;
};

type GeneratedDraft = {
  title: string;
  deck: string;
  sections: Array<{ heading: string; body: string }>;
};

type ProviderConfig = {
  id: "openai" | "deepseek" | "moonshot" | "custom";
  name: string;
  baseUrl: string;
  model: string;
  apiKey: string;
};

const providerPresets: Record<ProviderConfig["id"], Omit<ProviderConfig, "apiKey">> = {
  openai: { id: "openai", name: "OpenAI", baseUrl: "https://api.openai.com/v1", model: "gpt-5-mini" },
  deepseek: { id: "deepseek", name: "DeepSeek", baseUrl: "https://api.deepseek.com", model: "deepseek-chat" },
  moonshot: { id: "moonshot", name: "Moonshot", baseUrl: "https://api.moonshot.cn/v1", model: "moonshot-v1-8k" },
  custom: { id: "custom", name: "OpenAI 兼容服务", baseUrl: "", model: "" },
};

const defaultProvider: ProviderConfig = { ...providerPresets.openai, apiKey: "" };

const suggestions: Record<string, Suggestion> = {
  natural: {
    action: "自然化表达",
    before: "最近 AI Agent 很火，很多公司都开始做 Agent。",
    after:
      "如果说过去两年，所有软件都在忙着接入 ChatGPT，那么现在，几乎每家公司都开始谈论 Agent。",
    reason: "减少口号式表达，用具体时间对比增强开场节奏。",
  },
  concise: {
    action: "更简洁",
    before: "当入口发生变化时，SaaS 的产品形态、分发方式和商业模式，都可能随之发生变化。",
    after: "入口一变，SaaS 的形态、分发与商业模式都会被重写。",
    reason: "删去重复修饰，让判断更直接。",
  },
  impact: {
    action: "更有冲击力",
    before: "Agent 不一定会消灭 SaaS，但它可能改变用户进入软件的方式。",
    after: "Agent 未必会杀死 SaaS，却可能先夺走它最重要的东西：用户入口。",
    reason: "把核心判断前置，并建立更清晰的冲突。",
  },
};

const outline = [
  ["01", "Agent 正在成为新入口"],
  ["02", "SaaS 的旧交互方式"],
  ["03", "软件从产品变成能力"],
  ["04", "哪些 SaaS 最先受影响"],
  ["05", "SaaS 不会消失"],
];

const stageOrder = ["创意", "大纲", "写作", "优化"];

const ideaCards: IdeaCandidate[] = [
  {
    score: 92,
    tag: "核心推荐",
    title: "AI Agent 不会杀死 SaaS，但会先夺走它的入口",
    angle: "从用户与软件交互方式的变化，分析 Agent 如何重写 SaaS 的产品价值。",
    type: "行业观察",
    hook: "入口争夺",
  },
  {
    score: 87,
    tag: "反常识",
    title: "SaaS 的下一个对手，可能不是另一家 SaaS",
    angle: "讨论竞争从功能之争，转向“谁更接近用户意图”的入口之争。",
    type: "观点文章",
    hook: "竞争格局",
  },
  {
    score: 84,
    tag: "深度拆解",
    title: "当 Agent 开始替你操作软件，我们还需要 SaaS 吗？",
    angle: "从 CRM、报销和数据分析三个场景，具体观察 Agent 之后的使用体验。",
    type: "场景分析",
    hook: "具体案例",
  },
];

function IdeaWorkspace({ onNext, setToast, provider, onNeedProvider, initialIdea, audience, goal }: { onNext: (idea: string, title: string) => void; setToast: (message: string) => void; provider: ProviderConfig; onNeedProvider: () => void; initialIdea: string; audience: string; goal: string }) {
  const [selected, setSelected] = useState(0);
  const [prompt, setPrompt] = useState(initialIdea);
  const [cards, setCards] = useState([...ideaCards]);
  const [generating, setGenerating] = useState(false);

  const regenerate = async () => {
    if (!provider.apiKey) return onNeedProvider();
    if (!prompt.trim()) return setToast("请先输入你想写的内容");
    setGenerating(true);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          operation: "ideate",
          scope: "选题方向",
          instruction: "生成 3 个差异明显、适合公众号的选题方向",
          context: { idea: prompt, audience, goal },
          provider,
        }),
      });
      const payload = await response.json() as AiResult & { error?: string };
      if (!response.ok) throw new Error(payload.error || "选题生成失败");
      if (!payload.ideas || payload.ideas.length < 3) throw new Error("模型返回的选题不完整");
      setCards(payload.ideas.slice(0, 3));
      setSelected(0);
      setToast("已使用真实模型生成 3 个选题方向");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "选题生成失败");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="stage-canvas idea-canvas">
      <div className="stage-heading">
        <div><span className="stage-number">01 / 创意</span><h1>从一个模糊的想法开始</h1><p>告诉文炼你最近在关注什么，我们一起把它变成值得展开的文章角度。</p></div>
        <span className="stage-note">{provider.apiKey ? `${provider.name} 已就绪` : "配置 AI 后可生成新方向"}</span>
      </div>

      <div className="idea-prompt-card">
        <div className="prompt-label"><span>你的想法</span><em>支持一句话、笔记或片段</em></div>
        <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} aria-label="输入创作想法" />
        <div className="prompt-footer">
          <div><button>科技 / AI</button><button>产品经理</button><button>建立认知</button></div>
          <button className="regenerate-button" disabled={generating} onClick={() => void regenerate()}>✦ {generating ? "正在生成…" : "重新生成"}</button>
        </div>
      </div>

      <div className="ideas-header"><div><strong>{provider.apiKey ? "当前选题方向" : "示例选题方向"}</strong><span>点击卡片查看它为什么值得写</span></div><button disabled={generating} onClick={() => void regenerate()}> ↻ 换一组</button></div>
      <div className="idea-grid">
        {cards.map((idea, index) => (
          <button key={idea.title} className={`idea-card ${selected === index ? "selected" : ""}`} onClick={() => setSelected(index)}>
            <div className="idea-card-top"><span>{idea.tag}</span><strong>{idea.score}<small>/100</small></strong></div>
            <h2>{idea.title}</h2>
            <p>{idea.angle}</p>
            <div className="idea-card-tags"><span>{idea.type}</span><span>{idea.hook}</span></div>
            <div className="idea-card-action">{selected === index ? "已选中这个方向" : "查看这个方向"}<b>→</b></div>
          </button>
        ))}
      </div>
      <div className="stage-footer"><span>你可以继续调整选中的标题</span><button onClick={() => onNext(prompt, cards[selected].title)}>用这个方向生成大纲 <b>→</b></button></div>
    </div>
  );
}

function OutlineWorkspace({ onNext, setToast, provider, onNeedProvider, idea, title, sections, onSectionsChange, audience, goal, tone, lengthTarget }: { onNext: (sections: string[][]) => void; setToast: (message: string) => void; provider: ProviderConfig; onNeedProvider: () => void; idea: string; title: string; sections: string[][]; onSectionsChange: (sections: string[][]) => void; audience: string; goal: string; tone: string; lengthTarget: string }) {
  const [selected, setSelected] = useState(2);
  const [generating, setGenerating] = useState(false);

  const move = (index: number, direction: number) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    [next[index], next[target]] = [next[target], next[index]];
    onSectionsChange(next.map((section, order) => [`${order + 1}`.padStart(2, "0"), section[1], section[2]]));
    setSelected(target);
  };

  const askOutlineAi = async (instruction: string, replaceOutline = false) => {
    if (!provider.apiKey) return onNeedProvider();
    setGenerating(true);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ operation: "outline", scope: "整个大纲", instruction, context: { idea, title, sections, audience, goal, tone, lengthTarget }, provider }),
      });
      const payload = await response.json() as AiResult & { error?: string };
      if (!response.ok) throw new Error(payload.error || "大纲分析失败");
      if (replaceOutline) {
        if (!payload.outline || payload.outline.length < 3) throw new Error("模型返回的大纲不完整");
        onSectionsChange(payload.outline.map((section, index) => [`${index + 1}`.padStart(2, "0"), section.heading, section.summary]));
        setSelected(0);
      }
      setToast(payload.summary || "大纲分析完成");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "大纲分析失败");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="stage-canvas outline-canvas-main">
      <div className="stage-heading compact">
        <div><span className="stage-number">02 / 大纲</span><h1>先把逻辑想清楚，再开始写</h1><p>{generating ? "AI 正在基于选题生成大纲…" : "你可以调整顺序、编辑说明，或让 AI 帮你补足逻辑。"}</p></div>
        <button className="diagnose-button" disabled={generating} onClick={() => void askOutlineAi("重新生成完整大纲，修复重复、缺口和篇幅问题", true)}> ✦ {generating ? "生成中…" : "重新生成"}</button>
      </div>

      <div className="brief-strip">
        <div><span>核心观点</span><strong>Agent 不会消灭 SaaS，但会改变它与用户之间的入口关系。</strong></div>
        <button onClick={() => setToast("已打开创作 Brief")}>Brief · 查看任务书 →</button>
      </div>

      <div className="outline-editor-list">
        {sections.map((section, index) => (
          <div key={`${section[0]}-${section[1]}`} className={`outline-editor-card ${selected === index ? "selected" : ""}`} onClick={() => setSelected(index)}>
            <button className="drag-handle" aria-label="拖动章节">⠇</button>
            <span className="outline-index">{section[0]}</span>
            <div className="outline-copy"><h2 contentEditable suppressContentEditableWarning>{section[1]}</h2><p contentEditable suppressContentEditableWarning>{section[2]}</p></div>
            <div className="outline-card-tools"><button onClick={(event) => { event.stopPropagation(); move(index, -1); }} aria-label="上移">↑</button><button onClick={(event) => { event.stopPropagation(); move(index, 1); }} aria-label="下移">↓</button><button onClick={(event) => { event.stopPropagation(); void askOutlineAi(`重写第 ${index + 1} 节标题和说明，保留其他章节`, true); }} aria-label="AI 重写">✦</button></div>
          </div>
        ))}
      </div>
      <button className="add-section" onClick={() => onSectionsChange([...sections, [`${sections.length + 1}`.padStart(2, "0"), "新章节标题", "写下这一节需要说明的内容。"]])}> ＋ 添加一个章节</button>
      <div className="stage-footer"><span>目标长度 {lengthTarget}</span><button onClick={() => onNext(sections)}>确认大纲，开始写作 <b>→</b></button></div>
    </div>
  );
}

function DraftGenerating() {
  return (
    <div className="draft-generating">
      <div className="draft-generation-card">
        <div className="generation-mark">✦</div>
        <span className="stage-number">03 / 写作</span>
        <h1>AI 正在根据大纲生成初稿</h1>
        <p>文炼正在读取 Brief、核心观点和 5 个章节，先完成一版可编辑的文稿。</p>
        <div className="generation-progress"><i><b /></i><span>正在请求已配置的 AI 模型…</span><strong>生成中</strong></div>
        <div className="generation-sections">
          <div className="working"><span>✦</span><strong>模型正在组织标题、导语与各章节</strong><em>等待真实响应</em></div>
        </div>
        <div className="generation-footnote">不会自动添加未经验证的数据与事实
        </div>
      </div>
    </div>
  );
}

function ContextChat({ mode, onApply, provider, onNeedProvider, articleContext }: { mode: "outline" | "writing"; onApply: (result: AiResult) => void; provider: ProviderConfig; onNeedProvider: () => void; articleContext: Record<string, string> }) {
  const isOutline = mode === "outline";
  const scopes = isOutline ? ["当前章节", "整个大纲"] : ["选中文字", "当前章节", "整篇文章"];
  const [scope, setScope] = useState(scopes[isOutline ? 1 : 1]);
  const [input, setInput] = useState("");
  const [request, setRequest] = useState(isOutline ? "第三节太抽象，拆成两节，先讲入口，再讲能力。" : "这一节太抽象，用报销软件举个例子，但不要虚构数据。");
  const [proposal, setProposal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiResult>({ summary: "", changes: [] });

  const send = async (override?: string) => {
    if (!provider.apiKey) return onNeedProvider();
    const value = override?.trim() || input.trim();
    if (!value) return;
    setRequest(value);
    setInput("");
    setProposal(true);
    setLoading(true);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          operation: isOutline ? "outline" : "rewrite",
          scope,
          instruction: value,
          context: articleContext,
          provider: provider.apiKey ? provider : undefined,
        }),
      });
      const payload = await response.json() as AiResult & { error?: string };
      if (!response.ok) throw new Error(payload.error || "AI 请求失败");
      setResult(payload);
    } catch (error) {
      setResult({ summary: error instanceof Error ? error.message : "AI 服务暂时不可用，请稍后重试。", changes: [] });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="context-chat">
      <div className="chat-heading"><div><span className="spark">✦</span><strong>{isOutline ? "与 AI 调整大纲" : "与 AI 一起改稿"}</strong></div><span className={`context-badge ${provider.apiKey ? "live" : ""}`}>{provider.apiKey ? provider.name : "未配置"}</span></div>
      <div className="scope-row"><span>作用范围</span><div>{scopes.map((item) => <button key={item} className={scope === item ? "active" : ""} onClick={() => setScope(item)}>{item}</button>)}</div></div>
      <div className="chat-thread">
        <div className="chat-message user"><span>{request}</span></div>
        {proposal && <div className="chat-message ai">
          <div className="ai-avatar">文</div>
          <div><p>{loading ? "正在基于当前文章思考…" : result.summary}</p>
            {!loading && result.changes.length > 0 && <div className={`chat-proposal ${isOutline ? "structure" : "copy"}`}>
              {result.changes.map((change, index) => <div key={`${change.type}-${index}`}><span>{change.type === "add" ? "＋" : "−"}</span>{change.value}</div>)}
            </div>}
            {!loading && <div className="proposal-actions"><button className="accept" disabled={result.changes.length === 0} onClick={() => { onApply(result); setProposal(false); }}>✓ 接受修改</button><button onClick={() => setProposal(false)}>拒绝</button><button onClick={() => void send(`${request} 再换一个版本。`)}>↻ 重新生成</button></div>}
          </div>
        </div>}
      </div>
      <div className="chat-composer">
        <textarea value={input} onChange={(event) => setInput(event.target.value)} placeholder={isOutline ? "例如：合并第二、三节，把结论提前…" : "例如：这一节更具体一点，但保留我的判断…"} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); } }} />
        <div><span>{scope} · Enter 发送</span><button onClick={() => void send()} aria-label="发送给 AI">↑</button></div>
      </div>
    </div>
  );
}

function ProviderSettings({ current, onSave, onClose }: { current: ProviderConfig; onSave: (config: ProviderConfig) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(current);
  const [showKey, setShowKey] = useState(false);
  const [testState, setTestState] = useState<"idle" | "testing" | "success" | "error">("idle");
  const [testMessage, setTestMessage] = useState("");

  const chooseProvider = (id: ProviderConfig["id"]) => {
    const preset = providerPresets[id];
    setDraft({ ...preset, apiKey: draft.apiKey });
    setTestState("idle");
  };

  const testConnection = async () => {
    setTestState("testing");
    setTestMessage("正在请求模型…");
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ operation: "test", provider: draft }),
      });
      const payload = await response.json() as { summary?: string; error?: string };
      if (!response.ok) throw new Error(payload.error || "连接失败");
      setTestState("success");
      setTestMessage(payload.summary || "连接成功");
    } catch (error) {
      setTestState("error");
      setTestMessage(error instanceof Error ? error.message : "连接失败");
    }
  };

  const save = () => {
    if (!draft.baseUrl.trim() || !draft.model.trim() || !draft.apiKey.trim()) {
      setTestState("error");
      setTestMessage("请完整填写 API 地址、模型和 API Key");
      return;
    }
    onSave({ ...draft, baseUrl: draft.baseUrl.trim().replace(/\/+$/, ""), model: draft.model.trim(), apiKey: draft.apiKey.trim() });
  };

  return (
    <div className="settings-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="provider-settings" role="dialog" aria-modal="true" aria-label="AI 服务商设置">
        <header><div><span className="settings-kicker">WENLIAN SETTINGS</span><h2>AI 服务商</h2><p>配置后，创意、大纲、写作与优化将直接调用你的模型。</p></div><button onClick={onClose} aria-label="关闭设置">×</button></header>

        <div className="provider-choices">
          {(Object.keys(providerPresets) as ProviderConfig["id"][]).map((id) => (
            <button key={id} className={draft.id === id ? "active" : ""} onClick={() => chooseProvider(id)}>
              <span>{id === "openai" ? "OA" : id === "deepseek" ? "DS" : id === "moonshot" ? "MK" : "⌘"}</span>
              <strong>{providerPresets[id].name}</strong>
              {draft.id === id && <em>✓</em>}
            </button>
          ))}
        </div>

        <div className="provider-form">
          <label><span>显示名称</span><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></label>
          <label><span>API 地址</span><input value={draft.baseUrl} onChange={(event) => setDraft({ ...draft, baseUrl: event.target.value })} placeholder="https://api.example.com/v1" /></label>
          <label><span>模型</span><input value={draft.model} onChange={(event) => setDraft({ ...draft, model: event.target.value })} placeholder="model-name" /></label>
          <label><span>API Key</span><div className="key-field"><input type={showKey ? "text" : "password"} value={draft.apiKey} onChange={(event) => setDraft({ ...draft, apiKey: event.target.value })} placeholder="sk-..." autoComplete="off" /><button onClick={() => setShowKey(!showKey)}>{showKey ? "隐藏" : "显示"}</button></div></label>
        </div>

        <div className="credential-note"><span>◈</span><p><strong>密钥仅保存在这台设备的浏览器中</strong><br />文炼不会将 API Key 写入文章数据库或代码库。发起 AI 请求时，密钥会通过 HTTPS 传给服务端代理。</p></div>
        {testState !== "idle" && <div className={`connection-result ${testState}`}><span>{testState === "testing" ? "…" : testState === "success" ? "✓" : "!"}</span>{testMessage}</div>}
        <footer><button className="remove-config" onClick={() => { localStorage.removeItem("wenlian.ai-provider.v1"); onSave(defaultProvider); }}>清除配置</button><div><button className="test-provider" onClick={() => void testConnection()} disabled={testState === "testing"}>测试连接</button><button className="save-provider" onClick={save}>保存并启用</button></div></footer>
      </section>
    </div>
  );
}

export default function Home() {
  const [workspaceMode, setWorkspaceMode] = useState<"editor" | "projects">("editor");
  const [articles, setArticles] = useState<PersistedArticle[]>([]);
  const [openingProjectId, setOpeningProjectId] = useState<string | null>(null);
  const [creatingProject, setCreatingProject] = useState(false);
  const [activeStep, setActiveStep] = useState("创意");
  const [activeSection, setActiveSection] = useState(0);
  const [activeTab, setActiveTab] = useState<"suggest" | "review">("suggest");
  const [diff, setDiff] = useState<Suggestion | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [aiAction, setAiAction] = useState<string | null>(null);
  const [saved, setSaved] = useState("正在连接文章数据…");
  const [draftStatus, setDraftStatus] = useState<"idle" | "generating" | "ready">("idle");
  const [articleId, setArticleId] = useState<string | null>(null);
  const [revision, setRevision] = useState(1);
  const [provider, setProvider] = useState<ProviderConfig>(defaultProvider);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [generatedDraft, setGeneratedDraft] = useState<GeneratedDraft | null>(null);
  const [briefIdea, setBriefIdea] = useState("最近 AI Agent 特别火，我想写写它对 SaaS 产品形态的影响。");
  const [briefTitle, setBriefTitle] = useState("AI Agent 不会杀死 SaaS，但会先夺走它的入口");
  const [audience, setAudience] = useState("产品经理 / 创业者");
  const [contentGoal, setContentGoal] = useState("建立认知 · 引发讨论");
  const [tone, setTone] = useState("理性 · 有观点");
  const [lengthTarget, setLengthTarget] = useState("2,000–3,000 字");
  const [currentOutline, setCurrentOutline] = useState<string[][]>(outline.map((section) => [...section]));
  const [outlineGenerated, setOutlineGenerated] = useState(false);
  const [reviewIssues, setReviewIssues] = useState<NonNullable<AiResult["issues"]>>([]);
  const [reviewSummary, setReviewSummary] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const articleRef = useRef<HTMLElement>(null);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadArticle() {
      try {
        const listResponse = await fetch("/api/articles");
        if (!listResponse.ok) throw new Error("Unable to load articles");
        const listPayload = await listResponse.json() as { articles: PersistedArticle[] };
        if (!cancelled) setArticles(listPayload.articles);
        let article = listPayload.articles[0];
        if (!article) {
          const createResponse = await fetch("/api/articles", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              title: "AI Agent 不会杀死 SaaS",
              idea: "最近 AI Agent 特别火，我想写写它对 SaaS 产品形态的影响。",
              outline_json: JSON.stringify(outline),
            }),
          });
          if (!createResponse.ok) throw new Error("Unable to create article");
          article = (await createResponse.json() as { article: PersistedArticle }).article;
          if (!cancelled) setArticles([article]);
        }
        if (!cancelled) {
          setArticleId(article.id);
          setRevision(article.revision);
          setBriefTitle(article.title);
          setBriefIdea(article.idea || "");
          setAudience(article.audience || "产品经理 / 创业者");
          setContentGoal(article.goal || "建立认知 · 引发讨论");
          setTone(article.tone || "理性 · 有观点");
          setLengthTarget(article.length_target || "2,000–3,000 字");
          setSaved("已保存到工作区");
        }
      } catch {
        if (!cancelled) setSaved("本地预览 · 数据层未连接");
      }
    }
    void loadArticle();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("wenlian.ai-provider.v1");
      if (stored) setProvider(JSON.parse(stored) as ProviderConfig);
    } catch {
      localStorage.removeItem("wenlian.ai-provider.v1");
    }
  }, []);

  const saveProvider = (config: ProviderConfig) => {
    setProvider(config);
    if (config.apiKey) localStorage.setItem("wenlian.ai-provider.v1", JSON.stringify(config));
    else localStorage.removeItem("wenlian.ai-provider.v1");
    setSettingsOpen(false);
    setToast(config.apiKey ? `${config.name} 已启用` : "AI 配置已清除");
  };

  const needProvider = () => {
    setSettingsOpen(true);
    setToast("请先配置并测试 AI 服务商");
  };

  useEffect(() => {
    if (!toast) return;
    if (toast.includes("正在") || toast.includes("处理中") || toast.includes("生成中")) return;
    const timer = window.setTimeout(() => setToast(""), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const persistArticle = async (update: Record<string, string>) => {
    if (!articleId) return;
    setSaved("正在保存…");
    try {
      const response = await fetch(`/api/articles/${articleId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(update),
      });
      if (!response.ok) throw new Error("Save failed");
      const payload = await response.json() as { article: PersistedArticle };
      setRevision(payload.article.revision);
      setArticles((items) => [payload.article, ...items.filter((item) => item.id !== payload.article.id)]);
      setSaved("刚刚已保存");
    } catch {
      setSaved("保存失败 · 点击重试");
    }
  };

  const queueContentSave = () => {
    setSaved("正在保存…");
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      void persistArticle({ content: articleRef.current?.innerText ?? "" });
    }, 700);
  };

  const saveCreativeSetting = (field: "audience" | "goal" | "tone" | "length_target", value: string) => {
    const normalized = value.trim();
    if (!normalized) return setToast("创作设定不能为空");
    void persistArticle({ [field]: normalized });
  };

  const saveVersion = async () => {
    if (!articleId) return setToast("文章还在初始化");
    await persistArticle({ content: articleRef.current?.innerText ?? "" });
    const response = await fetch(`/api/articles/${articleId}/versions`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ label: `V${revision}` }),
    });
    setToast(response.ok ? `已创建版本 V${revision}` : "版本创建失败");
  };

  const requestRewrite = async (action: string, instruction: string) => {
    if (!provider.apiKey) return needProvider();
    if (aiAction) return;
    setAiAction(action);
    setToast(`${action}：AI 正在处理…`);
    setSaved("正在生成建议…");
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          operation: "rewrite",
          scope: "当前选中内容",
          instruction,
          context: { content: articleRef.current?.innerText?.slice(0, 18_000) ?? "" },
          provider,
        }),
      });
      const payload = await response.json() as AiResult & { error?: string };
      if (!response.ok) throw new Error(payload.error || "改写失败");
      const removed = payload.changes.find((change) => change.type === "remove")?.value;
      const added = payload.changes.find((change) => change.type === "add")?.value;
      if (!removed || !added) throw new Error("模型未返回可用的 Diff");
      setDiff({ action, before: removed, after: added, reason: payload.summary });
      setSaved("刚刚已保存");
      setToast(`${action}已生成，请查看正文 Diff`);
    } catch (error) {
      setSaved("刚刚已保存");
      setToast(error instanceof Error ? error.message : "改写失败");
    } finally {
      setAiAction(null);
    }
  };

  const runAction = (key: keyof typeof suggestions) => {
    const instruction = ({ concise: "在不丢失信息的前提下更简洁", impact: "增强判断的冲击力，但不夸大", natural: "减少模板化连接词，让表达更自然" } as Record<string, string>)[key];
    return requestRewrite(suggestions[key].action, instruction);
  };

  const reviewArticle = async () => {
    if (!provider.apiKey) return needProvider();
    setReviewing(true);
    setReviewIssues([]);
    setReviewSummary("");
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          operation: "review",
          scope: "整篇文章",
          instruction: "检查结构、论据、可读性和模板化表达，只报告有原文证据的问题",
          context: { content: articleRef.current?.innerText?.slice(0, 18_000) ?? generatedDraft },
          provider,
        }),
      });
      const payload = await response.json() as AiResult & { error?: string };
      if (!response.ok) throw new Error(payload.error || "文章体检失败");
      setReviewIssues(payload.issues ?? []);
      setReviewSummary(payload.summary);
      setToast("文章体检已由真实模型完成");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "文章体检失败");
    } finally {
      setReviewing(false);
    }
  };

  const generateOutlineFor = async (idea: string, title: string) => {
    if (!provider.apiKey) return false;
    setToast("AI 正在生成大纲…");
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          operation: "outline",
          scope: "整个大纲",
          instruction: "基于选题和用户想法生成 5 节完整大纲",
          context: { idea, title, audience, goal: contentGoal, tone, lengthTarget },
          provider,
        }),
      });
      const payload = await response.json() as AiResult & { error?: string };
      if (!response.ok) throw new Error(payload.error || "大纲生成失败");
      if (!payload.outline || payload.outline.length < 3) throw new Error("模型返回的大纲不完整");
      const next = payload.outline.map((section, index) => [`${index + 1}`.padStart(2, "0"), section.heading, section.summary]);
      setCurrentOutline(next);
      setOutlineGenerated(true);
      await persistArticle({ idea, title, outline_json: JSON.stringify(next) });
      setToast(payload.summary || "真实模型大纲已生成");
      return true;
    } catch (error) {
      setToast(error instanceof Error ? error.message : "大纲生成失败");
      return false;
    }
  };

  const generateDraft = async () => {
    if (!provider.apiKey) return needProvider();
    setDraftStatus("generating");
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          operation: "draft",
          scope: "整篇文章",
          instruction: "基于当前 Brief 和大纲生成一版可编辑的完整初稿",
          context: { title: briefTitle, idea: briefIdea, audience, goal: contentGoal, tone, lengthTarget, outline: currentOutline },
          provider,
        }),
      });
      const payload = await response.json() as AiResult & { error?: string };
      if (!response.ok) throw new Error(payload.error || "初稿生成失败");
      if (!payload.draft || payload.draft.sections.length === 0) throw new Error("模型未返回完整初稿");
      setGeneratedDraft(payload.draft);
      setDraftStatus("ready");
      await persistArticle({ title: payload.draft.title, content: JSON.stringify(payload.draft) });
      setToast("真实模型初稿已生成");
    } catch (error) {
      setDraftStatus("idle");
      setActiveStep("大纲");
      setToast(error instanceof Error ? error.message : "初稿生成失败");
    }
  };

  const acceptDiff = () => {
    if (!diff || !generatedDraft) return setToast("无法定位待替换的原文，建议保留 Diff 手动确认");
    let applied = false;
    const nextDraft = {
      ...generatedDraft,
      sections: generatedDraft.sections.map((section) => {
        if (applied || !section.body.includes(diff.before)) return section;
        applied = true;
        return { ...section, body: section.body.replace(diff.before, diff.after) };
      }),
    };
    if (!applied) return setToast("无法定位待替换的原文，建议保留 Diff 手动确认");
    setGeneratedDraft(nextDraft);
    void persistArticle({ content: JSON.stringify(nextDraft) });
    setDiff(null);
    setToast("修改已应用并保存");
  };

  const jumpToSection = (index: number) => {
    setActiveSection(index);
    document.getElementById(`section-${index}`)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  const applyOutlineChanges = (result: AiResult) => {
    let next = [...currentOutline];
    for (const change of result.changes) {
      if (change.type === "remove") next = next.filter((section) => !change.value.includes(section[1]) && !section[1].includes(change.value));
      if (change.type === "add") next.push(["", change.value.replace(/^\d+[.\s、-]*/, ""), "AI 对话新增章节，可继续编辑说明。"]);
    }
    if (result.outline && result.outline.length > 0) {
      next = result.outline.map((section) => ["", section.heading, section.summary]);
    }
    next = next.map((section, index) => [`${index + 1}`.padStart(2, "0"), section[1], section[2]]);
    if (next.length === 0 || JSON.stringify(next) === JSON.stringify(currentOutline)) return setToast("模型返回的变更无法自动应用");
    setCurrentOutline(next);
    void persistArticle({ outline_json: JSON.stringify(next) });
    setToast("大纲变更已应用并保存");
  };

  const openProject = async (project: PersistedArticle) => {
    if (openingProjectId) return;
    setOpeningProjectId(project.id);
    try {
      const response = await fetch(`/api/articles/${project.id}`);
      const payload = await response.json() as { article?: PersistedArticle; error?: string };
      if (!response.ok || !payload.article) throw new Error(payload.error || "文章打开失败");
      const article = payload.article;
      let storedOutline = outline.map((section) => [...section]);
      let storedDraft: GeneratedDraft | null = null;
      try {
        const parsedOutline = JSON.parse(article.outline_json || "[]") as string[][];
        if (Array.isArray(parsedOutline) && parsedOutline.length > 0) storedOutline = parsedOutline;
      } catch { /* Keep the default outline when legacy data is not JSON. */ }
      try {
        const parsedDraft = JSON.parse(article.content || "null") as GeneratedDraft | null;
        if (parsedDraft?.title && Array.isArray(parsedDraft.sections)) storedDraft = parsedDraft;
      } catch { /* Plain-text legacy content remains available in D1. */ }

      const step = ({ idea: "创意", outline: "大纲", draft: "写作", editing: "优化" } as Record<string, string>)[article.status] || "创意";
      setArticleId(article.id);
      setRevision(article.revision);
      setBriefTitle(article.title);
      setBriefIdea(article.idea || "");
      setAudience(article.audience || "产品经理 / 创业者");
      setContentGoal(article.goal || "建立认知 · 引发讨论");
      setTone(article.tone || "理性 · 有观点");
      setLengthTarget(article.length_target || "2,000–3,000 字");
      setCurrentOutline(storedOutline);
      setOutlineGenerated(article.status !== "idea");
      setGeneratedDraft(storedDraft);
      setDraftStatus(storedDraft ? "ready" : "idle");
      setActiveStep(step);
      setActiveTab(step === "优化" ? "review" : "suggest");
      setDiff(null);
      setReviewIssues([]);
      setReviewSummary("");
      setSaved("已从工作区加载");
      setWorkspaceMode("editor");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "文章打开失败");
    } finally {
      setOpeningProjectId(null);
    }
  };

  const createProject = async () => {
    if (creatingProject) return;
    setCreatingProject(true);
    try {
      const response = await fetch("/api/articles", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "未命名文章", idea: "", outline_json: "[]" }),
      });
      const payload = await response.json() as { article?: PersistedArticle; error?: string };
      if (!response.ok || !payload.article) throw new Error(payload.error || "新建文章失败");
      const article = payload.article;
      setArticles((items) => [article, ...items]);
      setArticleId(article.id);
      setRevision(article.revision);
      setBriefTitle(article.title);
      setBriefIdea("");
      setAudience("产品经理 / 创业者");
      setContentGoal("建立认知 · 引发讨论");
      setTone("理性 · 有观点");
      setLengthTarget("2,000–3,000 字");
      setCurrentOutline(outline.map((section) => [...section]));
      setOutlineGenerated(false);
      setGeneratedDraft(null);
      setDraftStatus("idle");
      setActiveStep("创意");
      setActiveTab("suggest");
      setDiff(null);
      setReviewIssues([]);
      setReviewSummary("");
      setSaved("新文章已创建");
      setWorkspaceMode("editor");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "新建文章失败");
    } finally {
      setCreatingProject(false);
    }
  };

  const changeStep = (step: string) => {
    if (step === "大纲" && !provider.apiKey) return needProvider();
    if (step === "写作" && draftStatus === "idle" && !provider.apiKey) return needProvider();
    setActiveStep(step);
    if (step === "优化") {
      if (!provider.apiKey) return needProvider();
      setActiveTab("review");
      void reviewArticle();
    }
    if (step === "写作") {
      setActiveTab("suggest");
      if (draftStatus === "idle") void generateDraft();
    }
    if (step === "大纲" && !outlineGenerated) void generateOutlineFor(briefIdea, briefTitle);
    const status = ({ "创意": "idea", "大纲": "outline", "写作": "draft", "优化": "editing" } as Record<string, string>)[step];
    void persistArticle({ status });
  };

  const toastPending = toast.includes("正在") || toast.includes("处理中") || toast.includes("生成中");
  const toastError = /(失败|错误|无法|不可用|请先)/.test(toast);

  if (workspaceMode === "projects") {
    const statusLabels: Record<string, string> = { idea: "创意", outline: "大纲", draft: "写作", editing: "优化" };
    return (
      <main className="projects-shell">
        <header className="projects-topbar">
          <div className="brand-block"><div className="brand-mark">文</div><div><div className="brand-name">文炼</div><div className="brand-en">WENLIAN</div></div></div>
          <div className="projects-actions"><span>{articles.length} 篇文章</span><button className="new-project-button" disabled={creatingProject} onClick={() => void createProject()}>{creatingProject ? "创建中…" : "＋ 新建文章"}</button><button className="avatar" aria-label="个人设置">UY</button></div>
        </header>
        <section className="projects-content">
          <div className="projects-heading"><span className="panel-eyebrow">WENLIAN WORKSPACE</span><h1>我的文章</h1><p>继续上次的创作，或从一个新想法开始。</p></div>
          {articles.length > 0 ? <div className="project-grid">
            {articles.map((article) => <button className="project-card" key={article.id} disabled={Boolean(openingProjectId)} onClick={() => void openProject(article)}>
              <div className="project-card-top"><span>{statusLabels[article.status] || "创意"}</span><em>V{article.revision}</em></div>
              <h2>{article.title || "未命名文章"}</h2>
              <p>{article.idea || "暂无创作想法，打开后即可开始。"}</p>
              <div className="project-card-foot"><span>更新于 {new Date(article.updated_at.replace(" ", "T") + "Z").toLocaleDateString("zh-CN")}</span><strong>{openingProjectId === article.id ? "正在打开…" : "继续创作 →"}</strong></div>
            </button>)}
          </div> : <div className="projects-empty"><span>文</span><h2>还没有文章</h2><p>创建第一篇文章，从创意阶段开始。</p><button onClick={() => void createProject()}>＋ 新建文章</button></div>}
        </section>
        {toast && <div className={`toast ${toastPending ? "pending" : toastError ? "error" : "success"}`} role="status" aria-live="polite"><span>{toastPending ? "…" : toastError ? "!" : "✓"}</span>{toast}</div>}
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <div className="brand-mark">文</div>
          <div>
            <div className="brand-name">文炼</div>
            <div className="brand-en">WENLIAN</div>
          </div>
        </div>

        <div className="document-meta">
          <button className="icon-button back-button" aria-label="返回项目" onClick={() => setWorkspaceMode("projects")}>
            ‹
          </button>
          <div>
            <div className="document-title">{briefTitle}</div>
            <div className="save-state"><span />{saved}</div>
          </div>
        </div>

        <div className="top-actions">
          <button className={`ai-settings-button ${provider.apiKey ? "configured" : ""}`} onClick={() => setSettingsOpen(true)}><span /> AI 设置</button>
          <button className="ghost-button" onClick={() => void saveVersion()}>保存版本</button>
          <button className="preview-button" onClick={() => setPreviewOpen(true)}>
            <span className="phone-icon">▯</span> 微信预览
          </button>
          <button className="export-button" onClick={() => setToast("公众号 HTML 已复制")}>复制发布稿</button>
          <button className="avatar" aria-label="个人设置">UY</button>
        </div>
      </header>

      <div className="workspace">
        <aside className="left-panel">
          <div className="flow-block">
            <div className="panel-eyebrow">创作进度</div>
            <div className="step-list">
              {stageOrder.map((step, index) => {
                const current = step === activeStep;
                const complete = index < stageOrder.indexOf(activeStep);
                return (
                  <button
                    key={step}
                    className={`step ${current ? "active" : ""}`}
                    onClick={() => changeStep(step)}
                  >
                    <span className={`step-dot ${complete ? "complete" : ""}`}>
                      {complete ? "✓" : index + 1}
                    </span>
                    <span>{step}</span>
                    {current && <span className="step-label">当前</span>}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={`outline-block ${activeStep === "创意" ? "context-block" : ""}`}>
            <div className="outline-header">
              <span className="panel-eyebrow">{activeStep === "创意" ? "创作设定" : "文章结构"}</span>
              {activeStep !== "创意" && <button aria-label="添加章节">＋</button>}
            </div>
            {activeStep === "创意" ? (
              <div className="context-list">
                <label><span>目标读者</span><input aria-label="目标读者" value={audience} onChange={(event) => setAudience(event.target.value)} onBlur={() => saveCreativeSetting("audience", audience)} /></label>
                <label><span>内容目标</span><input aria-label="内容目标" value={contentGoal} onChange={(event) => setContentGoal(event.target.value)} onBlur={() => saveCreativeSetting("goal", contentGoal)} /></label>
                <label><span>文章语气</span><input aria-label="文章语气" value={tone} onChange={(event) => setTone(event.target.value)} onBlur={() => saveCreativeSetting("tone", tone)} /></label>
                <label><span>预计长度</span><input aria-label="预计长度" value={lengthTarget} onChange={(event) => setLengthTarget(event.target.value)} onBlur={() => saveCreativeSetting("length_target", lengthTarget)} /></label>
              </div>
            ) : <div className="outline-list">
              {currentOutline.map(([number, label], index) => (
                <button
                  key={number}
                  onClick={() => jumpToSection(index)}
                  className={`outline-item ${activeSection === index ? "active" : ""}`}
                >
                  <span>{number}</span>
                  <strong>{label}</strong>
                </button>
              ))}
            </div>}
          </div>

          <div className="article-stats">
            {activeStep === "创意" ? <><div><span>候选方向</span><strong>3 个</strong></div><div><span>AI 状态</span><strong>{provider.apiKey ? "已配置" : "未配置"}</strong></div></> : activeStep === "大纲" ? <><div><span>章节</span><strong>{currentOutline.length} 节</strong></div><div><span>AI 诊断</span><strong>{provider.apiKey ? "可用" : "未配置"}</strong></div></> : <><div><span>章节</span><strong>{generatedDraft?.sections.length ?? 0} 节</strong></div><div><span>AI 状态</span><strong>{provider.apiKey ? "已连接" : "未配置"}</strong></div></>}
          </div>
        </aside>

        <section className="editor-stage">
          {activeStep === "创意" ? (
            <IdeaWorkspace initialIdea={briefIdea} audience={audience} goal={contentGoal} onNext={async (idea, title) => { if (!provider.apiKey) return needProvider(); setBriefIdea(idea); setBriefTitle(title); const generated = await generateOutlineFor(idea, title); if (generated) { setActiveStep("大纲"); void persistArticle({ status: "outline" }); } }} setToast={setToast} provider={provider} onNeedProvider={needProvider} />
          ) : activeStep === "大纲" ? (
            <OutlineWorkspace idea={briefIdea} title={briefTitle} audience={audience} goal={contentGoal} tone={tone} lengthTarget={lengthTarget} sections={currentOutline} onSectionsChange={setCurrentOutline} onNext={async (sections) => { setCurrentOutline(sections); await persistArticle({ outline_json: JSON.stringify(sections) }); changeStep("写作"); }} setToast={setToast} provider={provider} onNeedProvider={needProvider} />
          ) : activeStep === "写作" && draftStatus === "generating" ? (
            <DraftGenerating />
          ) : <>
          {activeStep === "写作" && <div className="draft-ready-strip"><span><b>✓</b> {provider.name} 已根据大纲生成初稿</span><div><em>{generatedDraft?.sections.length ?? 0} 个章节</em><button onClick={() => void generateDraft()}>↻ 重新生成</button></div></div>}
          <div className="editor-toolbar" aria-label="编辑工具栏">
            <select aria-label="段落样式" defaultValue="正文">
              <option>正文</option>
              <option>标题 1</option>
              <option>标题 2</option>
            </select>
            <span className="toolbar-separator" />
            <button aria-label="加粗"><b>B</b></button>
            <button aria-label="斜体"><i>I</i></button>
            <button aria-label="引用">“</button>
            <span className="toolbar-separator" />
            <button aria-label="项目列表">≡</button>
            <button aria-label="插入链接">⌁</button>
            <button aria-label="插入图片">▧</button>
            <div className="toolbar-spacer" />
            <button className="more-button" aria-label="更多操作">•••</button>
          </div>

          <div className="paper-wrap">
            <article className="article-paper" ref={articleRef} onInput={queueContentSave}>
              <div className="article-kicker">行业观察 · AI 产品</div>
              <h1 contentEditable suppressContentEditableWarning>
                {generatedDraft?.title ?? <>AI Agent 不会杀死 SaaS，<br />但会先夺走它的入口</>}
              </h1>
              <p className="article-deck" contentEditable suppressContentEditableWarning>
                {generatedDraft?.deck ?? "当用户不再直接打开软件，而是让 Agent 代替自己完成工作，SaaS 真正需要重新思考的，或许不是功能，而是自己在价值链中的位置。"}
              </p>
              <div className="byline"><span className="author-dot">炼</span> 文炼研究室 <i /> 2026.08.09</div>

              {generatedDraft ? generatedDraft.sections.map((section, index) => (
                <section id={`section-${index}`} key={`${section.heading}-${index}`} onClick={() => setActiveSection(index)}>
                  <h2 contentEditable suppressContentEditableWarning>{section.heading}</h2>
                  {section.body.split(/\n+/).filter(Boolean).map((paragraph, paragraphIndex) => <p key={paragraphIndex} contentEditable suppressContentEditableWarning>{paragraph}</p>)}
                  {index === 0 && diff && (
                    <div className="diff-card">
                      <div className="diff-topline"><div><span className="spark">✦</span> AI 修改建议 <b>{diff.action}</b></div><span className="diff-status">未应用</span></div>
                      <div className="diff-content"><p className="removed"><span>−</span>{diff.before}</p><p className="added"><span>＋</span>{diff.after}</p></div>
                      <div className="diff-reason">{diff.reason}</div>
                      <div className="diff-actions"><button className="accept" onClick={acceptDiff}>✓ 接受修改</button><button onClick={() => setDiff(null)}>拒绝</button><button disabled={Boolean(aiAction)} onClick={() => void runAction("impact")}>↻ {aiAction ? "生成中…" : "换一个"}</button></div>
                    </div>
                  )}
                </section>
              )) : <>
              <section id="section-0" onClick={() => setActiveSection(0)}>
                <h2>Agent 正在成为新的软件入口</h2>
                <p contentEditable suppressContentEditableWarning>
                  最近 AI Agent 很火，很多公司都开始做 Agent。
                </p>

                {diff && (
                  <div className="diff-card">
                    <div className="diff-topline">
                      <div><span className="spark">✦</span> AI 修改建议 <b>{diff.action}</b></div>
                      <span className="diff-status">未应用</span>
                    </div>
                    <div className="diff-content">
                      <p className="removed"><span>−</span>{diff.before}</p>
                      <p className="added"><span>＋</span>{diff.after}</p>
                    </div>
                    <div className="diff-reason">{diff.reason}</div>
                    <div className="diff-actions">
                      <button className="accept" onClick={acceptDiff}>✓ 接受修改</button>
                      <button onClick={() => setDiff(null)}>拒绝</button>
                      <button disabled={Boolean(aiAction)} onClick={() => void runAction("impact")}>↻ {aiAction ? "生成中…" : "换一个"}</button>
                    </div>
                  </div>
                )}

                <p contentEditable suppressContentEditableWarning>
                  但“所有公司都在做”并不是关键。真正值得关注的是：我们与软件交互的方式正在发生一次根本变化。
                </p>
                <blockquote>
                  过去，用户寻找并操作功能。未来，Agent 理解意图，再去调用软件能力。
                </blockquote>
              </section>

              <section id="section-1" onClick={() => setActiveSection(1)}>
                <h2>SaaS 的旧交互方式</h2>
                <p contentEditable suppressContentEditableWarning>
                  过去二十年，SaaS 构建在一条稳定的路径上：用户进入软件，学习界面，找到功能，再完成任务。产品体验决定了用户是否愿意留下。
                </p>
              </section>

              <section id="section-2" onClick={() => setActiveSection(2)}>
                <h2>软件正在从“产品”变成“能力”</h2>
                <p contentEditable suppressContentEditableWarning>
                  当 Agent 成为中间层，软件不再需要把每一种能力都包装成复杂页面。它更像一组可靠、可调用的服务，在正确的时候给出正确结果。
                </p>
              </section>
              </>}

              <div className="page-end">— 继续写作 —</div>
            </article>

            <div className="selection-menu" aria-busy={Boolean(aiAction)}>
              <span>✦ AI 编辑</span>
              <button disabled={Boolean(aiAction)} onClick={() => void runAction("concise")}>{aiAction === "更简洁" ? "处理中…" : "更简洁"}</button>
              <button disabled={Boolean(aiAction)} onClick={() => void runAction("impact")}>{aiAction === "更有冲击力" ? "处理中…" : "更有冲击力"}</button>
              <button disabled={Boolean(aiAction)} onClick={() => void runAction("natural")}>{aiAction === "自然化表达" ? "处理中…" : "更自然"}</button>
              <button className="selection-more">•••</button>
            </div>
          </div>
          </>}
        </section>

        <aside className="right-panel">
          {activeStep === "创意" ? <>
            <div className="right-tabs stage-side-title"><button className="active">创意助手</button></div>
            <div className="assistant-content idea-side">
              <div className="side-hero-icon">✦</div><h3>{provider.apiKey ? `${provider.name} 已就绪` : "先配置 AI 服务商"}</h3><p>{provider.apiKey ? "候选方向只会在模型真实返回后更新。" : "当前展示的是示例选题；AI 操作会先打开设置，不会返回假成功。"}</p>
              <div className="assistant-section"><div className="section-title">还可以怎么变</div><div className="quick-grid"><button onClick={() => provider.apiKey ? setToast("请在左侧想法中加入“提供反方观点”后重新生成") : needProvider()}><span>⇄</span> 反方观点</button><button onClick={() => provider.apiKey ? setToast("请修改目标读者后重新生成") : needProvider()}><span>◎</span> 换个受众</button><button onClick={() => provider.apiKey ? setToast("请在想法中指定案例后重新生成") : needProvider()}><span>▦</span> 加入案例</button><button onClick={() => provider.apiKey ? setToast("请在想法中加入冲突要求后重新生成") : needProvider()}><span>↗</span> 增强冲突</button></div></div>
            </div>
          </> : activeStep === "大纲" ? <>
            <div className="right-tabs stage-side-title"><button className="active">结构助手</button></div>
            <div className="assistant-content outline-side">
              <div className="structure-score"><span>✦</span><div><strong>对话调整大纲</strong><p>说明要合并、拆分或重写的章节，AI 会返回可审核的变更。</p></div></div>
              <ContextChat mode="outline" provider={provider} onNeedProvider={needProvider} articleContext={{ title: briefTitle, audience, goal: contentGoal, tone, lengthTarget }} onApply={applyOutlineChanges} />
            </div>
          </> : <>
          <div className="right-tabs">
            <button className={activeTab === "suggest" ? "active" : ""} onClick={() => setActiveTab("suggest")}>AI 编辑</button>
            <button className={activeTab === "review" ? "active" : ""} onClick={() => { setActiveTab("review"); void reviewArticle(); }}>文章体检 {reviewIssues.length > 0 && <span>{reviewIssues.length}</span>}</button>
          </div>

          {activeTab === "suggest" && activeStep !== "优化" ? (
            <div className="assistant-content">
              <div className="score-card">
                <div className="score-head"><div><span className="panel-eyebrow">AI 编辑状态</span><strong>{provider.name}</strong></div><div className="score-ring"><span>✦</span></div></div>
              </div>

              <div className="assistant-section">
                <div className="section-title"><span className="spark">✦</span> 当前章节建议</div>
                <div className="insight-card amber">
                  <div className="insight-icon">例</div>
                  <div>
                    <strong>让 AI 补充具体场景</strong>
                    <p>会基于当前正文生成可审核的 Diff，不会自动虚构数据。</p>
                    <button disabled={Boolean(aiAction)} onClick={() => void requestRewrite("补充案例", "在当前章节加入一个明确标注为待核实的案例占位，不虚构数据")}>{aiAction === "补充案例" ? "AI 正在处理…" : "生成案例占位"} <span>→</span></button>
                  </div>
                </div>
                <div className="insight-card">
                  <div className="insight-icon blue">短</div>
                  <div>
                    <strong>让 AI 压缩当前内容</strong>
                    <p>只在模型返回原文与新文后展示修改建议。</p>
                    <button disabled={Boolean(aiAction)} onClick={() => void runAction("concise")}>{aiAction === "更简洁" ? "AI 正在处理…" : "查看修改"} <span>→</span></button>
                  </div>
                </div>
              </div>

              <div className="assistant-section quick-section">
                <div className="section-title">快捷操作</div>
                {aiAction && <div className="operation-feedback" role="status" aria-live="polite"><span />AI 正在{aiAction}，请稍候…</div>}
                <div className="quick-grid" aria-busy={Boolean(aiAction)}>
                  <button disabled={Boolean(aiAction)} onClick={() => void runAction("concise")}><span>↘</span> {aiAction === "更简洁" ? "压缩中…" : "压缩本段"}</button>
                  <button disabled={Boolean(aiAction)} onClick={() => void requestRewrite("续写当前章节", "顺着当前章节续写一段，保持原观点和语气，不虚构事实")}><span>＋</span> {aiAction === "续写当前章节" ? "续写中…" : "继续写"}</button>
                  <button disabled={Boolean(aiAction)} onClick={() => void runAction("natural")}><span>≈</span> {aiAction === "自然化表达" ? "优化中…" : "自然化"}</button>
                  <button disabled={reviewing || Boolean(aiAction)} onClick={() => { setActiveTab("review"); void reviewArticle(); }}><span>⌕</span> {reviewing ? "检查中…" : "调整逻辑"}</button>
                </div>
              </div>

              <ContextChat mode="writing" provider={provider} onNeedProvider={needProvider} articleContext={{ title: briefTitle, audience, goal: contentGoal, tone, lengthTarget }} onApply={(result) => {
                const before = result.changes.find((change) => change.type === "remove")?.value;
                const after = result.changes.find((change) => change.type === "add")?.value;
                if (before && after) setDiff({ action: "对话修改", before, after, reason: result.summary });
              }} />
            </div>
          ) : (
            <div className="review-content">
              <div className="review-summary">
                <span className="review-score">{reviewing ? "…" : reviewIssues.length}</span>
                <div><strong>{reviewing ? "AI 正在体检全文" : reviewSummary || "尚未运行真实体检"}</strong><p>{reviewing ? "只会显示有原文证据的问题" : `${reviewIssues.length} 个模型建议`}</p></div>
              </div>
              {!reviewing && reviewIssues.length === 0 && <button className="review-issue" onClick={() => void reviewArticle()}><span>AI</span><strong>开始文章体检</strong><p>请求已配置的模型，不使用演示结果。</p><i>开始 →</i></button>}
              {reviewIssues.map((issue, index) => <button key={`${issue.title}-${index}`} className={`review-issue ${issue.severity === "important" || issue.severity === "high" ? "high" : ""}`} onClick={() => jumpToSection(Math.max(0, Math.min(index, (generatedDraft?.sections.length ?? 1) - 1)))}>
                <span>{issue.severity === "important" || issue.severity === "high" ? "重要" : "建议"}</span><strong>{issue.title}</strong><p>{issue.evidence}</p><i>{issue.suggestion} →</i>
              </button>)}
            </div>
          )}
          </>}
        </aside>
      </div>

      {previewOpen && (
        <div className="preview-overlay" onMouseDown={(event) => event.target === event.currentTarget && setPreviewOpen(false)}>
          <div className="preview-dialog">
            <div className="preview-sidebar">
              <div>
                <span className="panel-eyebrow">微信排版预览</span>
                <h3>接近真实发布，<br />再做最后一次检查。</h3>
                <p>当前使用「文炼·极简」主题，正文样式已转换为公众号兼容格式。</p>
              </div>
              <div className="style-options">
                <label>正文字号 <b>16 px</b></label>
                <label>行间距 <b>1.8</b></label>
                <label>主题色 <span className="color-dot" /></label>
              </div>
              <button onClick={() => { setPreviewOpen(false); setToast("公众号 HTML 已复制"); }}>复制公众号 HTML</button>
            </div>
            <div className="phone-frame">
              <div className="phone-speaker" />
              <div className="wechat-bar"><span>‹</span><strong>公众号文章预览</strong><span>•••</span></div>
              <div className="wechat-article">
                <h1>AI Agent 不会杀死 SaaS，但会先夺走它的入口</h1>
                <div className="wechat-meta">文炼研究室　2026年8月9日</div>
                <p className="wechat-lead">当用户不再直接打开软件，而是让 Agent 代替自己完成工作，SaaS 真正需要重新思考的，或许不是功能，而是自己在价值链中的位置。</p>
                <h2>Agent 正在成为新的软件入口</h2>
                <p>如果说过去两年，所有软件都在忙着接入 ChatGPT，那么现在，几乎每家公司都开始谈论 Agent。</p>
                <blockquote>过去，用户寻找并操作功能。未来，Agent 理解意图，再去调用软件能力。</blockquote>
                <h2>SaaS 的旧交互方式</h2>
                <p>过去二十年，SaaS 构建在一条稳定的路径上：用户进入软件，学习界面，找到功能，再完成任务。</p>
              </div>
            </div>
            <button className="close-preview" onClick={() => setPreviewOpen(false)} aria-label="关闭预览">×</button>
          </div>
        </div>
      )}

      {settingsOpen && <ProviderSettings current={provider} onSave={saveProvider} onClose={() => setSettingsOpen(false)} />}

      {toast && <div className={`toast ${toastPending ? "pending" : toastError ? "error" : "success"}`} role="status" aria-live="polite"><span>{toastPending ? "…" : toastError ? "!" : "✓"}</span>{toast}</div>}
    </main>
  );
}
