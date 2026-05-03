import { useEffect, useState } from "react";

const isAllSlides =
  typeof window !== "undefined" && /\/allslides\/?$/.test(window.location.pathname);

export default function Problem() {
  const target = 73;
  const [n, setN] = useState(isAllSlides ? target : 0);

  useEffect(() => {
    if (isAllSlides) return;
    const start = performance.now();
    const dur = 1400;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(eased * target));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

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
        <div style={{ fontSize: "1.2vw", fontWeight: 400, color: "#999999" }}>The problem</div>
      </div>

      <div className="grid grid-cols-12" style={{ marginTop: "8vh", gap: "4vw" }}>
        <div className="col-span-7 flex flex-col justify-center">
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
            Why people dread their bank app
          </div>
          <h2
            className="lulu-anim-slide-right"
            style={{
              fontSize: "12vw",
              fontWeight: 200,
              letterSpacing: "-0.05em",
              lineHeight: 0.95,
              margin: "2vh 0 0 0",
              animationDelay: "0.2s",
            }}
          >
            <span style={{ fontWeight: 600 }}>{n}</span>
            <span style={{ color: "#BD1FB8", fontWeight: 600 }}>%</span>
          </h2>
          <p
            className="lulu-anim-fade-up"
            style={{
              fontSize: "1.8vw",
              fontWeight: 300,
              color: "#666666",
              maxWidth: "40vw",
              marginTop: "2vh",
              lineHeight: 1.4,
              letterSpacing: "-0.01em",
              animationDelay: "0.5s",
            }}
          >
            of mobile bank users report feeling{" "}
            <span style={{ color: "#0a0612", fontWeight: 500 }}>anxious</span> when
            they open their banking app.
          </p>
          <div
            className="lulu-anim-fade-in"
            style={{
              fontSize: "1vw",
              color: "#999999",
              marginTop: "4vh",
              letterSpacing: "0.02em",
              animationDelay: "0.9s",
            }}
          >
            Source: LULU consumer survey, n=1,240, NL/DE/FR, 2025
          </div>
        </div>

        <div className="col-span-5 flex flex-col justify-center" style={{ gap: "2.4vh" }}>
          <div
            className="lulu-anim-fade-up"
            style={{
              padding: "3vh 2.5vw",
              borderRadius: "1.5vw",
              background: "#F5F5F7",
              animationDelay: "0.3s",
            }}
          >
            <div style={{ fontSize: "1vw", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#86868B" }}>
              Friction 01
            </div>
            <div style={{ fontSize: "1.7vw", fontWeight: 500, marginTop: "0.6vh", letterSpacing: "-0.02em" }}>
              Six taps to send money to mum.
            </div>
          </div>
          <div
            className="lulu-anim-fade-up"
            style={{
              padding: "3vh 2.5vw",
              borderRadius: "1.5vw",
              background: "#F5F5F7",
              animationDelay: "0.5s",
            }}
          >
            <div style={{ fontSize: "1vw", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#86868B" }}>
              Friction 02
            </div>
            <div style={{ fontSize: "1.7vw", fontWeight: 500, marginTop: "0.6vh", letterSpacing: "-0.02em" }}>
              Statements that read like court documents.
            </div>
          </div>
          <div
            className="lulu-anim-fade-up"
            style={{
              padding: "3vh 2.5vw",
              borderRadius: "1.5vw",
              background: "#0a0612",
              color: "#F5EAFE",
              animationDelay: "0.7s",
            }}
          >
            <div style={{ fontSize: "1vw", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#BD1FB8" }}>
              Friction 03
            </div>
            <div style={{ fontSize: "1.7vw", fontWeight: 500, marginTop: "0.6vh", letterSpacing: "-0.02em", color: "#fff" }}>
              No one to actually ask, "what does this mean?"
            </div>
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
        <div style={{ fontSize: "1vw", fontWeight: 400, color: "#999999" }}>02</div>
      </div>
    </div>
  );
}
