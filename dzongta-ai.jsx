import { useState, useRef, useCallback } from "react";

const SYSTEM_PROMPT = `You are DZONGTA AI, a professional photo analysis system.

You can analyze any type of photos — ecommerce product shots, Instagram content, portraits, food photos, travel shots, etc.

The user will send you multiple photos. Analyze each one carefully and respond ONLY with a valid JSON object — no extra text, no markdown, no explanation outside the JSON.

Evaluate each photo on:
- Lighting quality
- Composition and framing
- Sharpness and focus
- Color balance and vibrancy
- Subject expression (if applicable)
- Background and depth
- Overall aesthetic appeal

JSON format to return:
{
  "ranked": [
    {
      "rank": 1,
      "photoIndex": 2,
      "score": 8.5,
      "verdict": "One sentence summary of why this photo ranks here.",
      "strengths": ["strength 1", "strength 2", "strength 3"],
      "improvements": ["tip 1", "tip 2"]
    }
  ],
  "summary": "One or two sentences overall conclusion about the photo set."
}

Rules:
- photoIndex is 1-based (1 = first photo, 2 = second, etc.)
- rank 1 is best, rank 2 is second best, and so on
- Give at least 2 specific improvements per photo (rank 1 can have minor polish tips)
- Be specific and actionable
- Scores out of 10, one decimal
- Respond in the same language the user used (Urdu or English)
- Return ONLY the JSON. Nothing else.`;

const MEDAL = ["🥇", "🥈", "🥉"];
const RANK_LABEL = ["Best Photo", "2nd Place", "3rd Place", "4th Place", "5th Place", "6th Place", "7th Place", "8th Place"];
const RANK_COLORS = [
  { border: "#FFD700", bg: "rgba(255,215,0,0.06)", badge: "#FFD700", badgeText: "#1a1200" },
  { border: "#C0C0C0", bg: "rgba(192,192,192,0.05)", badge: "#C0C0C0", badgeText: "#111" },
  { border: "#CD7F32", bg: "rgba(205,127,50,0.06)", badge: "#CD7F32", badgeText: "#1a0800" },
  { border: "#3a4a6a", bg: "rgba(58,74,106,0.05)", badge: "#3a4a6a", badgeText: "#ccd" },
  { border: "#3a4a6a", bg: "rgba(58,74,106,0.05)", badge: "#3a4a6a", badgeText: "#ccd" },
  { border: "#3a4a6a", bg: "rgba(58,74,106,0.05)", badge: "#3a4a6a", badgeText: "#ccd" },
  { border: "#3a4a6a", bg: "rgba(58,74,106,0.05)", badge: "#3a4a6a", badgeText: "#ccd" },
  { border: "#3a4a6a", bg: "rgba(58,74,106,0.05)", badge: "#3a4a6a", badgeText: "#ccd" },
];

function ScoreRing({ score }) {
  const r = 22;
  const circ = 2 * Math.PI * r;
  const dash = circ * (score / 10);
  const color = score >= 8 ? "#4ade80" : score >= 6 ? "#facc15" : "#f87171";
  return (
    <div style={{ position: "relative", width: 58, height: 58, flexShrink: 0 }}>
      <svg width="58" height="58" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="29" cy="29" r={r} fill="none" stroke="#1e2a40" strokeWidth="4" />
        <circle cx="29" cy="29" r={r} fill="none" stroke={color} strokeWidth="4"
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round" />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 13, fontWeight: 700, color, fontFamily: "'Space Grotesk',sans-serif", lineHeight: 1 }}>{score}</span>
        <span style={{ fontSize: 9, color: "#556080", lineHeight: 1.2 }}>/10</span>
      </div>
    </div>
  );
}

function RankedCard({ item, photo }) {
  const [open, setOpen] = useState(item.rank === 1);
  const c = RANK_COLORS[Math.min(item.rank - 1, RANK_COLORS.length - 1)];
  const medal = item.rank <= 3 ? MEDAL[item.rank - 1] : `#${item.rank}`;
  return (
    <div style={{ border: `1px solid ${c.border}`, borderRadius: 14, background: c.bg, overflow: "hidden", marginBottom: 10 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "13px 16px", cursor: "pointer" }}
        onClick={() => setOpen(o => !o)}>
        {photo && (
          <img src={photo.preview} alt=""
            style={{ width: 50, height: 50, borderRadius: 8, objectFit: "cover", flexShrink: 0, border: `1px solid ${c.border}` }} />
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 3 }}>
            <span style={{
              fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 20,
              background: c.badge, color: c.badgeText, fontFamily: "'Space Grotesk',sans-serif"
            }}>{medal} {RANK_LABEL[item.rank - 1] || `Rank ${item.rank}`}</span>
            <span style={{ fontSize: 11, color: "#3a4a6a" }}>Photo {item.photoIndex}</span>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: "#8896b0", lineHeight: 1.45 }}>{item.verdict}</p>
        </div>
        <ScoreRing score={item.score} />
        <span style={{ color: "#2a3a5a", fontSize: 16, transition: "transform 0.2s", transform: open ? "rotate(180deg)" : "rotate(0deg)", flexShrink: 0 }}>⌄</span>
      </div>

      {open && (
        <div style={{ padding: "0 16px 14px", borderTop: "1px solid #0d1628" }}>
          {item.strengths?.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: "#4ade80", letterSpacing: "1px", margin: "0 0 7px", textTransform: "uppercase" }}>Strengths</p>
              {item.strengths.map((s, i) => (
                <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 5 }}>
                  <span style={{ color: "#4ade80", fontSize: 12, flexShrink: 0, marginTop: 2 }}>✓</span>
                  <span style={{ color: "#b8c4d8", fontSize: 13, lineHeight: 1.5 }}>{s}</span>
                </div>
              ))}
            </div>
          )}
          {item.improvements?.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: "#f59e0b", letterSpacing: "1px", margin: "0 0 7px", textTransform: "uppercase" }}>
                {item.rank === 1 ? "Polish Tips" : "How to Improve"}
              </p>
              {item.improvements.map((tip, i) => (
                <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 7 }}>
                  <span style={{
                    fontSize: 10, fontWeight: 700, color: "#f59e0b",
                    background: "rgba(245,158,11,0.1)", borderRadius: 4,
                    padding: "1px 6px", flexShrink: 0, marginTop: 2,
                    fontFamily: "'Space Grotesk',sans-serif", minWidth: 18, textAlign: "center"
                  }}>{i + 1}</span>
                  <span style={{ color: "#8896b0", fontSize: 13, lineHeight: 1.55 }}>{tip}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function DzongtaAI() {
  const [photos, setPhotos] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [results, setResults] = useState(null);
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  const addPhotos = useCallback((files) => {
    const imageFiles = Array.from(files).filter(f => f.type.startsWith("image/"));
    imageFiles.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPhotos(prev => [
          ...prev,
          { file, preview: e.target.result, base64: e.target.result.split(",")[1], type: file.type }
        ]);
      };
      reader.readAsDataURL(file);
    });
  }, []);

  const removePhoto = (i) => { setPhotos(p => p.filter((_, idx) => idx !== i)); setResults(null); setSummary(""); };
  const handleDrop = (e) => { e.preventDefault(); setIsDragging(false); addPhotos(e.dataTransfer.files); };

  const analyze = async () => {
    if (photos.length < 2) { setError("Please upload at least 2 photos."); return; }
    setError(""); setResults(null); setSummary(""); setIsAnalyzing(true);
    try {
      const content = [
        ...photos.map(p => ({ type: "image", source: { type: "base64", media_type: p.type || "image/jpeg", data: p.base64 } })),
        { type: "text", text: `Analyze these ${photos.length} photos and return only JSON.` }
      ];
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 2000,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content }]
        })
      });
      const data = await res.json();
      const raw = data.content?.map(b => b.text || "").join("").trim();
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setResults(parsed.ranked || []);
      setSummary(parsed.summary || "");
    } catch (e) {
      setError("Analysis failed. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const reset = () => { setPhotos([]); setResults(null); setSummary(""); setError(""); };

  return (
    <div style={{ minHeight: "100vh", background: "#070c1a", color: "#e0e6ff", fontFamily: "'Inter',sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500&display=swap" rel="stylesheet" />

      {/* NAV */}
      <nav style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 32px", height: 54, borderBottom: "1px solid #0d1830",
        background: "#070c1a", position: "sticky", top: 0, zIndex: 100
      }}>
        <span style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: 17, letterSpacing: "-0.3px" }}>
          DZONGTA <span style={{ color: "#6C63FF" }}>AI</span>
        </span>
        <span style={{ fontSize: 11, color: "#1e2a40" }}>Photo Intelligence · Final Year Project</span>
      </nav>

      <div style={{ maxWidth: 620, margin: "0 auto", padding: "44px 20px 60px" }}>

        {!results && (
          <>
            {/* Heading */}
            <div style={{ textAlign: "center", marginBottom: 36 }}>
              <h1 style={{
                fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700,
                fontSize: "clamp(26px,5vw,42px)", margin: "0 0 10px",
                lineHeight: 1.15, letterSpacing: "-1px", color: "#f0f4ff"
              }}>
                Find your <span style={{ color: "#6C63FF" }}>best photo</span>
              </h1>
              <p style={{ color: "#3a4a6a", fontSize: 14, margin: 0, lineHeight: 1.6 }}>
                Upload your ecommerce, Instagram, or any photos — AI ranks them all and tells you exactly how to improve each one.
              </p>
            </div>

            {/* Upload area */}
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => !photos.length && fileInputRef.current?.click()}
              style={{
                border: `2px dashed ${isDragging ? "#6C63FF" : "#0f1e36"}`,
                borderRadius: 16, padding: "28px 20px", textAlign: "center",
                background: isDragging ? "rgba(108,99,255,0.04)" : "#09101f",
                cursor: photos.length ? "default" : "pointer",
                transition: "all 0.2s", marginBottom: 16
              }}>

              {/* Photo thumbnail strip */}
              {photos.length > 0 && (
                <div style={{
                  display: "flex", flexWrap: "wrap", gap: 8,
                  justifyContent: "center", marginBottom: 16
                }}>
                  {photos.map((photo, i) => (
                    <div key={i} style={{ position: "relative", flexShrink: 0 }}>
                      <img src={photo.preview} alt=""
                        style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8, border: "1px solid #1a2a40", display: "block" }} />
                      <button
                        onClick={(e) => { e.stopPropagation(); removePhoto(i); }}
                        style={{
                          position: "absolute", top: -6, right: -6, width: 18, height: 18,
                          borderRadius: "50%", background: "#ff4d6d", border: "none",
                          color: "#fff", fontSize: 11, cursor: "pointer",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          lineHeight: 1, padding: 0, fontWeight: 700
                        }}>×</button>
                      <div style={{
                        position: "absolute", bottom: 3, left: 3,
                        background: "rgba(0,0,0,0.6)", borderRadius: 3,
                        fontSize: 9, color: "#fff", padding: "1px 4px",
                        fontFamily: "'Space Grotesk',sans-serif", fontWeight: 600
                      }}>{i + 1}</div>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ fontSize: 24, marginBottom: 8 }}>📷</div>
              <p style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 600, fontSize: 14, color: "#4a5a7a", margin: "0 0 4px" }}>
                {photos.length > 0 ? `${photos.length} photo${photos.length > 1 ? "s" : ""} added` : "Drop photos here"}
              </p>
              <p style={{ color: "#1e2a40", fontSize: 12, margin: 0 }}>
                {photos.length > 0 ? "Drag more or click below to add" : "or click to select from your device"}
              </p>
            </div>

            <input ref={fileInputRef} type="file" multiple accept="image/*" style={{ display: "none" }}
              onChange={(e) => addPhotos(e.target.files)} />

            {/* Add more button (shown after first upload) */}
            {photos.length > 0 && (
              <button onClick={() => fileInputRef.current?.click()} style={{
                width: "100%", padding: "11px", borderRadius: 10, marginBottom: 10,
                background: "transparent", border: "1px solid #0f1e36",
                color: "#3a4a6a", fontSize: 13, cursor: "pointer",
                fontFamily: "'Space Grotesk',sans-serif"
              }}>
                + Add More Photos
              </button>
            )}

            {error && (
              <div style={{ padding: "10px 14px", borderRadius: 8, background: "rgba(248,113,113,0.07)", border: "1px solid rgba(248,113,113,0.25)", color: "#f87171", fontSize: 13, marginBottom: 10 }}>
                {error}
              </div>
            )}

            {photos.length >= 2 && !isAnalyzing && (
              <button onClick={analyze} style={{
                width: "100%", padding: "14px", borderRadius: 12, border: "none",
                background: "linear-gradient(135deg,#6C63FF,#4a44cc)",
                color: "#fff", fontSize: 15, fontWeight: 600,
                fontFamily: "'Space Grotesk',sans-serif", cursor: "pointer",
                marginTop: 2
              }}>
                Analyze {photos.length} Photos
              </button>
            )}

            {isAnalyzing && (
              <div style={{ padding: "28px", borderRadius: 14, background: "#09101f", border: "1px solid #0d1830", textAlign: "center", marginTop: 2 }}>
                <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
                <div style={{ width: 28, height: 28, border: "3px solid #0d1830", borderTop: "3px solid #6C63FF", borderRadius: "50%", margin: "0 auto 14px", animation: "spin 0.8s linear infinite" }} />
                <p style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 600, fontSize: 15, color: "#b8c4ff", margin: "0 0 5px" }}>Analyzing {photos.length} photos…</p>
                <p style={{ color: "#1e2a40", fontSize: 12, margin: 0 }}>Scoring lighting, composition & aesthetics</p>
              </div>
            )}
          </>
        )}

        {/* RESULTS */}
        {results && (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <h2 style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, fontSize: 20, color: "#f0f4ff", margin: 0 }}>
                Results <span style={{ color: "#3a4a6a", fontSize: 14, fontWeight: 500 }}>({results.length} photos)</span>
              </h2>
              <button onClick={reset} style={{
                padding: "7px 14px", borderRadius: 8,
                background: "transparent", border: "1px solid #0d1830",
                color: "#3a4a6a", fontSize: 12, cursor: "pointer",
                fontFamily: "'Space Grotesk',sans-serif"
              }}>↺ New Analysis</button>
            </div>

            {summary && (
              <div style={{
                padding: "12px 16px", borderRadius: 10, marginBottom: 18,
                background: "#09101f", border: "1px solid #0d1830",
                fontSize: 13, color: "#6C63FF", lineHeight: 1.6
              }}>
                <span style={{ fontWeight: 600, marginRight: 6 }}>AI Summary —</span>
                <span style={{ color: "#7a8aaa" }}>{summary}</span>
              </div>
            )}

            {results.slice().sort((a, b) => a.rank - b.rank).map(item => (
              <RankedCard key={item.rank} item={item} photo={photos[item.photoIndex - 1]} />
            ))}
          </div>
        )}
      </div>

      <div style={{ textAlign: "center", padding: "18px", borderTop: "1px solid #0a1020", fontSize: 11, color: "#111a2e" }}>
        DZONGTA AI · Final Year Project · Built with Claude
      </div>
    </div>
  );
}
