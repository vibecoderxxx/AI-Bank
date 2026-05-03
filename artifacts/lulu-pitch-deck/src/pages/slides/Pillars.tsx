export default function Pillars() {
  return (
    <div
      className="relative w-screen h-screen overflow-hidden font-display"
      style={{
        background: "#FFFFFF",
        color: "#0a0612",
        padding: "6vh 6vw",
        boxSizing: "border-box",
      }}
    >
      <div className="flex justify-between items-start">
        <div style={{ fontSize: "1.2vw", fontWeight: 500, color: "#666666", letterSpacing: "-0.01em" }}>
          lulubank.app <span style={{ color: "#999999" }}>(by LULU Bank UAB)</span>
        </div>
        <div style={{ fontSize: "1.2vw", fontWeight: 400, color: "#999999" }}>What we built</div>
      </div>

      <div style={{ marginTop: "6vh" }}>
        <div
          className="lulu-anim-slide-right"
          style={{
            fontSize: "1vw",
            fontWeight: 600,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "#6B099C",
            animationDelay: "0.05s",
          }}
        >
          Three pillars
        </div>
        <h2
          className="lulu-anim-slide-right"
          style={{
            fontSize: "5.5vw",
            fontWeight: 200,
            letterSpacing: "-0.04em",
            margin: "1vh 0 0 0",
            lineHeight: 1.05,
            animationDelay: "0.2s",
          }}
        >
          A bank you can <span className="lulu-shimmer-text" style={{ fontWeight: 600 }}>talk to</span>.
        </h2>
      </div>

      <div className="grid grid-cols-3" style={{ marginTop: "8vh", gap: "2.5vw" }}>
        <div
          className="lulu-anim-fade-up flex flex-col justify-between"
          style={{
            padding: "4vh 2.4vw",
            borderRadius: "1.8vw",
            background: "#F5F5F7",
            height: "42vh",
            animationDelay: "0.35s",
          }}
        >
          <div>
            <div
              style={{
                width: "5vh",
                height: "5vh",
                borderRadius: "1.4vh",
                background: "linear-gradient(135deg, #6B099C 0%, #BD1FB8 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontSize: "2.6vh",
                fontWeight: 700,
              }}
            >
              ◉
            </div>
            <div style={{ fontSize: "2.4vw", fontWeight: 500, letterSpacing: "-0.02em", marginTop: "3vh", lineHeight: 1.1 }}>
              Voice-first.
            </div>
          </div>
          <div style={{ fontSize: "1.4vw", color: "#666666", lineHeight: 1.45, letterSpacing: "-0.01em" }}>
            Ask in plain language. LULU confirms before it ever moves a euro.
          </div>
        </div>

        <div
          className="lulu-anim-fade-up flex flex-col justify-between"
          style={{
            padding: "4vh 2.4vw",
            borderRadius: "1.8vw",
            background: "#F5F5F7",
            height: "42vh",
            animationDelay: "0.55s",
          }}
        >
          <div>
            <div
              style={{
                width: "5vh",
                height: "5vh",
                borderRadius: "1.4vh",
                background: "linear-gradient(135deg, #6B099C 0%, #BD1FB8 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontSize: "2.6vh",
                fontWeight: 700,
              }}
            >
              →
            </div>
            <div style={{ fontSize: "2.4vw", fontWeight: 500, letterSpacing: "-0.02em", marginTop: "3vh", lineHeight: 1.1 }}>
              Instant SEPA.
            </div>
          </div>
          <div style={{ fontSize: "1.4vw", color: "#666666", lineHeight: 1.45, letterSpacing: "-0.01em" }}>
            Free transfers across the eurozone in under three seconds, day or night.
          </div>
        </div>

        <div
          className="lulu-anim-fade-up flex flex-col justify-between"
          style={{
            padding: "4vh 2.4vw",
            borderRadius: "1.8vw",
            background: "#0a0612",
            color: "#F5EAFE",
            height: "42vh",
            animationDelay: "0.75s",
          }}
        >
          <div>
            <div
              style={{
                width: "5vh",
                height: "5vh",
                borderRadius: "1.4vh",
                background: "linear-gradient(135deg, #BD1FB8 0%, #FF6FE0 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#0a0612",
                fontSize: "2.6vh",
                fontWeight: 700,
              }}
            >
              ✓
            </div>
            <div style={{ fontSize: "2.4vw", fontWeight: 500, letterSpacing: "-0.02em", marginTop: "3vh", lineHeight: 1.1, color: "#fff" }}>
              EU-licensed.
            </div>
          </div>
          <div style={{ fontSize: "1.4vw", color: "#B9A6CC", lineHeight: 1.45, letterSpacing: "-0.01em" }}>
            Lithuanian EMI license, deposits up to €100k protected, dual-region servers.
          </div>
        </div>
      </div>

      <div
        className="absolute left-[6vw] right-[6vw] flex justify-between items-end"
        style={{ bottom: "5vh" }}
      >
        <div style={{ fontSize: "1vw", fontWeight: 400, color: "#999999", letterSpacing: "0.02em" }}>
          LULU Bank UAB · Confidential
        </div>
        <div style={{ fontSize: "1vw", fontWeight: 400, color: "#999999" }}>03</div>
      </div>
    </div>
  );
}
