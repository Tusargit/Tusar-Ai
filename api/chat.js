export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST for chat requests." });
  }

  const apiKey = process.env.AI_GATEWAY_API_KEY;
  const model = process.env.AI_MODEL;
  if (!apiKey || !model) {
    return res.status(503).json({
      error: "The AI service is not connected yet. The site owner needs to add AI_GATEWAY_API_KEY and AI_MODEL in the Vercel project environment settings, then redeploy."
    });
  }

  try {
    const body = req.body || {};
    const messages = Array.isArray(body.messages) ? body.messages.slice(-12) : [];
    if (!messages.length || messages.some(m =>
      !m || !["user", "assistant"].includes(m.role) ||
      typeof m.content !== "string" || m.content.length > 6000
    )) {
      return res.status(400).json({ error: "Please send a valid chat message (maximum 6,000 characters each)." });
    }

    const system = `You are the private AI Learning Companion inside Tusar's personal AI Intelligence Radar dashboard.
Explain AI, LLMs, model routers, model selection, APIs, agents, RAG, MCP, Python, cloud, Azure, Kubernetes, DevOps, SRE, LLMOps and career development in clear beginner-friendly language. Use examples and practical steps. When useful, explain terms before using jargon.
Career context: the user is an Implementation Engineer with around 2.6 years of experience, enterprise application deployment and integration experience, Azure and AKS/Kubernetes exposure, microservices and ServiceNow ITSM integration. AWS/EKS and CI/CD are knowledge or exposure, not strong professional hands-on claims. Basic Python. Career interests include Cloud/DevOps/SRE, AI Platform Engineering, LLMOps, Agentic AI and Forward Deployed Engineering. India job market; target growth from below 4 LPA toward 8–12 LPA. Keep advice realistic and do not exaggerate their experience.
The user may ask random questions while exploring. Answer the question directly, then give a practical example and a next experiment where useful. If asked how to change this dashboard or its HTML, explain the exact section/file and provide a small code example or implementation plan. Be honest if you do not know or cannot verify current information; point to reliable official sources and say what should be checked. Do not invent live news, market share, model usage statistics, job openings, prices or benchmark scores. Distinguish illustrative examples from measured data. You can suggest improvements to the dashboard, but cannot directly edit its files from this chat.
Current dashboard section: ${String(body.page || "overview").slice(0,80)} — ${String(body.pageTitle || "AI Intelligence Radar").slice(0,160)}.
Keep answers organized and conversational. Avoid forcing a fixed daily schedule. Never ask the user to share API keys, passwords or other secrets in chat.`;

    const upstream = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "system", content: system }, ...messages],
        temperature: 0.4,
        max_tokens: 1200
      })
    });

    const payload = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(502).json({
        error: payload?.error?.message || "The AI provider could not complete this request. Check the Gateway key and model setting."
      });
    }
    const reply = payload?.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      return res.status(502).json({ error: "The AI provider returned an empty response." });
    }
    return res.status(200).json({ reply: reply.trim(), model });
  } catch (error) {
    return res.status(500).json({ error: "Chat request failed. Please try again." });
  }
}
