import express from "express";
import cors from "cors";

const app = express();
const PORT = 3001;

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json({ limit: "2mb" }));

app.post("/api/chat-completions", async (req, res) => {
  const { 
    apiKey, 
    model, 
    messages, 
    temperature, 
    top_p, 
    max_tokens, 
    stream,
    enable_thinking,
    reasoning_budget
  } = req.body || {};

  if (!apiKey) {
    return res.status(400).json({ error: "Missing apiKey in request body." });
  }
  if (!model) {
    return res.status(400).json({ error: "Missing model in request body." });
  }

  try {
    const requestBody = {
      model,
      messages,
      temperature: temperature ?? 0.8,
      top_p: top_p ?? 0.95,
      max_tokens: max_tokens ?? 16384,
      stream: stream ?? false,
    };

    const extraBody = {};
    if (enable_thinking !== undefined) {
      extraBody.chat_template_kwargs = { enable_thinking };
    }
    if (reasoning_budget) {
      extraBody.reasoning_budget = reasoning_budget;
    }
    
    if (Object.keys(extraBody).length > 0) {
      requestBody.extra_body = extraBody;
    }

    console.log(`Sending request to NVIDIA API with model: ${model}`);
    console.log(`Stream: ${stream}`);

    const nvidiaRes = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!nvidiaRes.ok) {
      const text = await nvidiaRes.text();
      console.error(`NVIDIA API error (${nvidiaRes.status}):`, text);
      return res.status(nvidiaRes.status).json({ error: `NVIDIA API error: ${text.slice(0, 500)}` });
    }

    if (stream) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      
      const reader = nvidiaRes.body.getReader();
      
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(value);
        }
      } catch (streamError) {
        console.error('Stream error:', streamError);
      } finally {
        reader.releaseLock();
        res.end();
      }
    } else {
      const text = await nvidiaRes.text();
      res.status(200).type("application/json").send(text);
    }
  } catch (err) {
    console.error("Proxy error:", err);
    res.status(502).json({ error: `Proxy failed to reach NVIDIA API: ${String(err.message || err)}` });
  }
});

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`Nemotron proxy server running at http://localhost:${PORT}`);
});