import React, { useState, useRef, useEffect } from "react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

// Design Types
const DESIGN_TYPES = {
  WEBPAGE: "webpage",
  WEBSITE: "website",
  POSTER: "poster",
  IMAGE: "image",
  LANDING_PAGE: "landing_page",
  DASHBOARD: "dashboard",
};

// Page Templates
const PAGE_TEMPLATES = {
  [DESIGN_TYPES.WEBSITE]: ["Home", "About", "Services", "Portfolio", "Blog", "Contact"],
  [DESIGN_TYPES.WEBPAGE]: ["Hero", "Features", "Testimonials", "CTA"],
  [DESIGN_TYPES.LANDING_PAGE]: ["Hero", "Benefits", "Features", "Pricing", "FAQ", "Footer"],
  [DESIGN_TYPES.DASHBOARD]: ["Overview", "Analytics", "Users", "Settings"],
  [DESIGN_TYPES.POSTER]: ["Main", "Details", "CTA"],
  [DESIGN_TYPES.IMAGE]: ["Single"],
};

function App() {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("nvidia/nemotron-3-super-120b-a12b");
  const [brief, setBrief] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [connectionStatus, setConnectionStatus] = useState(null);
  const [generatedHTML, setGeneratedHTML] = useState("");
  const [activeTab, setActiveTab] = useState("design");
  const [temperature, setTemperature] = useState(1);
  const [maxTokens, setMaxTokens] = useState(16384);
  const [enableThinking, setEnableThinking] = useState(true);
  const [useStream, setUseStream] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  
  // New states for multi-page design
  const [designType, setDesignType] = useState(DESIGN_TYPES.WEBSITE);
  const [numPages, setNumPages] = useState(5);
  const [selectedPage, setSelectedPage] = useState(0);
  const [pageData, setPageData] = useState([]);
  const [isMultiPage, setIsMultiPage] = useState(false);
  const [designStyle, setDesignStyle] = useState("futuristic");
  const [industry, setIndustry] = useState("tech");
  const [exporting, setExporting] = useState(false);
  
  const resultRef = useRef(null);
  const canvasRef = useRef(null);

  // Design style options
  const designStyles = {
    futuristic: "Sleek, futuristic design with holographic elements, glassmorphism, and neon accents",
    minimalist: "Clean, minimalist design with ample whitespace, subtle gradients, and elegant typography",
    cyberpunk: "Cyberpunk aesthetic with neon colors, dark backgrounds, glitch effects, and tech elements",
    organic: "Nature-inspired design with organic shapes, earthy tones, and fluid animations",
    luxury: "Premium luxury design with gold accents, dark elegance, and sophisticated typography",
    playful: "Fun, playful design with vibrant colors, rounded elements, and engaging animations",
    corporate: "Professional corporate design with blue tones, structured layouts, and clean typography",
    creative: "Bold, creative design with unique layouts, artistic elements, and vibrant colors",
  };

  // Industries
  const industries = {
    tech: "Technology/Software",
    healthcare: "Healthcare/Medical",
    education: "Education/E-learning",
    finance: "Finance/Banking",
    retail: "Retail/E-commerce",
    realestate: "Real Estate/Property",
    travel: "Travel/Hospitality",
    food: "Food/Beverage",
    fashion: "Fashion/Lifestyle",
    nonprofit: "Nonprofit/Charity",
  };

  // Holographic particle effect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    let particles = [];
    const particleCount = 80;

    class Particle {
      constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 3 + 1;
        this.speedX = (Math.random() - 0.5) * 0.5;
        this.speedY = (Math.random() - 0.5) * 0.5;
        this.opacity = Math.random() * 0.5 + 0.3;
        this.hue = Math.random() * 60 + 180;
      }

      update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.x > canvas.width) this.x = 0;
        if (this.x < 0) this.x = canvas.width;
        if (this.y > canvas.height) this.y = 0;
        if (this.y < 0) this.y = canvas.height;
      }

      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${this.hue}, 100%, 70%, ${this.opacity})`;
        ctx.fill();
        ctx.shadowBlur = 10;
        ctx.shadowColor = `hsla(${this.hue}, 100%, 70%, 0.3)`;
      }
    }

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      particles = [];
      for (let i = 0; i < particleCount; i++) {
        particles.push(new Particle());
      }
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.update();
        p.draw();
      });
      requestAnimationFrame(animate);
    };

    animate();

    return () => window.removeEventListener("resize", resizeCanvas);
  }, []);

  // Mouse tracking for holographic effect
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePosition({
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1,
      });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const testConnection = async () => {
    if (!apiKey) {
      setError("Please enter your NVIDIA API key");
      return;
    }
    try {
      setError("");
      setConnectionStatus("checking");
      const res = await fetch("http://localhost:3001/api/health");
      if (!res.ok) throw new Error("Proxy server not reachable");
      
      const testRes = await fetch("http://localhost:3001/api/chat-completions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey,
          model,
          messages: [{ role: "user", content: "Hello, are you available?" }],
          temperature: 0.1,
          max_tokens: 10,
          enable_thinking: false,
        }),
      });
      
      if (testRes.ok) {
        setConnectionStatus("success");
        setTimeout(() => setConnectionStatus(null), 3000);
      } else {
        const data = await testRes.json();
        setError(`API error: ${data.error || "Unknown error"}`);
        setConnectionStatus("error");
      }
    } catch (err) {
      setError(`Connection error: ${err.message}`);
      setConnectionStatus("error");
    }
  };

  const generateDesign = async () => {
    if (!apiKey) {
      setError("Please enter your NVIDIA API key");
      return;
    }
    if (!brief.trim()) {
      setError("Please describe your design concept");
      return;
    }

    setLoading(true);
    setError("");
    setResult("");
    setStreamingContent("");
    setIsStreaming(false);
    setPageData([]);
    setSelectedPage(0);

    try {
      const isMultiPageDesign = designType === DESIGN_TYPES.WEBSITE || 
                               designType === DESIGN_TYPES.LANDING_PAGE ||
                               designType === DESIGN_TYPES.DASHBOARD;
      
      setIsMultiPage(isMultiPageDesign);
      
      let prompt = "";
      
      if (isMultiPageDesign) {
        prompt = generateMultiPagePrompt();
      } else {
        prompt = generateSinglePagePrompt();
      }

      const requestBody = {
        apiKey,
        model,
        messages: [{ role: "user", content: prompt }],
        temperature: temperature,
        top_p: 0.95,
        max_tokens: maxTokens,
        enable_thinking: enableThinking,
        stream: useStream,
      };

      if (useStream) {
        await handleStreamingResponse(requestBody);
      } else {
        await handleRegularResponse(requestBody);
      }

    } catch (err) {
      setError(`Generation failed: ${err.message}`);
    } finally {
      setLoading(false);
      setIsStreaming(false);
    }
  };

  const generateMultiPagePrompt = () => {
    const styleDesc = designStyles[designStyle] || designStyles.futuristic;
    const industryDesc = industries[industry] || industries.tech;
    
    const pageNames = PAGE_TEMPLATES[designType] || PAGE_TEMPLATES[DESIGN_TYPES.WEBSITE];
    const actualPages = Math.min(numPages, pageNames.length);
    const selectedPages = pageNames.slice(0, actualPages);

    return `You are a senior creative director and web designer. Create a complete ${designType} design system with ${actualPages} pages for: ${brief}

    Design Style: ${styleDesc}
    Industry: ${industryDesc}

    IMPORTANT: Respond with ONLY valid JSON in this exact format:

    {
      "project_name": "Project Name",
      "design_system": {
        "primary_color": "#hex",
        "secondary_color": "#hex",
        "accent_color": "#hex",
        "background": "#hex",
        "text_color": "#hex",
        "font_pairing": "Font1 + Font2",
        "design_style": "${designStyle}",
        "vibe": "Overall design feeling description"
      },
      "pages": [
        ${selectedPages.map((page, index) => `
          {
            "page_name": "${page}",
            "page_number": ${index + 1},
            "sections": [
              {
                "section_type": "hero",
                "content": {
                  "headline": "Main headline for ${page} page",
                  "subheadline": "Supporting subheadline",
                  "cta_text": "Call to action button",
                  "cta_link": "#"
                }
              },
              {
                "section_type": "content",
                "content": {
                  "title": "Section title",
                  "description": "Section description text",
                  "features": ["Feature 1", "Feature 2", "Feature 3"]
                }
              }
            ]
          }
        `).join(",")}
      ]
    }

    Ensure the design is cohesive across all pages with a consistent visual language. Each page should have unique content that serves its purpose while maintaining the overall brand identity.`;
  };

  const generateSinglePagePrompt = () => {
    const styleDesc = designStyles[designStyle] || designStyles.futuristic;
    const industryDesc = industries[industry] || industries.tech;

    let designTypeDesc = "";
    switch(designType) {
      case DESIGN_TYPES.POSTER:
        designTypeDesc = "a professional poster design";
        break;
      case DESIGN_TYPES.IMAGE:
        designTypeDesc = "a social media image or graphic";
        break;
      case DESIGN_TYPES.WEBPAGE:
        designTypeDesc = "a single webpage";
        break;
      default:
        designTypeDesc = "a landing page";
    }

    return `You are a senior creative designer. Create ${designTypeDesc} for: ${brief}

    Design Style: ${styleDesc}
    Industry: ${industryDesc}

    IMPORTANT: Respond with ONLY valid JSON in this exact format:

    {
      "design_type": "${designType}",
      "title": "Design Title",
      "headline": "Main headline text",
      "subheadline": "Supporting subheadline text",
      "cta": "Call to action text",
      "structure": ["Section 1", "Section 2", "Section 3", "Section 4"],
      "palette": {
        "primary": "#hex",
        "secondary": "#hex",
        "accent": "#hex",
        "background": "#hex",
        "text": "#hex"
      },
      "fontPairing": "Font1 + Font2",
      "vibe": "Design feeling description",
      "elements": ["Element 1", "Element 2", "Element 3"]
    }`;
  };

  const handleRegularResponse = async (requestBody) => {
    const res = await fetch("http://localhost:3001/api/chat-completions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error || `HTTP ${res.status}`);
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content || "";
    
    // Extract JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Invalid response format from AI");
    
    const designData = JSON.parse(jsonMatch[0]);
    setResult(JSON.stringify(designData, null, 2));
    
    // Check if it's multi-page
    if (designData.pages) {
      setPageData(designData.pages);
      // Generate HTML for the first page
      const html = generateMultiPageHTML(designData, 0);
      setGeneratedHTML(html);
    } else {
      // Single page design
      const html = generateSinglePageHTML(designData);
      setGeneratedHTML(html);
    }
  };

  const handleStreamingResponse = async (requestBody) => {
    setIsStreaming(true);
    let fullContent = "";
    let buffer = "";

    try {
      const res = await fetch("http://localhost:3001/api/chat-completions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine || !trimmedLine.startsWith("data: ")) continue;
          
          const dataStr = trimmedLine.slice(6);
          if (dataStr === "[DONE]") continue;

          try {
            const parsed = JSON.parse(dataStr);
            const content = parsed.choices?.[0]?.delta?.content || "";
            
            if (content) {
              fullContent += content;
              setStreamingContent(fullContent);
              
              // Try to extract and render JSON as it comes in
              try {
                const jsonMatch = fullContent.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                  const designData = JSON.parse(jsonMatch[0]);
                  setResult(JSON.stringify(designData, null, 2));
                  
                  if (designData.pages) {
                    setPageData(designData.pages);
                    const html = generateMultiPageHTML(designData, selectedPage);
                    setGeneratedHTML(html);
                  } else {
                    const html = generateSinglePageHTML(designData);
                    setGeneratedHTML(html);
                  }
                }
              } catch (e) {
                // Partial JSON, continue streaming
              }
            }
          } catch (e) {
            // Skip invalid JSON
          }
        }
      }

      // Final parse attempt
      const finalMatch = fullContent.match(/\{[\s\S]*\}/);
      if (finalMatch) {
        try {
          const designData = JSON.parse(finalMatch[0]);
          setResult(JSON.stringify(designData, null, 2));
          
          if (designData.pages) {
            setPageData(designData.pages);
            const html = generateMultiPageHTML(designData, selectedPage);
            setGeneratedHTML(html);
          } else {
            const html = generateSinglePageHTML(designData);
            setGeneratedHTML(html);
          }
          return;
        } catch (e) {
          console.error("Final parse error:", e);
          throw new Error("Failed to parse JSON response");
        }
      } else {
        const preview = fullContent.length > 200 ? fullContent.substring(0, 200) + "..." : fullContent;
        throw new Error(`No valid JSON found in response. Received: ${preview}`);
      }

    } catch (err) {
      console.error("Streaming error:", err);
      throw new Error(`Streaming failed: ${err.message}`);
    } finally {
      setIsStreaming(false);
    }
  };

  const generateSinglePageHTML = (data) => {
    const { headline, subheadline, cta, structure, palette, vibe, elements } = data;
    
    const holographicGradients = {
      primary: `linear-gradient(135deg, ${palette.primary}, ${palette.accent})`,
      glow: `0 0 40px ${palette.primary}33, 0 0 80px ${palette.accent}22`,
    };

    const designTypeDisplay = {
      [DESIGN_TYPES.WEBPAGE]: "Webpage",
      [DESIGN_TYPES.POSTER]: "Poster",
      [DESIGN_TYPES.IMAGE]: "Image",
      [DESIGN_TYPES.LANDING_PAGE]: "Landing Page",
      [DESIGN_TYPES.DASHBOARD]: "Dashboard",
    };

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${data.title || designTypeDisplay[designType] || "Design"}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700;800;900&display=swap');
          
          * { margin: 0; padding: 0; box-sizing: border-box; }
          
          body {
            font-family: 'Inter', sans-serif;
            background: ${palette.background};
            color: ${palette.text};
            min-height: 100vh;
            overflow-x: hidden;
          }

          .holographic-bg {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: 
              radial-gradient(ellipse at 20% 50%, ${palette.primary}22 0%, transparent 50%),
              radial-gradient(ellipse at 80% 20%, ${palette.accent}22 0%, transparent 50%),
              radial-gradient(ellipse at 50% 80%, ${palette.secondary}22 0%, transparent 50%),
              ${palette.background};
            z-index: 0;
            animation: holographicShift 20s ease-in-out infinite;
          }

          @keyframes holographicShift {
            0%, 100% { transform: scale(1) rotate(0deg); }
            33% { transform: scale(1.1) rotate(2deg); }
            66% { transform: scale(0.9) rotate(-2deg); }
          }

          .grid-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background-image: 
              linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px);
            background-size: 50px 50px;
            z-index: 1;
            pointer-events: none;
          }

          .content {
            position: relative;
            z-index: 2;
            max-width: 1200px;
            margin: 0 auto;
            padding: 40px 20px;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
          }

          .holographic-card {
            background: rgba(255,255,255,0.05);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border: 1px solid rgba(255,255,255,0.1);
            border-radius: 32px;
            padding: 60px;
            width: 100%;
            position: relative;
            overflow: hidden;
            box-shadow: 
              ${holographicGradients.glow},
              inset 0 1px 0 rgba(255,255,255,0.1);
          }

          .holographic-card::before {
            content: '';
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            background: conic-gradient(
              from 0deg,
              transparent,
              ${palette.primary}33,
              transparent,
              ${palette.accent}33,
              transparent
            );
            animation: rotate 20s linear infinite;
            opacity: 0.1;
          }

          @keyframes rotate {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }

          .holographic-card > * {
            position: relative;
            z-index: 1;
          }

          .headline {
            font-size: 4.5rem;
            font-weight: 900;
            line-height: 1.1;
            margin-bottom: 24px;
            background: linear-gradient(135deg, ${palette.primary}, ${palette.accent});
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            text-shadow: 0 0 60px ${palette.primary}44;
          }

          .subheadline {
            font-size: 1.5rem;
            font-weight: 300;
            color: ${palette.text}cc;
            margin-bottom: 40px;
            max-width: 600px;
            margin-left: auto;
            margin-right: auto;
            letter-spacing: 0.5px;
          }

          .cta-button {
            display: inline-block;
            padding: 18px 48px;
            font-size: 1.1rem;
            font-weight: 700;
            color: #fff;
            background: linear-gradient(135deg, ${palette.primary}, ${palette.accent});
            border: none;
            border-radius: 60px;
            cursor: pointer;
            transition: all 0.3s ease;
            position: relative;
            overflow: hidden;
            box-shadow: 0 8px 32px ${palette.primary}44;
            letter-spacing: 1px;
            text-transform: uppercase;
          }

          .cta-button::before {
            content: '';
            position: absolute;
            top: -2px;
            left: -2px;
            right: -2px;
            bottom: -2px;
            background: conic-gradient(
              from 0deg,
              ${palette.primary},
              ${palette.accent},
              ${palette.primary}
            );
            border-radius: 62px;
            z-index: -1;
            animation: rotate 3s linear infinite;
            opacity: 0.5;
          }

          .cta-button:hover {
            transform: translateY(-3px) scale(1.02);
            box-shadow: 0 12px 48px ${palette.primary}66;
          }

          .sections-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-top: 48px;
            padding-top: 48px;
            border-top: 1px solid rgba(255,255,255,0.08);
            width: 100%;
          }

          .section-item {
            padding: 20px;
            background: rgba(255,255,255,0.03);
            border-radius: 16px;
            border: 1px solid rgba(255,255,255,0.06);
            transition: all 0.3s ease;
            text-align: center;
          }

          .section-item:hover {
            background: rgba(255,255,255,0.08);
            transform: translateY(-4px);
            border-color: ${palette.primary}44;
            box-shadow: 0 8px 32px ${palette.primary}22;
          }

          .section-number {
            display: inline-block;
            font-size: 0.8rem;
            font-weight: 700;
            color: ${palette.primary};
            background: ${palette.primary}22;
            padding: 4px 12px;
            border-radius: 20px;
            margin-bottom: 12px;
          }

          .section-name {
            font-weight: 600;
            font-size: 1.1rem;
            color: ${palette.text};
          }

          .palette-preview {
            display: flex;
            gap: 16px;
            justify-content: center;
            margin-top: 32px;
            flex-wrap: wrap;
          }

          .color-swatch {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 16px;
            background: rgba(255,255,255,0.05);
            border-radius: 12px;
            border: 1px solid rgba(255,255,255,0.06);
          }

          .color-dot {
            width: 24px;
            height: 24px;
            border-radius: 50%;
            border: 2px solid rgba(255,255,255,0.1);
          }

          .color-label {
            font-size: 0.8rem;
            font-weight: 400;
            color: ${palette.text}88;
          }

          .vibe-badge {
            display: inline-block;
            padding: 8px 24px;
            background: ${palette.accent}22;
            border: 1px solid ${palette.accent}44;
            border-radius: 60px;
            color: ${palette.accent};
            font-size: 0.9rem;
            font-weight: 600;
            margin-top: 24px;
            letter-spacing: 0.5px;
          }

          .elements-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 16px;
            margin-top: 32px;
            width: 100%;
          }

          .element-item {
            padding: 16px;
            background: rgba(255,255,255,0.03);
            border-radius: 12px;
            border: 1px solid rgba(255,255,255,0.06);
            text-align: center;
            font-size: 0.9rem;
          }

          .design-type-badge {
            display: inline-block;
            padding: 8px 24px;
            background: ${palette.primary}22;
            border: 1px solid ${palette.primary}44;
            border-radius: 60px;
            color: ${palette.primary};
            font-size: 0.8rem;
            font-weight: 600;
            margin-bottom: 24px;
            letter-spacing: 2px;
            text-transform: uppercase;
          }

          @media (max-width: 768px) {
            .holographic-card { padding: 30px 20px; }
            .headline { font-size: 2.8rem; }
            .subheadline { font-size: 1.2rem; }
            .sections-grid { grid-template-columns: 1fr 1fr; }
          }

          @media (max-width: 480px) {
            .sections-grid { grid-template-columns: 1fr; }
            .elements-grid { grid-template-columns: 1fr; }
          }
        </style>
      </head>
      <body>
        <div class="holographic-bg"></div>
        <div class="grid-overlay"></div>
        
        <div class="content">
          <div class="holographic-card">
            <div class="design-type-badge">✦ ${designTypeDisplay[designType] || "Design"}</div>
            <h1 class="headline">${headline}</h1>
            <p class="subheadline">${subheadline}</p>
            
            <button class="cta-button">${cta}</button>
            
            ${structure ? `
              <div class="sections-grid">
                ${structure.map((section, i) => `
                  <div class="section-item">
                    <div class="section-number">0${i + 1}</div>
                    <div class="section-name">${section}</div>
                  </div>
                `).join('')}
              </div>
            ` : ''}
            
            ${elements ? `
              <div class="elements-grid">
                ${elements.map((element, i) => `
                  <div class="element-item">✦ ${element}</div>
                `).join('')}
              </div>
            ` : ''}
            
            <div class="palette-preview">
              ${Object.entries(palette).map(([name, color]) => `
                <div class="color-swatch">
                  <div class="color-dot" style="background: ${color}"></div>
                  <span class="color-label">${name}</span>
                </div>
              `).join('')}
            </div>
            
            <div style="text-align: center;">
              <span class="vibe-badge">✦ ${vibe}</span>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  const generateMultiPageHTML = (data, pageIndex) => {
    const page = data.pages?.[pageIndex];
    if (!page) return "<div>No page data available</div>";

    const designSystem = data.design_system || {};
    const palette = {
      primary: designSystem.primary_color || "#22d3ee",
      secondary: designSystem.secondary_color || "#a78bfa",
      accent: designSystem.accent_color || "#ec4899",
      background: designSystem.background || "#0a0a0f",
      text: designSystem.text_color || "#ffffff",
    };

    const holographicGradients = {
      primary: `linear-gradient(135deg, ${palette.primary}, ${palette.accent})`,
      glow: `0 0 40px ${palette.primary}33, 0 0 80px ${palette.accent}22`,
    };

    const heroSection = page.sections?.find(s => s.section_type === "hero");
    const contentSections = page.sections?.filter(s => s.section_type === "content") || [];

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${page.page_name} - ${data.project_name || "Website"}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700;800;900&display=swap');
          
          * { margin: 0; padding: 0; box-sizing: border-box; }
          
          body {
            font-family: 'Inter', sans-serif;
            background: ${palette.background};
            color: ${palette.text};
            min-height: 100vh;
            overflow-x: hidden;
          }

          .holographic-bg {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: 
              radial-gradient(ellipse at 20% 50%, ${palette.primary}22 0%, transparent 50%),
              radial-gradient(ellipse at 80% 20%, ${palette.accent}22 0%, transparent 50%),
              radial-gradient(ellipse at 50% 80%, ${palette.secondary}22 0%, transparent 50%),
              ${palette.background};
            z-index: 0;
            animation: holographicShift 20s ease-in-out infinite;
          }

          @keyframes holographicShift {
            0%, 100% { transform: scale(1) rotate(0deg); }
            33% { transform: scale(1.1) rotate(2deg); }
            66% { transform: scale(0.9) rotate(-2deg); }
          }

          .grid-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background-image: 
              linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px);
            background-size: 50px 50px;
            z-index: 1;
            pointer-events: none;
          }

          .content {
            position: relative;
            z-index: 2;
            max-width: 1200px;
            margin: 0 auto;
            padding: 40px 20px;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
          }

          .holographic-card {
            background: rgba(255,255,255,0.05);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border: 1px solid rgba(255,255,255,0.1);
            border-radius: 32px;
            padding: 60px;
            width: 100%;
            position: relative;
            overflow: hidden;
            box-shadow: 
              ${holographicGradients.glow},
              inset 0 1px 0 rgba(255,255,255,0.1);
          }

          .holographic-card::before {
            content: '';
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            background: conic-gradient(
              from 0deg,
              transparent,
              ${palette.primary}33,
              transparent,
              ${palette.accent}33,
              transparent
            );
            animation: rotate 20s linear infinite;
            opacity: 0.1;
          }

          @keyframes rotate {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }

          .holographic-card > * {
            position: relative;
            z-index: 1;
          }

          .page-nav {
            display: flex;
            gap: 12px;
            flex-wrap: wrap;
            margin-bottom: 40px;
            justify-content: center;
          }

          .page-nav-btn {
            padding: 8px 20px;
            background: rgba(255,255,255,0.05);
            border: 1px solid rgba(255,255,255,0.1);
            border-radius: 30px;
            color: ${palette.text}88;
            cursor: pointer;
            transition: all 0.3s ease;
            font-size: 0.9rem;
            font-weight: 500;
          }

          .page-nav-btn.active {
            background: ${palette.primary}33;
            border-color: ${palette.primary}66;
            color: ${palette.text};
          }

          .page-nav-btn:hover {
            background: rgba(255,255,255,0.1);
            transform: translateY(-2px);
          }

          .page-title {
            font-size: 2rem;
            font-weight: 700;
            margin-bottom: 8px;
            background: linear-gradient(135deg, ${palette.primary}, ${palette.accent});
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
          }

          .page-subtitle {
            font-size: 1rem;
            font-weight: 300;
            color: ${palette.text}99;
            margin-bottom: 32px;
          }

          .headline {
            font-size: 4rem;
            font-weight: 900;
            line-height: 1.1;
            margin-bottom: 20px;
            background: linear-gradient(135deg, ${palette.primary}, ${palette.accent});
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            text-shadow: 0 0 60px ${palette.primary}44;
          }

          .subheadline {
            font-size: 1.3rem;
            font-weight: 300;
            color: ${palette.text}cc;
            margin-bottom: 32px;
            max-width: 600px;
            margin-left: auto;
            margin-right: auto;
          }

          .cta-button {
            display: inline-block;
            padding: 16px 40px;
            font-size: 1rem;
            font-weight: 700;
            color: #fff;
            background: linear-gradient(135deg, ${palette.primary}, ${palette.accent});
            border: none;
            border-radius: 60px;
            cursor: pointer;
            transition: all 0.3s ease;
            position: relative;
            overflow: hidden;
            box-shadow: 0 8px 32px ${palette.primary}44;
            letter-spacing: 1px;
            text-transform: uppercase;
          }

          .cta-button::before {
            content: '';
            position: absolute;
            top: -2px;
            left: -2px;
            right: -2px;
            bottom: -2px;
            background: conic-gradient(
              from 0deg,
              ${palette.primary},
              ${palette.accent},
              ${palette.primary}
            );
            border-radius: 62px;
            z-index: -1;
            animation: rotate 3s linear infinite;
            opacity: 0.5;
          }

          .cta-button:hover {
            transform: translateY(-3px) scale(1.02);
            box-shadow: 0 12px 48px ${palette.primary}66;
          }

          .content-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 24px;
            margin-top: 40px;
            width: 100%;
          }

          .content-card {
            padding: 24px;
            background: rgba(255,255,255,0.03);
            border-radius: 16px;
            border: 1px solid rgba(255,255,255,0.06);
            transition: all 0.3s ease;
          }

          .content-card:hover {
            background: rgba(255,255,255,0.08);
            transform: translateY(-4px);
            border-color: ${palette.primary}44;
          }

          .content-card h3 {
            font-size: 1.2rem;
            font-weight: 600;
            margin-bottom: 12px;
            color: ${palette.primary};
          }

          .content-card p {
            font-size: 0.95rem;
            color: ${palette.text}bb;
            line-height: 1.6;
          }

          .content-card ul {
            list-style: none;
            padding: 0;
            margin-top: 12px;
          }

          .content-card ul li {
            padding: 4px 0;
            color: ${palette.text}99;
            font-size: 0.9rem;
          }

          .content-card ul li::before {
            content: "✦ ";
            color: ${palette.primary};
          }

          .page-number {
            display: inline-block;
            padding: 4px 16px;
            background: ${palette.accent}22;
            border: 1px solid ${palette.accent}44;
            border-radius: 30px;
            color: ${palette.accent};
            font-size: 0.8rem;
            font-weight: 600;
            margin-bottom: 16px;
            letter-spacing: 1px;
          }

          .vibe-badge {
            display: inline-block;
            padding: 8px 24px;
            background: ${palette.accent}22;
            border: 1px solid ${palette.accent}44;
            border-radius: 60px;
            color: ${palette.accent};
            font-size: 0.9rem;
            font-weight: 600;
            margin-top: 24px;
            letter-spacing: 0.5px;
          }

          @media (max-width: 768px) {
            .holographic-card { padding: 30px 20px; }
            .headline { font-size: 2.8rem; }
            .subheadline { font-size: 1.1rem; }
            .page-title { font-size: 1.5rem; }
            .content-grid { grid-template-columns: 1fr; }
            .page-nav { gap: 8px; }
            .page-nav-btn { padding: 6px 14px; font-size: 0.8rem; }
          }
        </style>
      </head>
      <body>
        <div class="holographic-bg"></div>
        <div class="grid-overlay"></div>
        
        <div class="content">
          <div class="holographic-card">
            ${data.pages && data.pages.length > 1 ? `
              <div class="page-nav">
                ${data.pages.map((p, idx) => `
                  <button class="page-nav-btn ${idx === pageIndex ? 'active' : ''}" 
                          onclick="window.parent.postMessage({ type: 'navigate', page: ${idx} }, '*')">
                    ${p.page_name}
                  </button>
                `).join('')}
              </div>
            ` : ''}
            
            <div class="page-number">PAGE ${page.page_number || pageIndex + 1} / ${data.pages?.length || 1}</div>
            <h1 class="page-title">${page.page_name}</h1>
            <p class="page-subtitle">${designSystem.vibe || ""}</p>
            
            ${heroSection ? `
              <h1 class="headline">${heroSection.content?.headline || "Welcome"}</h1>
              <p class="subheadline">${heroSection.content?.subheadline || ""}</p>
              ${heroSection.content?.cta_text ? `
                <button class="cta-button">${heroSection.content.cta_text}</button>
              ` : ''}
            ` : ''}
            
            ${contentSections.length > 0 ? `
              <div class="content-grid">
                ${contentSections.map((section, idx) => `
                  <div class="content-card">
                    <h3>${section.content?.title || `Section ${idx + 1}`}</h3>
                    <p>${section.content?.description || ""}</p>
                    ${section.content?.features ? `
                      <ul>
                        ${section.content.features.map(f => `<li>${f}</li>`).join('')}
                      </ul>
                    ` : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}
            
            <div style="text-align: center; width: 100%;">
              <span class="vibe-badge">✦ ${designSystem.vibe || "Holographic Design"}</span>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  // ============= EXPORT FUNCTIONS =============

  // 1. Export as HTML
  const exportHTML = () => {
    if (!generatedHTML) {
      setError("No design to export");
      return;
    }

    try {
      setExporting(true);
      // Get the current design data
      const designData = JSON.parse(result);
      let htmlContent = '';
      
      if (designData.pages) {
        // Multi-page - export all pages
        const allPagesHTML = designData.pages.map((page, idx) => {
          return generateMultiPageHTML(designData, idx);
        }).join('\n<!-- PAGE BREAK -->\n');
        
        htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${designData.project_name || "Website"} - All Pages</title>
  <style>
    /* Page break for printing */
    .page-break {
      page-break-after: always;
      border-bottom: 2px dashed rgba(255,255,255,0.1);
      padding-bottom: 40px;
      margin-bottom: 40px;
    }
    
    .page-label {
      text-align: center;
      color: #ffffff;
      font-family: 'Inter', sans-serif;
      padding: 20px;
      background: rgba(0,0,0,0.8);
      margin: 0;
    }
    
    .page-label h2 {
      margin: 0;
      font-size: 1.5rem;
      background: linear-gradient(135deg, #22d3ee, #a78bfa);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    
    .page-label p {
      margin: 5px 0 0 0;
      color: rgba(255,255,255,0.5);
      font-size: 0.9rem;
    }
  </style>
</head>
<body style="margin:0;padding:20px;background:#0a0a0f;">
  ${designData.pages.map((page, idx) => `
    <div class="page-label">
      <h2>${page.page_name}</h2>
      <p>Page ${idx + 1} of ${designData.pages.length}</p>
    </div>
    <div class="${idx < designData.pages.length - 1 ? 'page-break' : ''}">
      ${allPagesHTML.split('<!-- PAGE BREAK -->')[idx] || ''}
    </div>
  `).join('')}
</body>
</html>`;
      } else {
        // Single page
        htmlContent = generatedHTML;
      }

      // Create download
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${designData.project_name || 'design'}-all-pages.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      setExporting(false);
    } catch (err) {
      console.error('HTML export error:', err);
      setError(`HTML export failed: ${err.message}`);
      setExporting(false);
    }
  };

  // 2. Export as PDF with all pages
  const exportPDF = async () => {
    if (!resultRef.current) {
      setError("No design to export");
      return;
    }
    
    try {
      setExporting(true);
      setError("");
      
      const designData = JSON.parse(result);
      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      
      if (designData.pages) {
        // Multi-page - export all pages
        for (let i = 0; i < designData.pages.length; i++) {
          // Generate HTML for this page
          const pageHTML = generateMultiPageHTML(designData, i);
          
          // Create a temporary container
          const tempContainer = document.createElement('div');
          tempContainer.innerHTML = pageHTML;
          tempContainer.style.position = 'absolute';
          tempContainer.style.left = '-9999px';
          tempContainer.style.top = '0';
          tempContainer.style.width = '1200px';
          tempContainer.style.background = '#000000';
          tempContainer.style.zIndex = '9999';
          document.body.appendChild(tempContainer);

          await new Promise(resolve => setTimeout(resolve, 500));

          // Convert to canvas
          const canvas = await html2canvas(tempContainer, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#000000',
            logging: false,
            width: 1200,
            height: Math.min(tempContainer.scrollHeight, 2000),
            onclone: (clonedDoc) => {
              const allElements = clonedDoc.querySelectorAll('*');
              allElements.forEach(el => {
                const bg = el.style.background || el.style.backgroundColor;
                if (bg && (bg.includes('oklab') || bg.includes('oklch'))) {
                  el.style.background = '#000000';
                  el.style.backgroundColor = '#000000';
                }
                const color = el.style.color;
                if (color && (color.includes('oklab') || color.includes('oklch'))) {
                  el.style.color = '#ffffff';
                }
              });
              const styleElements = clonedDoc.querySelectorAll('style');
              styleElements.forEach(styleEl => {
                let css = styleEl.textContent;
                css = css.replace(/oklab\([^)]*\)/g, '#000000');
                css = css.replace(/oklch\([^)]*\)/g, '#000000');
                styleEl.textContent = css;
              });
            }
          });

          document.body.removeChild(tempContainer);

          // Add to PDF
          const imgData = canvas.toDataURL("image/png");
          const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
          
          if (i > 0) {
            pdf.addPage();
          }
          
          pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, Math.min(pdfHeight, 297));
        }
      } else {
        // Single page
        const iframe = resultRef.current.querySelector('iframe');
        if (!iframe) {
          setError("No design preview found to export");
          setExporting(false);
          return;
        }

        await new Promise(resolve => setTimeout(resolve, 1500));

        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        if (!iframeDoc || !iframeDoc.documentElement) {
          setError("Unable to access design content");
          setExporting(false);
          return;
        }

        const tempContainer = document.createElement('div');
        tempContainer.innerHTML = iframeDoc.documentElement.outerHTML;
        tempContainer.style.position = 'absolute';
        tempContainer.style.left = '-9999px';
        tempContainer.style.top = '0';
        tempContainer.style.width = '1200px';
        tempContainer.style.background = '#000000';
        tempContainer.style.zIndex = '9999';
        document.body.appendChild(tempContainer);

        await new Promise(resolve => setTimeout(resolve, 500));

        const canvas = await html2canvas(tempContainer, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#000000',
          logging: false,
          width: 1200,
          height: Math.min(tempContainer.scrollHeight, 2000),
          onclone: (clonedDoc) => {
            const allElements = clonedDoc.querySelectorAll('*');
            allElements.forEach(el => {
              const bg = el.style.background || el.style.backgroundColor;
              if (bg && (bg.includes('oklab') || bg.includes('oklch'))) {
                el.style.background = '#000000';
                el.style.backgroundColor = '#000000';
              }
              const color = el.style.color;
              if (color && (color.includes('oklab') || color.includes('oklch'))) {
                el.style.color = '#ffffff';
              }
            });
            const styleElements = clonedDoc.querySelectorAll('style');
            styleElements.forEach(styleEl => {
              let css = styleEl.textContent;
              css = css.replace(/oklab\([^)]*\)/g, '#000000');
              css = css.replace(/oklch\([^)]*\)/g, '#000000');
              styleEl.textContent = css;
            });
          }
        });

        document.body.removeChild(tempContainer);

        const imgData = canvas.toDataURL("image/png");
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, Math.min(pdfHeight, 297));
      }

      const fileName = designData.project_name || 'design';
      pdf.save(`${fileName}-all-pages.pdf`);
      
      setExporting(false);
    } catch (err) {
      console.error('Export error:', err);
      setError(`Export failed: ${err.message}. Try taking a screenshot instead.`);
      setExporting(false);
    }
  };

  // 3. Export as JPG/Image
  const exportJPG = async () => {
    if (!resultRef.current) {
      setError("No design to export");
      return;
    }
    
    try {
      setExporting(true);
      setError("");
      
      const designData = JSON.parse(result);
      
      if (designData.pages) {
        // Multi-page - export each page as separate image
        for (let i = 0; i < designData.pages.length; i++) {
          const pageHTML = generateMultiPageHTML(designData, i);
          
          const tempContainer = document.createElement('div');
          tempContainer.innerHTML = pageHTML;
          tempContainer.style.position = 'absolute';
          tempContainer.style.left = '-9999px';
          tempContainer.style.top = '0';
          tempContainer.style.width = '1200px';
          tempContainer.style.background = '#000000';
          tempContainer.style.zIndex = '9999';
          document.body.appendChild(tempContainer);

          await new Promise(resolve => setTimeout(resolve, 500));

          const canvas = await html2canvas(tempContainer, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#000000',
            logging: false,
            width: 1200,
            height: Math.min(tempContainer.scrollHeight, 2000),
            onclone: (clonedDoc) => {
              const allElements = clonedDoc.querySelectorAll('*');
              allElements.forEach(el => {
                const bg = el.style.background || el.style.backgroundColor;
                if (bg && (bg.includes('oklab') || bg.includes('oklch'))) {
                  el.style.background = '#000000';
                  el.style.backgroundColor = '#000000';
                }
                const color = el.style.color;
                if (color && (color.includes('oklab') || color.includes('oklch'))) {
                  el.style.color = '#ffffff';
                }
              });
              const styleElements = clonedDoc.querySelectorAll('style');
              styleElements.forEach(styleEl => {
                let css = styleEl.textContent;
                css = css.replace(/oklab\([^)]*\)/g, '#000000');
                css = css.replace(/oklch\([^)]*\)/g, '#000000');
                styleEl.textContent = css;
              });
            }
          });

          document.body.removeChild(tempContainer);

          // Download JPG
          const link = document.createElement('a');
          link.download = `${designData.project_name || 'design'}-page-${i + 1}.jpg`;
          link.href = canvas.toDataURL('image/jpeg', 0.95);
          link.click();
          
          // Small delay between downloads
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      } else {
        // Single page
        const iframe = resultRef.current.querySelector('iframe');
        if (!iframe) {
          setError("No design preview found to export");
          setExporting(false);
          return;
        }

        await new Promise(resolve => setTimeout(resolve, 1500));

        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        if (!iframeDoc || !iframeDoc.documentElement) {
          setError("Unable to access design content");
          setExporting(false);
          return;
        }

        const tempContainer = document.createElement('div');
        tempContainer.innerHTML = iframeDoc.documentElement.outerHTML;
        tempContainer.style.position = 'absolute';
        tempContainer.style.left = '-9999px';
        tempContainer.style.top = '0';
        tempContainer.style.width = '1200px';
        tempContainer.style.background = '#000000';
        tempContainer.style.zIndex = '9999';
        document.body.appendChild(tempContainer);

        await new Promise(resolve => setTimeout(resolve, 500));

        const canvas = await html2canvas(tempContainer, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#000000',
          logging: false,
          width: 1200,
          height: Math.min(tempContainer.scrollHeight, 2000),
          onclone: (clonedDoc) => {
            const allElements = clonedDoc.querySelectorAll('*');
            allElements.forEach(el => {
              const bg = el.style.background || el.style.backgroundColor;
              if (bg && (bg.includes('oklab') || bg.includes('oklch'))) {
                el.style.background = '#000000';
                el.style.backgroundColor = '#000000';
              }
              const color = el.style.color;
              if (color && (color.includes('oklab') || color.includes('oklch'))) {
                el.style.color = '#ffffff';
              }
            });
            const styleElements = clonedDoc.querySelectorAll('style');
            styleElements.forEach(styleEl => {
              let css = styleEl.textContent;
              css = css.replace(/oklab\([^)]*\)/g, '#000000');
              css = css.replace(/oklch\([^)]*\)/g, '#000000');
              styleEl.textContent = css;
            });
          }
        });

        document.body.removeChild(tempContainer);

        const link = document.createElement('a');
        link.download = `${designData.title || 'design'}.jpg`;
        link.href = canvas.toDataURL('image/jpeg', 0.95);
        link.click();
      }
      
      setExporting(false);
    } catch (err) {
      console.error('JPG export error:', err);
      setError(`JPG export failed: ${err.message}`);
      setExporting(false);
    }
  };

  // 4. Export as PNG
  const exportPNG = async () => {
    if (!resultRef.current) {
      setError("No design to export");
      return;
    }
    
    try {
      setExporting(true);
      setError("");
      
      const designData = JSON.parse(result);
      
      if (designData.pages) {
        // Multi-page - export each page as separate PNG
        for (let i = 0; i < designData.pages.length; i++) {
          const pageHTML = generateMultiPageHTML(designData, i);
          
          const tempContainer = document.createElement('div');
          tempContainer.innerHTML = pageHTML;
          tempContainer.style.position = 'absolute';
          tempContainer.style.left = '-9999px';
          tempContainer.style.top = '0';
          tempContainer.style.width = '1200px';
          tempContainer.style.background = '#000000';
          tempContainer.style.zIndex = '9999';
          document.body.appendChild(tempContainer);

          await new Promise(resolve => setTimeout(resolve, 500));

          const canvas = await html2canvas(tempContainer, {
            scale: 2,
            useCORS: true,
            backgroundColor: '#000000',
            logging: false,
            width: 1200,
            height: Math.min(tempContainer.scrollHeight, 2000),
            onclone: (clonedDoc) => {
              const allElements = clonedDoc.querySelectorAll('*');
              allElements.forEach(el => {
                const bg = el.style.background || el.style.backgroundColor;
                if (bg && (bg.includes('oklab') || bg.includes('oklch'))) {
                  el.style.background = '#000000';
                  el.style.backgroundColor = '#000000';
                }
                const color = el.style.color;
                if (color && (color.includes('oklab') || color.includes('oklch'))) {
                  el.style.color = '#ffffff';
                }
              });
              const styleElements = clonedDoc.querySelectorAll('style');
              styleElements.forEach(styleEl => {
                let css = styleEl.textContent;
                css = css.replace(/oklab\([^)]*\)/g, '#000000');
                css = css.replace(/oklch\([^)]*\)/g, '#000000');
                styleEl.textContent = css;
              });
            }
          });

          document.body.removeChild(tempContainer);

          const link = document.createElement('a');
          link.download = `${designData.project_name || 'design'}-page-${i + 1}.png`;
          link.href = canvas.toDataURL('image/png');
          link.click();
          
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      } else {
        // Single page
        const iframe = resultRef.current.querySelector('iframe');
        if (!iframe) {
          setError("No design preview found to export");
          setExporting(false);
          return;
        }

        await new Promise(resolve => setTimeout(resolve, 1500));

        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        if (!iframeDoc || !iframeDoc.documentElement) {
          setError("Unable to access design content");
          setExporting(false);
          return;
        }

        const tempContainer = document.createElement('div');
        tempContainer.innerHTML = iframeDoc.documentElement.outerHTML;
        tempContainer.style.position = 'absolute';
        tempContainer.style.left = '-9999px';
        tempContainer.style.top = '0';
        tempContainer.style.width = '1200px';
        tempContainer.style.background = '#000000';
        tempContainer.style.zIndex = '9999';
        document.body.appendChild(tempContainer);

        await new Promise(resolve => setTimeout(resolve, 500));

        const canvas = await html2canvas(tempContainer, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#000000',
          logging: false,
          width: 1200,
          height: Math.min(tempContainer.scrollHeight, 2000),
          onclone: (clonedDoc) => {
            const allElements = clonedDoc.querySelectorAll('*');
            allElements.forEach(el => {
              const bg = el.style.background || el.style.backgroundColor;
              if (bg && (bg.includes('oklab') || bg.includes('oklch'))) {
                el.style.background = '#000000';
                el.style.backgroundColor = '#000000';
              }
              const color = el.style.color;
              if (color && (color.includes('oklab') || color.includes('oklch'))) {
                el.style.color = '#ffffff';
              }
            });
            const styleElements = clonedDoc.querySelectorAll('style');
            styleElements.forEach(styleEl => {
              let css = styleEl.textContent;
              css = css.replace(/oklab\([^)]*\)/g, '#000000');
              css = css.replace(/oklch\([^)]*\)/g, '#000000');
              styleEl.textContent = css;
            });
          }
        });

        document.body.removeChild(tempContainer);

        const link = document.createElement('a');
        link.download = `${designData.title || 'design'}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      }
      
      setExporting(false);
    } catch (err) {
      console.error('PNG export error:', err);
      setError(`PNG export failed: ${err.message}`);
      setExporting(false);
    }
  };

  // ============= END EXPORT FUNCTIONS =============

  const copyResult = () => {
    if (result) {
      navigator.clipboard.writeText(result);
    }
  };

  const handlePageNavigation = (index) => {
    setSelectedPage(index);
    if (pageData.length > 0) {
      const designData = JSON.parse(result);
      const html = generateMultiPageHTML(designData, index);
      setGeneratedHTML(html);
    }
  };

  // Listen for page navigation from iframe
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.data?.type === 'navigate' && event.data?.page !== undefined) {
        handlePageNavigation(event.data.page);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [result, pageData]);

  return (
    <div className="min-h-screen bg-black text-white font-['Inter'] relative overflow-hidden">
      {/* Holographic Background Canvas */}
      <canvas
        ref={canvasRef}
        className="fixed top-0 left-0 w-full h-full pointer-events-none z-0"
      />
      
      {/* Holographic Grid Overlay */}
      <div className="fixed inset-0 pointer-events-none z-1">
        <div className="absolute inset-0" style={{
          backgroundImage: `
            linear-gradient(rgba(0, 255, 255, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(0, 255, 255, 0.03) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px',
        }} />
      </div>

      {/* Main Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 py-8 min-h-screen bg-black">
        {/* Header */}
        <div className="text-center mb-12" style={{
          transform: `perspective(1000px) rotateX(${mousePosition.y * 2}deg) rotateY(${mousePosition.x * 2}deg)`,
          transition: 'transform 0.1s ease-out',
        }}>
          <h1 className="text-5xl md:text-7xl font-black mb-4 tracking-tight text-white">
            <span className="bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Ashwik's
            </span>
            <span className="text-white"> Studio</span>
          </h1>
          <div className="inline-block px-4 py-2 rounded-full bg-black/80 backdrop-blur-sm border border-white/20 text-cyan-300 text-sm font-medium tracking-wider">
            ✦ AI-POWERED DESIGN STUDIO ✦
          </div>
        </div>

        {/* Design Controls */}
        <div className="relative group mb-8">
          <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500/20 via-purple-500/20 to-pink-500/20 rounded-3xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          
          <div className="relative bg-black border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl">
            <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-transparent to-purple-500/5 rounded-3xl pointer-events-none" />
            
            <div className="relative z-10">
              {/* Row 1: Design Type & Pages */}
              <div className="grid md:grid-cols-4 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-white mb-2 tracking-wider">
                    Design Type
                  </label>
                  <select
                    value={designType}
                    onChange={(e) => {
                      setDesignType(e.target.value);
                      const isMulti = e.target.value === DESIGN_TYPES.WEBSITE || 
                                     e.target.value === DESIGN_TYPES.LANDING_PAGE ||
                                     e.target.value === DESIGN_TYPES.DASHBOARD;
                      setIsMultiPage(isMulti);
                      if (isMulti) {
                        const pages = PAGE_TEMPLATES[e.target.value] || PAGE_TEMPLATES[DESIGN_TYPES.WEBSITE];
                        setNumPages(Math.min(numPages, pages.length));
                      }
                    }}
                    className="w-full bg-black border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all"
                  >
                    <option value={DESIGN_TYPES.WEBSITE}>🌐 Full Website (5-6 pages)</option>
                    <option value={DESIGN_TYPES.LANDING_PAGE}>📄 Landing Page</option>
                    <option value={DESIGN_TYPES.WEBPAGE}>📋 Single Webpage</option>
                    <option value={DESIGN_TYPES.DASHBOARD}>📊 Dashboard</option>
                    <option value={DESIGN_TYPES.POSTER}>🎨 Poster</option>
                    <option value={DESIGN_TYPES.IMAGE}>🖼️ Social Media Image</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white mb-2 tracking-wider">
                    Pages ({numPages})
                  </label>
                  <input
                    type="range"
                    min="2"
                    max="6"
                    value={numPages}
                    onChange={(e) => setNumPages(parseInt(e.target.value))}
                    className="w-full accent-cyan-400"
                    disabled={![DESIGN_TYPES.WEBSITE, DESIGN_TYPES.LANDING_PAGE, DESIGN_TYPES.DASHBOARD].includes(designType)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-white mb-2 tracking-wider">
                    Design Style
                  </label>
                  <select
                    value={designStyle}
                    onChange={(e) => setDesignStyle(e.target.value)}
                    className="w-full bg-black border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all"
                  >
                    {Object.entries(designStyles).map(([key]) => (
                      <option key={key} value={key}>{key.charAt(0).toUpperCase() + key.slice(1)}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-white mb-2 tracking-wider">
                    Industry
                  </label>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full bg-black border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all"
                  >
                    {Object.entries(industries).map(([key, value]) => (
                      <option key={key} value={key}>{value}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 2: API Key & Brief */}
              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-white mb-2 tracking-wider">
                      NVIDIA API Key
                    </label>
                    <div className="flex gap-3">
                      <input
                        type="password"
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder="nvapi-..."
                        className="flex-1 bg-black border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all"
                      />
                      <button
                        onClick={testConnection}
                        className="px-4 py-3 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/30 rounded-xl text-cyan-300 font-medium transition-all whitespace-nowrap"
                      >
                        {connectionStatus === "checking" ? "..." : "Test"}
                      </button>
                    </div>
                    {connectionStatus === "success" && (
                      <p className="text-green-400 text-sm">✓ Connected successfully</p>
                    )}
                    {connectionStatus === "error" && (
                      <p className="text-red-400 text-sm">✗ Connection failed</p>
                    )}
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-white mb-2 tracking-wider">
                      Model
                    </label>
                    <select
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      className="w-full bg-black border border-white/20 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all"
                    >
                      <option value="nvidia/nemotron-3-super-120b-a12b">Nemotron 3 Super 120B</option>
                      <option value="nvidia/nemotron-4-340b-instruct">Nemotron 4 340B Instruct</option>
                      <option value="nvidia/nemotron-4-340b-base">Nemotron 4 340B Base</option>
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-white mb-2 tracking-wider">
                    Design Brief / Concept
                  </label>
                  <textarea
                    value={brief}
                    onChange={(e) => setBrief(e.target.value)}
                    placeholder="Describe what you want to design: website, webpage, poster, image, dashboard, or landing page. Include details about the brand, audience, and goals..."
                    className="w-full bg-black border border-white/20 rounded-xl px-4 py-3 text-white placeholder-white/30 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all resize-none h-32 md:h-[88px]"
                  />
                </div>
              </div>

              {/* Row 3: Advanced Settings */}
              <div className="grid md:grid-cols-5 gap-3 mb-4">
                <div>
                  <label className="block text-sm font-medium text-white mb-1 tracking-wider">
                    Temp: {temperature}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="0.1"
                    value={temperature}
                    onChange={(e) => setTemperature(parseFloat(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-white mb-1 tracking-wider">
                    Tokens: {maxTokens}
                  </label>
                  <input
                    type="range"
                    min="256"
                    max="32768"
                    step="256"
                    value={maxTokens}
                    onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                </div>
                <div className="flex items-center">
                  <label className="flex items-center gap-2 text-sm font-medium text-white tracking-wider cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enableThinking}
                      onChange={(e) => setEnableThinking(e.target.checked)}
                      className="w-4 h-4 accent-cyan-400"
                    />
                    Thinking
                  </label>
                </div>
                <div className="flex items-center">
                  <label className="flex items-center gap-2 text-sm font-medium text-white tracking-wider cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useStream}
                      onChange={(e) => setUseStream(e.target.checked)}
                      className="w-4 h-4 accent-cyan-400"
                    />
                    Stream
                  </label>
                </div>
                <div className="flex items-center">
                  <label className="flex items-center gap-2 text-sm font-medium text-white tracking-wider cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isMultiPage}
                      onChange={(e) => {
                        setIsMultiPage(e.target.checked);
                        if (e.target.checked && designType === DESIGN_TYPES.WEBPAGE) {
                          setDesignType(DESIGN_TYPES.WEBSITE);
                        }
                      }}
                      className="w-4 h-4 accent-cyan-400"
                    />
                    Multi-Page
                  </label>
                </div>
              </div>
              
              {/* Generate Button */}
              <button
                onClick={generateDesign}
                disabled={loading}
                className="w-full relative overflow-hidden group/btn bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 rounded-xl px-8 py-4 font-bold text-white transition-all hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="absolute inset-0 bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 opacity-0 group-hover/btn:opacity-100 transition-opacity" />
                <span className="absolute -inset-1 bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 blur-xl opacity-0 group-hover/btn:opacity-50 transition-opacity" />
                <span className="relative flex items-center justify-center gap-3">
                  {loading ? (
                    <>
                      <span className="animate-spin">✦</span>
                      {isStreaming ? 'Streaming...' : 'Generating...'}
                    </>
                  ) : (
                    <>
                      <span>✦</span>
                      Generate Design
                      <span>✦</span>
                    </>
                  )}
                </span>
              </button>
              
              {error && (
                <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-300 text-sm">
                  {error}
                </div>
              )}

              {isStreaming && streamingContent && (
                <div className="mt-4 p-4 bg-cyan-500/10 border border-cyan-400/20 rounded-xl max-h-32 overflow-y-auto">
                  <p className="text-cyan-300 text-sm font-medium mb-2">✦ Streaming:</p>
                  <pre className="text-xs text-white/80 whitespace-pre-wrap">{streamingContent.slice(0, 500)}...</pre>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Results */}
        {result && (
          <div className="mt-8">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <div className="flex gap-4 flex-wrap">
                <button
                  onClick={() => setActiveTab("design")}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    activeTab === "design"
                      ? "bg-cyan-500/20 border border-cyan-400/30 text-cyan-300"
                      : "bg-black/80 border border-white/10 text-white/60 hover:text-white"
                  }`}
                >
                  Design Preview
                </button>
                <button
                  onClick={() => setActiveTab("json")}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    activeTab === "json"
                      ? "bg-cyan-500/20 border border-cyan-400/30 text-cyan-300"
                      : "bg-black/80 border border-white/10 text-white/60 hover:text-white"
                  }`}
                >
                  JSON Data
                </button>
                {pageData.length > 0 && (
                  <button
                    onClick={() => setActiveTab("pages")}
                    className={`px-4 py-2 rounded-lg font-medium transition-all ${
                      activeTab === "pages"
                        ? "bg-cyan-500/20 border border-cyan-400/30 text-cyan-300"
                        : "bg-black/80 border border-white/10 text-white/60 hover:text-white"
                    }`}
                  >
                    Pages ({pageData.length})
                  </button>
                )}
              </div>
              <div className="flex gap-2 flex-wrap">
                {/* Export Dropdown */}
                <div className="relative group/export">
                  <button
                    disabled={exporting}
                    className="px-4 py-2 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/30 rounded-lg text-purple-300 font-medium transition-all text-sm flex items-center gap-2"
                  >
                    {exporting ? '⏳ Exporting...' : '📤 Export'}
                    <span className="text-xs">▼</span>
                  </button>
                  <div className="absolute right-0 mt-2 w-48 bg-black border border-white/10 rounded-xl shadow-2xl overflow-hidden opacity-0 invisible group-hover/export:opacity-100 group-hover/export:visible transition-all duration-200 z-50">
                    <button
                      onClick={exportHTML}
                      className="w-full px-4 py-2 text-left hover:bg-white/5 text-white/80 hover:text-white transition-colors text-sm flex items-center gap-2"
                    >
                      <span>📄</span> HTML (All Pages)
                    </button>
                    <button
                      onClick={exportPDF}
                      className="w-full px-4 py-2 text-left hover:bg-white/5 text-white/80 hover:text-white transition-colors text-sm flex items-center gap-2"
                    >
                      <span>📕</span> PDF (All Pages)
                    </button>
                    <button
                      onClick={exportPNG}
                      className="w-full px-4 py-2 text-left hover:bg-white/5 text-white/80 hover:text-white transition-colors text-sm flex items-center gap-2"
                    >
                      <span>🖼️</span> PNG (All Pages)
                    </button>
                    <button
                      onClick={exportJPG}
                      className="w-full px-4 py-2 text-left hover:bg-white/5 text-white/80 hover:text-white transition-colors text-sm flex items-center gap-2 border-t border-white/5"
                    >
                      <span>🖼️</span> JPG (All Pages)
                    </button>
                  </div>
                </div>
                <button
                  onClick={copyResult}
                  className="px-4 py-2 bg-black/80 hover:bg-black border border-white/10 rounded-lg text-white/70 hover:text-white transition-all text-sm"
                >
                  Copy JSON
                </button>
              </div>
            </div>
            
            <div className="bg-black border border-white/10 rounded-2xl overflow-hidden">
              {activeTab === "design" ? (
                <div className="p-2">
                  <div ref={resultRef}>
                    <iframe
                      srcDoc={generatedHTML}
                      className="w-full h-[600px] rounded-xl border border-white/5"
                      title="Design Preview"
                      sandbox="allow-scripts allow-same-origin"
                    />
                  </div>
                </div>
              ) : activeTab === "pages" && pageData.length > 0 ? (
                <div className="p-6 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {pageData.map((page, idx) => (
                    <div 
                      key={idx}
                      className="p-4 bg-black/80 border border-white/10 rounded-xl hover:border-cyan-400/50 transition-all cursor-pointer"
                      onClick={() => {
                        setSelectedPage(idx);
                        const designData = JSON.parse(result);
                        const html = generateMultiPageHTML(designData, idx);
                        setGeneratedHTML(html);
                        setActiveTab("design");
                      }}
                    >
                      <div className="text-cyan-300 text-sm font-medium mb-2">Page {idx + 1}</div>
                      <div className="text-white font-semibold">{page.page_name}</div>
                      <div className="text-white/50 text-sm mt-1">{page.sections?.length || 0} sections</div>
                    </div>
                  ))}
                </div>
              ) : (
                <pre className="p-6 text-sm text-cyan-300 overflow-auto max-h-[600px] whitespace-pre-wrap">
                  {result}
                </pre>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;