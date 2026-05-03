import { useEffect, useState } from "react";
import LuluMonogram from "@/components/LuluMonogram";
import PhoneFrame from "@/components/PhoneFrame";

const isAllSlides =
  typeof window !== "undefined" && /\/allslides\/?$/.test(window.location.pathname);

const TARGET = 1284.5;

function formatEuro(n: number) {
  return n.toLocaleString("en-IE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function Money() {
  const [val, setVal] = useState(isAllSlides ? TARGET : 0);

  useEffect(() => {
    if (isAllSlides) return;
    const start = performance.now();
    const dur = 1500;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(eased * TARGET);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      className="relative w-screen h-screen overflow-hidden font-display"
      style={{
        background: "#F5F5F7",
        color: "#0a0612",
        padding: "6vh 6vw",
        boxSizing: "border-box",
      }}
    >
      <div className="flex justify-between items-start">
        <div style={{ fontSize: "1.2vw", fontWeight: 500, color: "#666666", letterSpacing: "-0.01em" }}>
          lulubank.app <span style={{ color: "#999999" }}>(by LULU Bank UAB)</span>
        </div>
        <div style={{ fontSize: "1.2vw", fontWeight: 400, color: "#999999" }}>Mockup · Home</div>
      </div>

      <div className="grid grid-cols-12" style={{ marginTop: "4vh", gap: "4vw", alignItems: "center" }}>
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
            Home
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
            Your money,
            <br />
            in one <span className="lulu-shimmer-text" style={{ fontWeight: 600 }}>glance</span>.
          </h2>
          <p
            className="lulu-anim-fade-up"
            style={{
              fontSize: "1.7vw",
              fontWeight: 300,
              color: "#666666",
              maxWidth: "38vw",
              marginTop: "3vh",
              lineHeight: 1.45,
              letterSpacing: "-0.01em",
              animationDelay: "0.45s",
            }}
          >
            Balance, recent activity, and one-tap transfers — surfaced before you even ask.
          </p>

          <div className="grid grid-cols-2" style={{ marginTop: "4vh", gap: "1.5vw", maxWidth: "32vw" }}>
            <div className="lulu-anim-fade-up" style={{ animationDelay: "0.7s" }}>
              <div style={{ fontSize: "0.95vw", color: "#86868B", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 600 }}>
                Avg transfer
              </div>
              <div style={{ fontSize: "2.4vw", fontWeight: 500, marginTop: "0.6vh", letterSpacing: "-0.02em" }}>
                2.4s
              </div>
            </div>
            <div className="lulu-anim-fade-up" style={{ animationDelay: "0.85s" }}>
              <div style={{ fontSize: "0.95vw", color: "#86868B", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 600 }}>
                SEPA fee
              </div>
              <div style={{ fontSize: "2.4vw", fontWeight: 500, marginTop: "0.6vh", letterSpacing: "-0.02em", color: "#6B099C" }}>
                €0
              </div>
            </div>
          </div>
        </div>

        <div className="col-span-5 flex justify-center items-center">
          <div className="lulu-anim-scale-in" style={{ animationDelay: "0.25s" }}>
            <PhoneFrame>
              <div
                className="w-full h-full flex flex-col"
                style={{
                  padding: "2.4vh 2vh 2.4vh 2vh",
                  color: "#F5EAFE",
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center" style={{ gap: "1vh" }}>
                    <LuluMonogram size="3vh" radius="0.8vh" />
                    <div>
                      <div style={{ fontSize: "1.2vh", color: "#B9A6CC" }}>Welcome back,</div>
                      <div style={{ fontSize: "1.6vh", fontWeight: 600 }}>Diana</div>
                    </div>
                  </div>
                  <div
                    style={{
                      width: "3vh",
                      height: "3vh",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg, #BD1FB8, #FF6FE0)",
                    }}
                  />
                </div>

                <div
                  style={{
                    marginTop: "2.4vh",
                    padding: "2.4vh 2vh",
                    borderRadius: "1.8vh",
                    background: "linear-gradient(140deg, #6B099C 0%, #3d0858 90%)",
                    boxShadow: "0 1.4vh 3vh -0.8vh rgba(107,9,156,0.45)",
                  }}
                >
                  <div style={{ fontSize: "1vh", letterSpacing: "0.16em", color: "#E6CFF6", fontWeight: 700 }}>
                    AVAILABLE BALANCE
                  </div>
                  <div style={{ fontSize: "3.4vh", fontWeight: 700, marginTop: "0.6vh", letterSpacing: "-0.02em", color: "#fff" }}>
                    €{formatEuro(val)}
                  </div>
                  <div style={{ fontSize: "1.1vh", color: "#E6CFF6", marginTop: "0.8vh" }}>
                    Main · NL98 LULU 0123 4567 89
                  </div>
                  <div className="flex" style={{ marginTop: "1.8vh", gap: "0.8vh" }}>
                    <div style={{ padding: "0.8vh 1.4vh", borderRadius: "1vh", background: "linear-gradient(135deg, #BD1FB8, #FF6FE0)", color: "#fff", fontSize: "1.2vh", fontWeight: 700 }}>
                      Visa
                    </div>
                    <div style={{ padding: "0.8vh 1.4vh", borderRadius: "1vh", background: "rgba(255,255,255,0.1)", color: "#fff", fontSize: "1.2vh", fontWeight: 600 }}>
                      •••• 4421
                    </div>
                  </div>
                </div>

                <div className="flex justify-between" style={{ marginTop: "2.2vh" }}>
                  <div className="flex flex-col items-center" style={{ gap: "0.6vh" }}>
                    <div style={{ width: "4.2vh", height: "4.2vh", borderRadius: "1.2vh", background: "#1d0a2a", color: "#BD1FB8", fontSize: "2vh", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>↑</div>
                    <div style={{ fontSize: "1.05vh", color: "#B9A6CC" }}>Send</div>
                  </div>
                  <div className="flex flex-col items-center" style={{ gap: "0.6vh" }}>
                    <div style={{ width: "4.2vh", height: "4.2vh", borderRadius: "1.2vh", background: "#1d0a2a", color: "#BD1FB8", fontSize: "2vh", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>↓</div>
                    <div style={{ fontSize: "1.05vh", color: "#B9A6CC" }}>Request</div>
                  </div>
                  <div className="flex flex-col items-center" style={{ gap: "0.6vh" }}>
                    <div style={{ width: "4.2vh", height: "4.2vh", borderRadius: "1.2vh", background: "#1d0a2a", color: "#BD1FB8", fontSize: "2vh", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>＋</div>
                    <div style={{ fontSize: "1.05vh", color: "#B9A6CC" }}>Top up</div>
                  </div>
                  <div className="flex flex-col items-center" style={{ gap: "0.6vh" }}>
                    <div style={{ width: "4.2vh", height: "4.2vh", borderRadius: "1.2vh", background: "linear-gradient(135deg, #6B099C, #BD1FB8)", color: "#fff", fontSize: "2vh", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>●</div>
                    <div style={{ fontSize: "1.05vh", color: "#B9A6CC" }}>Ask</div>
                  </div>
                </div>

                <div style={{ marginTop: "2vh", fontSize: "1.1vh", color: "#B9A6CC", letterSpacing: "0.08em", fontWeight: 700 }}>
                  RECENT ACTIVITY
                </div>

                <div className="lulu-anim-fade-up" style={{ animationDelay: "0.7s", display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1.2vh", padding: "1vh 0", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                  <div className="flex items-center" style={{ gap: "1vh" }}>
                    <div style={{ width: "3vh", height: "3vh", borderRadius: "50%", background: "#22102e", color: "#BD1FB8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.4vh", fontWeight: 700 }}>M</div>
                    <div>
                      <div style={{ fontSize: "1.4vh", color: "#fff", fontWeight: 600 }}>Mum</div>
                      <div style={{ fontSize: "1.1vh", color: "#B9A6CC" }}>Just now</div>
                    </div>
                  </div>
                  <div style={{ fontSize: "1.5vh", fontWeight: 700, color: "#FF8DDF" }}>−€40.00</div>
                </div>

                <div className="lulu-anim-fade-up" style={{ animationDelay: "0.85s", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1vh 0", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                  <div className="flex items-center" style={{ gap: "1vh" }}>
                    <div style={{ width: "3vh", height: "3vh", borderRadius: "50%", background: "#22102e", color: "#BD1FB8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.4vh", fontWeight: 700 }}>S</div>
                    <div>
                      <div style={{ fontSize: "1.4vh", color: "#fff", fontWeight: 600 }}>Spotify</div>
                      <div style={{ fontSize: "1.1vh", color: "#B9A6CC" }}>Yesterday</div>
                    </div>
                  </div>
                  <div style={{ fontSize: "1.5vh", fontWeight: 700, color: "#fff" }}>−€10.99</div>
                </div>

                <div className="lulu-anim-fade-up" style={{ animationDelay: "1.0s", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1vh 0", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                  <div className="flex items-center" style={{ gap: "1vh" }}>
                    <div style={{ width: "3vh", height: "3vh", borderRadius: "50%", background: "#0F2E1F", color: "#3DD68C", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.4vh", fontWeight: 700 }}>↓</div>
                    <div>
                      <div style={{ fontSize: "1.4vh", color: "#fff", fontWeight: 600 }}>Salary</div>
                      <div style={{ fontSize: "1.1vh", color: "#B9A6CC" }}>1 May</div>
                    </div>
                  </div>
                  <div style={{ fontSize: "1.5vh", fontWeight: 700, color: "#3DD68C" }}>+€2,800.00</div>
                </div>
              </div>
            </PhoneFrame>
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
        <div style={{ fontSize: "1vw", fontWeight: 400, color: "#999999" }}>06</div>
      </div>
    </div>
  );
}
