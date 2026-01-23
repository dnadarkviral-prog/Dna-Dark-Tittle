    import { TitleAnalysis, YoutubeTrend } from "../types";

    const LS_GEMINI = "GEMINI_API_KEY";
    const LS_YT = "YOUTUBE_API_KEY";
    const LS_MODEL = "GEMINI_MODEL_OK";

    type ModelInfo = { id: string; methods: string[] };

    async function listGeminiModels(apiKey: string): Promise<ModelInfo[]> {
      const url = "https://generativelanguage.googleapis.com/v1beta/models?key=" + encodeURIComponent(apiKey);
      const resp = await fetch(url);
      const data = await resp.json().catch(() => ({} as any));
      if (!resp.ok) {
        const msg = data?.error?.message || data?.error?.status || "Falha ao listar modelos";
        throw new Error(msg);
      }
      const models = (data?.models || []) as any[];
      return models.map((m) => ({
        id: String(m?.name || "").replace(/^models\//, ""),
        methods: (m?.supportedGenerationMethods || []) as string[],
      }));
    }

    function pickBestModel(models: ModelInfo[]) {
      const supports = models.filter(m => (m.methods || []).includes("generateContent")).map(m => m.id);

      const preferredOrder = [
        "gemini-2.5-flash",
        "gemini-2.5-flash-latest",
        "gemini-flash-latest",
        "gemini-2.0-flash",
        "gemini-2.0-flash-lite",
        "gemini-1.5-flash",
        "gemini-1.0-pro"
      ];

      for (const p of preferredOrder) {
        if (supports.includes(p)) return p;
      }
      return supports[0] || "";
    }

    async function pingGemini(apiKey: string, model: string) {
      const url =
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=` +
        encodeURIComponent(apiKey);

      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: "ping" }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 16 },
        }),
      });

      const data = await resp.json().catch(() => ({} as any));
      if (!resp.ok) {
        const msg = data?.error?.message || data?.error?.status || "Falha ao validar chave Gemini";
        throw new Error(msg);
      }
      return true;
    }

    async function fetchYouTubeVideos(query: string, ytKey: string) {
      const searchUrl = new URL("https://www.googleapis.com/youtube/v3/search");
      searchUrl.searchParams.set("part", "snippet");
      searchUrl.searchParams.set("type", "video");
      searchUrl.searchParams.set("q", query);
      searchUrl.searchParams.set("maxResults", "10");
      searchUrl.searchParams.set("order", "viewCount");
      searchUrl.searchParams.set("safeSearch", "none");
      searchUrl.searchParams.set("key", ytKey);

      const sResp = await fetch(searchUrl.toString());
      const sData = await sResp.json().catch(() => ({} as any));
      if (!sResp.ok) {
        const msg = sData?.error?.message || "YouTube search error";
        throw new Error(msg);
      }

      const ids: string[] = (sData?.items || []).map((it: any) => it?.id?.videoId).filter(Boolean).slice(0, 10);
      if (!ids.length) return [];

      const videosUrl = new URL("https://www.googleapis.com/youtube/v3/videos");
      videosUrl.searchParams.set("part", "snippet,statistics");
      videosUrl.searchParams.set("id", ids.join(","));
      videosUrl.searchParams.set("key", ytKey);

      const vResp = await fetch(videosUrl.toString());
      const vData = await vResp.json().catch(() => ({} as any));
      if (!vResp.ok) {
        const msg = vData?.error?.message || "YouTube videos error";
        throw new Error(msg);
      }

      return (vData?.items || []).map((v: any) => {
        const sn = v?.snippet || {};
        const st = v?.statistics || {};
        const id = v?.id;
        return {
          id,
          title: sn.title || "Sem título",
          channelTitle: sn.channelTitle || "Canal",
          publishedAt: sn.publishedAt || undefined,
          url: id ? `https://www.youtube.com/watch?v=${id}` : "",
          viewCount: st.viewCount ? Number(st.viewCount) : undefined,
        };
      });
    }

    function extractJson(text: string): any {
  const cleaned = (text || "")
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();

  // tentativa 1: JSON puro
  try { return JSON.parse(cleaned); } catch {}

  // tentativa 2: último objeto
  const m = cleaned.match(/\{[\s\S]*\}$/);
  if (m) return JSON.parse(m[0]);

  // tentativa 3: primeiro objeto
  const m2 = cleaned.match(/\{[\s\S]*\}/);
  if (m2) return JSON.parse(m2[0]);

  const sample = cleaned.slice(0, 600);
  throw new Error("Resposta do Gemini não veio em JSON. Amostra: " + sample);
}

    async function geminiGenerateJson(apiKey: string, model: string, prompt: string) {
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=` +
    encodeURIComponent(apiKey);

  async function callGemini(p: string) {
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: p }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 1700, responseMimeType: "application/json" },
      }),
    });

    const data = await resp.json().catch(() => ({} as any));
    if (!resp.ok) {
      const msg = data?.error?.message || data?.error?.status || "Erro Gemini";
      throw new Error(msg);
    }

    const text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      (data?.candidates?.[0]?.content?.parts || []).map((p2: any) => p2?.text).join("") ||
      "";

    return text;
  }

  // 1) primeira tentativa
  const firstText = await callGemini(prompt);
  try {
    return extractJson(firstText);
  } catch {
    // 2) fallback: força JSON puro
    const repairPrompt = `
VOCÊ ERROU O FORMATO.
Reenvie APENAS UM JSON válido, seguindo EXATAMENTE o mesmo schema pedido.

REGRAS OBRIGATÓRIAS:
- Responda SOMENTE com JSON (sem texto antes/depois).
- Não use Markdown, não use crases, não use blocos \`\`\`.
- Não inclua comentários.
- Garanta que o JSON seja válido.

RESPOSTA ANTERIOR (referência, NÃO copie texto fora do JSON):
${firstText}

AGORA DEVOLVA SOMENTE O JSON:
`.trim();

    const secondText = await callGemini(repairPrompt);
    return extractJson(secondText);
  }
}

    export const dataService = {
      loadKeys() {
        return {
          geminiKey: localStorage.getItem(LS_GEMINI) || "",
          ytKey: localStorage.getItem(LS_YT) || "",
          model: localStorage.getItem(LS_MODEL) || "",
        };
      },

      async connectAndValidate(geminiKey: string, ytKey: string) {
        // valida youtube
        await fetchYouTubeVideos("teste", ytKey);

        // lista modelos e escolhe o melhor
        const models = await listGeminiModels(geminiKey);
        const best = pickBestModel(models);
        if (!best) throw new Error("Nenhum modelo Gemini disponível para generateContent nesta chave.");

        await pingGemini(geminiKey, best);

        localStorage.setItem(LS_GEMINI, geminiKey);
        localStorage.setItem(LS_YT, ytKey);
        localStorage.setItem(LS_MODEL, best);

        return { model: best };
      },

      async analyze(referenceTitle: string, quick: boolean) : Promise<TitleAnalysis> {
        const geminiKey = localStorage.getItem(LS_GEMINI) || "";
        const ytKey = localStorage.getItem(LS_YT) || "";
        const model = localStorage.getItem(LS_MODEL) || "";

        if (!geminiKey || !ytKey || !model) throw new Error("Chaves não conectadas.");

        const videos = await fetchYouTubeVideos(referenceTitle, ytKey);

        const similarTrends: YoutubeTrend[] = videos.slice(0, 6).map(v => ({
          title: v.title,
          url: v.url,
          channelTitle: v.channelTitle,
          viewCount: v.viewCount,
          publishedAt: v.publishedAt,
        }));

        const prompt = `
Responda SOMENTE com JSON válido. NÃO use markdown, NÃO use crases, NÃO escreva nada fora do JSON.

Você é um estrategista de YouTube para canais dark (drama social/familiar).

DADOS REAIS (YouTube): ${JSON.stringify(videos.slice(0, 6).map(v => ({
  title: v.title, url: v.url, channel: v.channelTitle, views: v.viewCount ?? null
})))}

TÍTULO PARA ANÁLISE: "${referenceTitle}"

RETORNE ESTE JSON (mesmo formato):
{
  "niche": "string",
  "subniche": "string",
  "category": "string",
  "viralPotential": 0,
  "keyReasons": ["string"],
  "highSearchTermsDetected": ["string"],
  "titles": [
    { "text":"string","type":"VARIATION","score":0,"explanation":"string","keywords":["string"],"highSearchTerms":["string"] }
  ]
}

REGRAS:
- Gere ${quick ? 5 : 15} títulos.
- Máx 100 caracteres cada.
- Pelo menos 2 títulos com aspas.
`.trim();

        const json = await geminiGenerateJson(geminiKey, model, prompt);

        const result = (json || {}) as TitleAnalysis;
        result.similarTrends = similarTrends;
        return result;
      }
    };
