import { useEffect, useState } from "react";

const isAllSlides =
  typeof window !== "undefined" && /\/allslides\/?$/.test(window.location.pathname);

function useCounter(target: number, durationMs = 1400) {
  const [v, setV] = useState(isAllSlides ? target : 0);
  useEffect(() => {
    if (isAllSlides) return;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(eased * target);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return v;
}

export default function Metrics() {
  const seconds = useCounter(60);
  const transfer = useCounter(2.4);
  const uptime = useCounter(99.99);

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
        <div style={{ fontSize: "1.2vw", fontWeight: 400, color: "#999999" }}>By the numbers</div>
      </div>

      <div style={{ marginTop: "5vh" }}>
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
          Launch targets · 2026
        </div>
        <h2
          className="lulu-anim-slide-right"
          style={{
            fontSize: "5vw",
            fontWeight: 200,
            letterSpacing: "-0.04em",
            margin: "1vh 0 0 0",
            lineHeight: 1.05,
            animationDelay: "0.2s",
          }}
        >
          What <span style={{ fontWeight: 600 }}>good</span> looks like.
        </h2>
      </div>

      <div className="grid grid-cols-3" style={{ marginTop: "6vh", gap: "2.4vw", height: "44vh" }}>
        <div
          className="lulu-anim-fade-up flex flex-col justify-center"
          style={{
            background: "#F5F5F7",
            borderRadius: "1.5vw",
            padding: "3vw",
            animationDelay: "0.35s",
          }}
        >
          <div style={{ fontSize: "1.3vw", fontWeight: 500, color: "#666666", marginBottom: "1vh" }}>
            Time to first transfer
          </div>
          <div style={{ fontSize: "7vw", fontWeight: 200, letterSpacing: "-0.05em", lineHeight: 1, color: "#0a0612" }}>
            <span style={{ fontWeight: 600 }}>{Math.round(seconds)}</span>
            <span style={{ fontSize: "3vw", color: "#86868B", fontWeight: 300 }}>s</span>
          </div>
          <div style={{ fontSize: "1.1vw", color: "#6B099C", marginTop: "1vh", fontWeight: 500 }}>
            From signup to sent
          </div>
        </div>

        <div
          className="lulu-anim-fade-up flex flex-col justify-center"
          style={{
            background: "#F5F5F7",
            borderRadius: "1.5vw",
            padding: "3vw",
            animationDelay: "0.5s",
          }}
        >
          <div style={{ fontSize: "1.3vw", fontWeight: 500, color: "#666666", marginBottom: "1vh" }}>
            Avg SEPA settlement
          </div>
          <div style={{ fontSize: "7vw", fontWeight: 200, letterSpacing: "-0.05em", lineHeight: 1, color: "#0a0612" }}>
            <span style={{ fontWeight: 600 }}>{transfer.toFixed(1)}</span>
            <span style={{ fontSize: "3vw", color: "#86868B", fontWeight: 300 }}>s</span>
          </div>
          <div style={{ fontSize: "1.1vw", color: "#6B099C", marginTop: "1vh", fontWeight: 500 }}>
            Across the eurozone
          </div>
        </div>

        <div
          className="lulu-anim-fade-up flex flex-col justify-center"
          style={{
            background: "#0a0612",
            borderRadius: "1.5vw",
            padding: "3vw",
            animationDelay: "0.65s",
          }}
        >
          <div style={{ fontSize: "1.3vw", fontWeight: 500, color: "#B9A6CC", marginBottom: "1vh" }}>
            Service uptime
          </div>
          <div style={{ fontSize: "7vw", fontWeight: 200, letterSpacing: "-0.05em", lineHeight: 1, color: "#FFFFFF" }}>
            <span style={{ fontWeight: 600 }}>{uptime.toFixed(2)}</span>
            <span style={{ fontSize: "3vw", color: "#B9A6CC", fontWeight: 300 }}>%</span>
          </div>
          <div style={{ fontSize: "1.1vw", color: "#BD1FB8", marginTop: "1vh", fontWeight: 500 }}>
            Dual-region active-active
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
        <div style={{ fontSize: "1vw", fontWeight: 400, color: "#999999" }}>08</div>
      </div>
    </div>
  );
}
