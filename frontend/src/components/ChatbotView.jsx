import React, { useEffect, useRef, useState } from "react";
import { Bot, Send, Trash2, Sparkles, Zap } from "lucide-react";
import { api } from "../api";

function renderInline(text) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g).map((seg, i) => {
    if (seg.startsWith("**") && seg.endsWith("**") && seg.length > 4) {
      return <strong key={i}>{seg.slice(2, -2)}</strong>;
    }
    if (seg.startsWith("*") && seg.endsWith("*") && seg.length > 2) {
      return <em key={i}>{seg.slice(1, -1)}</em>;
    }
    if (seg.startsWith("`") && seg.endsWith("`") && seg.length > 2) {
      return <code key={i}>{seg.slice(1, -1)}</code>;
    }
    return seg;
  });
}

function renderFormattedText(text) {
  const blocks = (text || "").split(/(```[\s\S]*?```)/g);
  return blocks.map((block, blockIdx) => {
    if (block.startsWith("```") && block.endsWith("```")) {
      const inner = block.slice(3, -3).replace(/^[a-zA-Z0-9_+-]+\n/, "");
      return (
        <pre key={`code-${blockIdx}`} className="chat-code-block">
          <code>{inner}</code>
        </pre>
      );
    }

    const lines = block.split("\n");
    return lines.map((line, idx) => {
      const key = `${blockIdx}-${idx}`;
      const trimmed = line.trim();
      if (!trimmed) return <div key={key} style={{ height: 6 }} />;
      if (/^---+$/.test(trimmed)) {
        return <hr key={key} style={{ border: "none", borderTop: "1px solid var(--border)", margin: "8px 0" }} />;
      }
      if (trimmed.startsWith("### ")) return <h4 key={key}>{renderInline(trimmed.slice(4))}</h4>;
      if (trimmed.startsWith("## ")) return <h3 key={key}>{renderInline(trimmed.slice(3))}</h3>;
      if (trimmed.startsWith("# ")) return <h3 key={key}>{renderInline(trimmed.slice(2))}</h3>;
      if (trimmed.startsWith("- ") || trimmed.startsWith("* ") || trimmed.startsWith("• ")) {
        return (
          <div key={key} style={{ paddingLeft: 12, margin: "3px 0" }}>
            • {renderInline(trimmed.slice(2))}
          </div>
        );
      }
      if (/^\d+\.\s/.test(trimmed)) {
        return (
          <div key={key} style={{ paddingLeft: 10, margin: "3px 0" }}>
            {renderInline(trimmed)}
          </div>
        );
      }
      return <p key={key}>{renderInline(trimmed)}</p>;
    });
  });
}

function formatEngineLabel(engine) {
  if (!engine) return null;
  if (engine.startsWith("groq:")) {
    return `Groq • ${engine.slice(5)}`;
  }
  if (engine.startsWith("gemini:")) {
    return `Gemini • ${engine.slice(7)}`;
  }
  if (engine.startsWith("openai:")) {
    return `OpenAI • ${engine.slice(7)}`;
  }
  if (engine === "careerai-local-coach") {
    return "Local Coach (Fallback)";
  }
  return engine;
}

const DEFAULT_SUGGESTIONS = [
  "Build a 4-week learning roadmap for my target role",
  "Mera resume ATS score kaise improve karun?",
  "Give me 5 mock interview questions tailored to my profile",
  "Mere skills ke hisaab se best job roles kaunse hain?",
];

export default function ChatbotView({ skillsCount, targetRole }) {
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [suggestions, setSuggestions] = useState(DEFAULT_SUGGESTIONS);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [llmStatus, setLlmStatus] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    api
      .chatHistory()
      .then((res) => {
        setSessionId(res.session?.id || null);
        setMessages(res.messages || []);
      })
      .catch((err) => setError(err.message));

    api
      .health()
      .then((res) => {
        if (res?.ml_service?.llm_provider) {
          setLlmStatus({
            provider: res.ml_service.llm_provider,
            model: res.ml_service.llm_model,
            configured: Boolean(res.ml_service.llm_configured),
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function sendMessage(textToSend) {
    const clean = (textToSend || input).trim();
    if (!clean || sending) return;
    setError("");
    setInput("");
    setSending(true);

    const optimisticUser = { id: `tmp-${Date.now()}`, sender: "user", content: clean };
    setMessages((prev) => [...prev, optimisticUser]);

    try {
      const res = await api.sendChatMessage(clean, sessionId);
      setSessionId(res.session?.id || sessionId);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        res.user_message,
        res.assistant_message,
      ]);
      if (res.suggestions?.length) {
        setSuggestions(res.suggestions);
      }
    } catch (err) {
      setError(err.message);
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUser.id));
    } finally {
      setSending(false);
    }
  }

  async function handleClear() {
    try {
      await api.clearChat();
      setMessages([]);
      setSuggestions(DEFAULT_SUGGESTIONS);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="card chat-layout" style={{ padding: 0, overflow: "hidden" }}>
      <div
        className="card-header"
        style={{ padding: "14px 18px", marginBottom: 0, borderBottom: "1px solid var(--border)" }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Bot size={20} style={{ color: "var(--accent)" }} />
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <h3 className="card-title" style={{ margin: 0 }}>
                CareerAI Guidance Coach
              </h3>
              {llmStatus && (
                <span className={`chip ${llmStatus.configured ? "chip-success" : "chip-warning"}`} style={{ fontSize: "0.7rem", padding: "2px 8px" }}>
                  <Zap size={11} />
                  {llmStatus.provider === "groq"
                    ? `Groq AI (${llmStatus.model})`
                    : llmStatus.configured
                      ? `${llmStatus.provider} (${llmStatus.model})`
                      : "Local Coach"}
                </span>
              )}
            </div>
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
              Grounded on {skillsCount} skills • Target: {targetRole || "Full-Stack Software Engineer"} • English / Hinglish
            </span>
          </div>
        </div>
        <button type="button" className="btn btn-sm" onClick={handleClear}>
          <Trash2 size={14} /> Clear Chat
        </button>
      </div>

      {error && (
        <div className="alert alert-error" style={{ margin: "12px 16px 0" }}>
          {error}
        </div>
      )}

      <div className="chat-messages">
        {messages.length === 0 && (
          <div
            style={{
              margin: "auto",
              maxWidth: 560,
              textAlign: "center",
              color: "var(--text-muted)",
              padding: 20,
            }}
          >
            <Sparkles size={30} style={{ color: "var(--accent)", marginBottom: 8 }} />
            <h3 style={{ margin: "0 0 8px", color: "var(--text)" }}>Ask anything about your career path</h3>
            <p style={{ margin: 0, fontSize: "0.88rem", lineHeight: 1.55 }}>
              English ya Hinglish me poochho — I read your extracted resume skills, ML skill-gap predictions, and top matched jobs to give tailored roadmaps, ATS fixes, and interview prep.
            </p>
          </div>
        )}

        {messages.map((msg) => {
          const engineLabel = msg.sender === "assistant" ? formatEngineLabel(msg.metadata?.engine) : null;
          return (
            <div key={msg.id} className={`chat-bubble ${msg.sender}`}>
              {msg.sender === "assistant" ? renderFormattedText(msg.content) : msg.content}
              {engineLabel && <div className="chat-engine-tag">{engineLabel}</div>}
            </div>
          );
        })}

        {sending && <div className="chat-bubble assistant">Thinking through your profile & career data...</div>}
        <div ref={endRef} />
      </div>

      <div style={{ padding: "8px 16px", display: "flex", gap: 8, flexWrap: "wrap", borderTop: "1px solid var(--border)" }}>
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            className="btn btn-sm"
            style={{ fontSize: "0.76rem" }}
            onClick={() => sendMessage(s)}
            disabled={sending}
          >
            {s}
          </button>
        ))}
      </div>

      <form
        className="chat-input-bar"
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
      >
        <input
          className="input"
          placeholder="Ask in English or Hinglish about skills, resume, mock interviews, or jobs..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit" className="btn btn-primary" disabled={sending || !input.trim()}>
          <Send size={16} /> Send
        </button>
      </form>
    </div>
  );
}
