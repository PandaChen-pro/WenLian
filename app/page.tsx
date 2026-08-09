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
  status: string;
  revision: number;
  updated_at: string;
};

type AiResult = {
  summary: string;
  changes: Array<{ type: "add" | "remove"; value: string }>;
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

const ideaCards = [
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

function IdeaWorkspace({ onNext, setToast }: { onNext: (idea: string, title: string) => void; setToast: (message: string) => void }) {
  const [selected, setSelected] = useState(0);
  const [prompt, setPrompt] = useState("最近 AI Agent 特别火，我想写写它对 SaaS 产品形态的影响。");

  return (
    <div className="stage-canvas idea-canvas">
      <div className="stage-heading">
        <div><span className="stage-number">01 / 创意</span><h1>从一个模糊的想法开始</h1><p>告诉文炼你最近在关注什么，我们一起把它变成值得展开的文章角度。</p></div>
        <span className="stage-note">已为你生成 3 个方向</span>
      </div>

      <div className="idea-prompt-card">
        <div className="prompt-label"><span>你的想法</span><em>支持一句话、笔记或片段</em></div>
        <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} aria-label="输入创作想法" />
        <div className="prompt-footer">
          <div><button>科技 / AI</button><button>产品经理</button><button>建立认知</button></div>
          <button className="regenerate-button" onClick={() => setToast("已重新生成 3 个选题方向")}>✦ 重新生成</button>
        </div>
      </div>

      <div className="ideas-header"><div><strong>为你挑了 3 个角度</strong><span>点击卡片查看它为什么值得写</span></div><button onClick={() => setToast("已换一组方向")}> ↻ 换一组</button></div>
      <div className="idea-grid">
        {ideaCards.map((idea, index) => (
          <button key={idea.title} className={`idea-card ${selected === index ? "selected" : ""}`} onClick={() => setSelected(index)}>
            <div className="idea-card-top"><span>{idea.tag}</span><strong>{idea.score}<small>/100</small></strong></div>
            <h2>{idea.title}</h2>
            <p>{idea.angle}</p>
            <div className="idea-card-tags"><span>{idea.type}</span><span>{idea.hook}</span></div>
            <div className="idea-card-action">{selected === index ? "已选中这个方向" : "查看这个方向"}<b>→</b></div>
          </button>
        ))}
      </div>
      <div className="stage-footer"><span>你可以继续调整选中的标题</span><button onClick={() => onNext(prompt, ideaCards[selected].title)}>用这个方向生成大纲 <b>→</b></button></div>
    </div>
  );
}

function OutlineWorkspace({ onNext, setToast }: { onNext: (sections: string[][]) => void; setToast: (message: string) => void }) {
  const [sections, setSections] = useState([
    ["01", "Agent 正在成为新的软件入口", "用交互路径的变化引出核心问题，给出文章的主要判断。"],
    ["02", "SaaS 的旧交互方式", "回顾用户进入软件、学习界面、找到功能的经典路径。"],
    ["03", "软件从“产品”变成“能力”", "解释 Agent 作为中间层后，软件的界面与分发会怎样改变。"],
    ["04", "哪些 SaaS 最先受到影响", "从 CRM、报销、BI 三个场景给出具体案例。"],
    ["05", "SaaS 不会消失，但会后退一层", "回应标题，总结未来软件从前台产品变成后台能力的趋势。"],
  ]);
  const [selected, setSelected] = useState(2);

  const move = (index: number, direction: number) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    [next[index], next[target]] = [next[target], next[index]];
    setSections(next.map((section, order) => [`0${order + 1}`, section[1], section[2]]));
    setSelected(target);
  };

  return (
    <div className="stage-canvas outline-canvas-main">
      <div className="stage-heading compact">
        <div><span className="stage-number">02 / 大纲</span><h1>先把逻辑想清楚，再开始写</h1><p>大纲已基于核心观点生成。你可以调整顺序、编辑说明，或让 AI 帮你补足逻辑。</p></div>
        <button className="diagnose-button" onClick={() => setToast("结构诊断完成：发现 2 条建议")}> ✦ 重新诊断</button>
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
            <div className="outline-card-tools"><button onClick={(event) => { event.stopPropagation(); move(index, -1); }} aria-label="上移">↑</button><button onClick={(event) => { event.stopPropagation(); move(index, 1); }} aria-label="下移">↓</button><button onClick={(event) => { event.stopPropagation(); setToast("已生成新的章节表达"); }} aria-label="AI 重写">✦</button></div>
          </div>
        ))}
      </div>
      <button className="add-section" onClick={() => setSections([...sections, [`0${sections.length + 1}`, "新章节标题", "写下这一节需要说明的内容。"]])}> ＋ 添加一个章节</button>
      <div className="stage-footer"><span>预计正文 2,600–3,000 字 · 阅读约 9 分钟</span><button onClick={() => onNext(sections)}>确认大纲，开始写作 <b>→</b></button></div>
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
        <div className="generation-progress"><i><b /></i><span>正在生成第 4 节…</span><strong>78%</strong></div>
        <div className="generation-sections">
          <div className="done"><span>✓</span><strong>开头：Agent 正在成为新入口</strong><em>已完成</em></div>
          <div className="done"><span>✓</span><strong>SaaS 的旧交互方式</strong><em>已完成</em></div>
          <div className="done"><span>✓</span><strong>软件从“产品”变成“能力”</strong><em>已完成</em></div>
          <div className="working"><span>✦</span><strong>哪些 SaaS 最先受到影响</strong><em>生成中</em></div>
          <div><span>5</span><strong>SaaS 不会消失</strong><em>等待</em></div>
        </div>
        <div className="generation-footnote">不会自动添加未经验证的数据与事实
        </div>
      </div>
    </div>
  );
}

function ContextChat({ mode, onApply, provider }: { mode: "outline" | "writing"; onApply: () => void; provider: ProviderConfig }) {
  const isOutline = mode === "outline";
  const scopes = isOutline ? ["当前章节", "整个大纲"] : ["选中文字", "当前章节", "整篇文章"];
  const [scope, setScope] = useState(scopes[isOutline ? 1 : 1]);
  const [input, setInput] = useState("");
  const [request, setRequest] = useState(isOutline ? "第三节太抽象，拆成两节，先讲入口，再讲能力。" : "这一节太抽象，用报销软件举个例子，但不要虚构数据。");
  const [proposal, setProposal] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiResult>({
    summary: isOutline ? "可以。我会把原第 3 节拆成两个递进章节，后面章节顺延，预计多 280 字。" : "可以。我会用“员工提交报销”的交互路径来说明，不新增任何外部数据。",
    changes: isOutline ? [
      { type: "remove", value: "03 软件从“产品”变成“能力”" },
      { type: "add", value: "03 Agent 如何夺走软件入口" },
      { type: "add", value: "04 软件为什么会变成可调用能力" },
    ] : [
      { type: "remove", value: "当 Agent 成为中间层，软件不再需要把每一种能力都包装成复杂页面。" },
      { type: "add", value: "过去，员工需要打开报销软件、找到表单，再逐项填写。当 Agent 成为入口，用户只需要说出意图。" },
    ],
  });

  const send = async () => {
    const value = input.trim();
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
          context: { title: "AI Agent 不会杀死 SaaS", audience: "产品经理 / 创业者" },
          provider: provider.apiKey ? provider : undefined,
        }),
      });
      if (!response.ok) throw new Error("AI request failed");
      const payload = await response.json() as AiResult;
      setResult(payload);
    } catch {
      setResult({ summary: "AI 服务暂时不可用，请稍后重试。", changes: [] });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="context-chat">
      <div className="chat-heading"><div><span className="spark">✦</span><strong>{isOutline ? "与 AI 调整大纲" : "与 AI 一起改稿"}</strong></div><span className={`context-badge ${provider.apiKey ? "live" : ""}`}>{provider.apiKey ? provider.name : "演示模式"}</span></div>
      <div className="scope-row"><span>作用范围</span><div>{scopes.map((item) => <button key={item} className={scope === item ? "active" : ""} onClick={() => setScope(item)}>{item}</button>)}</div></div>
      <div className="chat-thread">
        <div className="chat-message user"><span>{request}</span></div>
        {proposal && <div className="chat-message ai">
          <div className="ai-avatar">文</div>
          <div><p>{loading ? "正在基于当前文章思考…" : result.summary}</p>
            {!loading && result.changes.length > 0 && <div className={`chat-proposal ${isOutline ? "structure" : "copy"}`}>
              {result.changes.map((change, index) => <div key={`${change.type}-${index}`}><span>{change.type === "add" ? "＋" : "−"}</span>{change.value}</div>)}
            </div>}
            <div className="proposal-actions"><button className="accept" onClick={() => { onApply(); setProposal(false); }}>✓ 接受修改</button><button onClick={() => setProposal(false)}>拒绝</button><button onClick={() => setRequest(request + " 再换一个版本。")}>↻ 重新生成</button></div>
          </div>
        </div>}
      </div>
      <div className="chat-composer">
        <textarea value={input} onChange={(event) => setInput(event.target.value)} placeholder={isOutline ? "例如：合并第二、三节，把结论提前…" : "例如：这一节更具体一点，但保留我的判断…"} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); send(); } }} />
        <div><span>{scope} · Enter 发送</span><button onClick={send} aria-label="发送给 AI">↑</button></div>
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
        <header><div><span className="settings-kicker">WENLIAN SETTINGS</span><h2>AI 服务商</h2><p>配置后，大纲与写作助手将直接调用你的模型。</p></div><button onClick={onClose} aria-label="关闭设置">×</button></header>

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
  const [activeStep, setActiveStep] = useState("创意");
  const [activeSection, setActiveSection] = useState(0);
  const [activeTab, setActiveTab] = useState<"suggest" | "review">("suggest");
  const [diff, setDiff] = useState<Suggestion | null>(suggestions.natural);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [saved, setSaved] = useState("正在连接文章数据…");
  const [score, setScore] = useState(84);
  const [draftStatus, setDraftStatus] = useState<"idle" | "generating" | "ready">("idle");
  const [articleId, setArticleId] = useState<string | null>(null);
  const [revision, setRevision] = useState(1);
  const [provider, setProvider] = useState<ProviderConfig>(defaultProvider);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const articleRef = useRef<HTMLElement>(null);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadArticle() {
      try {
        const listResponse = await fetch("/api/articles");
        if (!listResponse.ok) throw new Error("Unable to load articles");
        const listPayload = await listResponse.json() as { articles: PersistedArticle[] };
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
        }
        if (!cancelled) {
          setArticleId(article.id);
          setRevision(article.revision);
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
    setToast(config.apiKey ? `${config.name} 已启用` : "已切换为演示模式");
  };

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (draftStatus !== "generating") return;
    const timer = window.setTimeout(() => {
      setDraftStatus("ready");
      setToast("初稿已生成，可以开始编辑了");
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [draftStatus]);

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

  const runAction = (key: keyof typeof suggestions) => {
    setDiff(suggestions[key]);
    setSaved("正在生成建议…");
    window.setTimeout(() => setSaved("刚刚已保存"), 650);
  };

  const acceptDiff = () => {
    setDiff(null);
    setScore((value) => Math.min(91, value + 2));
    setToast("已接受修改，可随时撤销");
  };

  const jumpToSection = (index: number) => {
    setActiveSection(index);
    document.getElementById(`section-${index}`)?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  const changeStep = (step: string) => {
    setActiveStep(step);
    if (step === "优化") setActiveTab("review");
    if (step === "写作") {
      setActiveTab("suggest");
      if (draftStatus === "idle") setDraftStatus("generating");
    }
    const status = ({ "创意": "idea", "大纲": "outline", "写作": "draft", "优化": "editing" } as Record<string, string>)[step];
    void persistArticle({ status });
  };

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
          <button className="icon-button back-button" aria-label="返回项目">
            ‹
          </button>
          <div>
            <div className="document-title">AI Agent 不会杀死 SaaS</div>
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
                <div><span>目标读者</span><strong>产品经理 / 创业者</strong></div>
                <div><span>内容目标</span><strong>建立认知 · 引发讨论</strong></div>
                <div><span>文章语气</span><strong>理性 · 有观点</strong></div>
                <div><span>预计长度</span><strong>2,000–3,000 字</strong></div>
              </div>
            ) : <div className="outline-list">
              {outline.map(([number, label], index) => (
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
            {activeStep === "创意" ? <><div><span>候选方向</span><strong>3 个</strong></div><div><span>已选择</span><strong>1 个</strong></div></> : activeStep === "大纲" ? <><div><span>章节</span><strong>5 节</strong></div><div><span>结构建议</span><strong>2 条</strong></div></> : <><div><span>字数</span><strong>2,486</strong></div><div><span>预计阅读</span><strong>8 分钟</strong></div></>}
          </div>
        </aside>

        <section className="editor-stage">
          {activeStep === "创意" ? (
            <IdeaWorkspace onNext={async (idea, title) => { await persistArticle({ idea, title }); changeStep("大纲"); }} setToast={setToast} />
          ) : activeStep === "大纲" ? (
            <OutlineWorkspace onNext={async (sections) => { await persistArticle({ outline_json: JSON.stringify(sections) }); changeStep("写作"); }} setToast={setToast} />
          ) : activeStep === "写作" && draftStatus === "generating" ? (
            <DraftGenerating />
          ) : <>
          {activeStep === "写作" && <div className="draft-ready-strip"><span><b>✓</b> AI 已根据大纲生成初稿</span><div><em>5 个章节 · 2,486 字</em><button onClick={() => setDraftStatus("generating")}>↻ 重新生成</button></div></div>}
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
                AI Agent 不会杀死 SaaS，<br />但会先夺走它的入口
              </h1>
              <p className="article-deck" contentEditable suppressContentEditableWarning>
                当用户不再直接打开软件，而是让 Agent 代替自己完成工作，SaaS 真正需要重新思考的，或许不是功能，而是自己在价值链中的位置。
              </p>
              <div className="byline"><span className="author-dot">炼</span> 文炼研究室 <i /> 2026.08.09</div>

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
                      <button onClick={() => runAction("impact")}>↻ 换一个</button>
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

              <div className="page-end">— 继续写作 —</div>
            </article>

            <div className="selection-menu">
              <span>✦ AI 编辑</span>
              <button onClick={() => runAction("concise")}>更简洁</button>
              <button onClick={() => runAction("impact")}>更有冲击力</button>
              <button onClick={() => runAction("natural")}>更自然</button>
              <button className="selection-more">•••</button>
            </div>
          </div>
          </>}
        </section>

        <aside className="right-panel">
          {activeStep === "创意" ? <>
            <div className="right-tabs stage-side-title"><button className="active">创意助手</button></div>
            <div className="assistant-content idea-side">
              <div className="side-hero-icon">✦</div><h3>好选题，先有清晰的冲突</h3><p>当前最值得展开的是“Agent 与 SaaS 争夺用户入口”，它兼具话题性和可论证空间。</p>
              <div className="idea-score-list"><div><span>讨论空间</span><strong>94</strong></div><div><span>与读者相关</span><strong>91</strong></div><div><span>可展开程度</span><strong>90</strong></div></div>
              <div className="assistant-section"><div className="section-title">还可以怎么变</div><div className="quick-grid"><button onClick={() => setToast("已生成反方观点")}><span>⇄</span> 反方观点</button><button onClick={() => setToast("已换成创业者视角")}><span>◎</span> 换个受众</button><button onClick={() => setToast("已转为案例型选题")}><span>▦</span> 加入案例</button><button onClick={() => setToast("标题更有冲突感了")}><span>↗</span> 增强冲突</button></div></div>
            </div>
          </> : activeStep === "大纲" ? <>
            <div className="right-tabs stage-side-title"><button className="active">结构诊断 <span>2</span></button></div>
            <div className="assistant-content outline-side">
              <div className="structure-score"><span>88</span><div><strong>结构清晰</strong><p>观点递进完整，但第 3、4 节还能更具体。</p></div></div>
              <div className="insight-card amber"><div className="insight-icon">例</div><div><strong>第四节需要具体案例</strong><p>建议从 CRM、报销和 BI 中选择两个场景。</p><button onClick={() => setToast("已在第四节加入案例提示")}> 接受建议 →</button></div></div>
              <div className="insight-card"><div className="insight-icon blue">短</div><div><strong>第三节标题稍抽象</strong><p>可以把“能力”进一步落到可调用的 API 上。</p><button onClick={() => setToast("已生成 3 个章节标题")}> 重写标题 →</button></div></div>
              <div className="outline-balance"><div className="section-title">篇幅分配</div>{[26,18,22,21,13].map((value, index) => <div key={index}><span>0{index + 1}</span><i><b style={{width: `${value * 3}%`}} /></i><em>{value}%</em></div>)}</div>
              <ContextChat mode="outline" provider={provider} onApply={() => setToast("大纲已更新，可随时撤销")} />
            </div>
          </> : <>
          <div className="right-tabs">
            <button className={activeTab === "suggest" ? "active" : ""} onClick={() => setActiveTab("suggest")}>AI 编辑</button>
            <button className={activeTab === "review" ? "active" : ""} onClick={() => setActiveTab("review")}>文章体检 <span>3</span></button>
          </div>

          {activeTab === "suggest" && activeStep !== "优化" ? (
            <div className="assistant-content">
              <div className="score-card">
                <div className="score-head">
                  <div>
                    <span className="panel-eyebrow">文章完成度</span>
                    <strong>{score}<small>/100</small></strong>
                  </div>
                  <div className="score-ring" style={{ "--score": `${score * 3.6}deg` } as React.CSSProperties}><span>{score}</span></div>
                </div>
                <div className="score-bars">
                  <div><span>结构</span><i><b style={{ width: "86%" }} /></i><em>86</em></div>
                  <div><span>可读性</span><i><b style={{ width: "91%" }} /></i><em>91</em></div>
                  <div><span>自然度</span><i><b style={{ width: "75%" }} /></i><em>75</em></div>
                </div>
              </div>

              <div className="assistant-section">
                <div className="section-title"><span className="spark">✦</span> 当前章节建议</div>
                <div className="insight-card amber">
                  <div className="insight-icon">例</div>
                  <div>
                    <strong>增加一个具体场景</strong>
                    <p>连续出现三个抽象判断，建议用“报销软件”或“CRM”补充说明。</p>
                    <button onClick={() => setToast("已插入案例占位符")}>生成案例占位 <span>→</span></button>
                  </div>
                </div>
                <div className="insight-card">
                  <div className="insight-icon blue">短</div>
                  <div>
                    <strong>这一段可以更紧凑</strong>
                    <p>预计可减少 46 字，同时保留完整观点。</p>
                    <button onClick={() => runAction("concise")}>查看修改 <span>→</span></button>
                  </div>
                </div>
              </div>

              <div className="assistant-section quick-section">
                <div className="section-title">快捷操作</div>
                <div className="quick-grid">
                  <button onClick={() => runAction("concise")}><span>↘</span> 压缩本段</button>
                  <button onClick={() => setToast("已生成续写草稿")}><span>＋</span> 继续写</button>
                  <button onClick={() => runAction("natural")}><span>≈</span> 自然化</button>
                  <button onClick={() => setActiveTab("review")}><span>⌕</span> 调整逻辑</button>
                </div>
              </div>

              <ContextChat mode="writing" provider={provider} onApply={() => { runAction("natural"); setToast("修改建议已放到正文 Diff 中"); }} />
            </div>
          ) : (
            <div className="review-content">
              <div className="review-summary">
                <span className="review-score">84</span>
                <div><strong>整体已经接近可发布</strong><p>还有 3 个问题值得处理</p></div>
              </div>
              <button className="review-issue high" onClick={() => jumpToSection(0)}>
                <span>重要</span><strong>开头进入主题较慢</strong><p>核心判断在第 3 段才出现，建议提前。</p><i>定位到原文 →</i>
              </button>
              <button className="review-issue" onClick={() => jumpToSection(2)}>
                <span>建议</span><strong>抽象观点连续出现</strong><p>第三节缺少具体产品案例。</p><i>定位到原文 →</i>
              </button>
              <button className="review-issue" onClick={() => runAction("natural")}>
                <span>表达</span><strong>连接词略显模板化</strong><p>“值得注意的是”重复出现 3 次。</p><i>自然化表达 →</i>
              </button>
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

      {toast && <div className="toast"><span>✓</span>{toast}</div>}
    </main>
  );
}
