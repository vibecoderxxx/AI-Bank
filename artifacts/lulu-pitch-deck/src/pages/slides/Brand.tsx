import LuluMonogram from "@/components/LuluMonogram";

export default function Brand() {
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
        <div style={{ fontSize: "1.2vw", fontWeight: 400, color: "#999999" }}>Brand system</div>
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
          Identity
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
          One letter. <span style={{ fontWeight: 600 }}>One feeling.</span>
        </h2>
      </div>

      <div className="grid grid-cols-12" style={{ marginTop: "5vh", gap: "3vw", alignItems: "center" }}>
        <div className="col-span-4 flex justify-center">
          <div className="lulu-anim-scale-in" style={{ animationDelay: "0.4s" }}>
            <LuluMonogram size="22vh" radius="4.4vh" />
          </div>
        </div>

        <div className="col-span-8" style={{ display: "flex", flexDirection: "column", gap: "2.4vh" }}>
          <div className="grid grid-cols-4" style={{ gap: "1.4vw" }}>
            <div className="lulu-anim-fade-up" style={{ animationDelay: "0.5s" }}>
              <div style={{ height: "10vh", borderRadius: "1.2vw", background: "#6B099C" }} />
              <div style={{ marginTop: "1vh", fontSize: "0.95vw", fontWeight: 600 }}>Royal Purple</div>
              <div style={{ fontSize: "0.9vw", color: "#86868B" }}>#6B099C</div>
            </div>
            <div className="lulu-anim-fade-up" style={{ animationDelay: "0.6s" }}>
              <div style={{ height: "10vh", borderRadius: "1.2vw", background: "#BD1FB8" }} />
              <div style={{ marginTop: "1vh", fontSize: "0.95vw", fontWeight: 600 }}>Magenta</div>
              <div style={{ fontSize: "0.9vw", color: "#86868B" }}>#BD1FB8</div>
            </div>
            <div className="lulu-anim-fade-up" style={{ animationDelay: "0.7s" }}>
              <div style={{ height: "10vh", borderRadius: "1.2vw", background: "#0a0612" }} />
              <div style={{ marginTop: "1vh", fontSize: "0.95vw", fontWeight: 600 }}>Deep Night</div>
              <div style={{ fontSize: "0.9vw", color: "#86868B" }}>#0A0612</div>
            </div>
            <div className="lulu-anim-fade-up" style={{ animationDelay: "0.8s" }}>
              <div style={{ height: "10vh", borderRadius: "1.2vw", background: "#F5F5F7", border: "1px solid #E6E6E9" }} />
              <div style={{ marginTop: "1vh", fontSize: "0.95vw", fontWeight: 600 }}>Mist</div>
              <div style={{ fontSize: "0.9vw", color: "#86868B" }}>#F5F5F7</div>
            </div>
          </div>

          <div className="lulu-anim-fade-in" style={{ animationDelay: "1s" }}>
            <div style={{ fontSize: "0.95vw", color: "#86868B", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 600 }}>
              Signature gradient
            </div>
            <div
              style={{
                marginTop: "1vh",
                height: "5vh",
                borderRadius: "1vw",
                background: "linear-gradient(90deg, #6B099C 0%, #BD1FB8 100%)",
              }}
            />
          </div>

          <div className="lulu-anim-fade-up flex items-baseline" style={{ animationDelay: "1.1s", gap: "2vw" }}>
            <div>
              <div style={{ fontSize: "0.95vw", color: "#86868B", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 600 }}>
                Display
              </div>
              <div style={{ fontSize: "3vw", fontWeight: 200, letterSpacing: "-0.04em", marginTop: "0.4vh" }}>Inter 200</div>
            </div>
            <div>
              <div style={{ fontSize: "0.95vw", color: "#86868B", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 600 }}>
                Body
              </div>
              <div style={{ fontSize: "1.6vw", fontWeight: 500, letterSpacing: "-0.01em", marginTop: "0.4vh" }}>Inter 500</div>
            </div>
            <div>
              <div style={{ fontSize: "0.95vw", color: "#86868B", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 600 }}>
                Numerals
              </div>
              <div style={{ fontSize: "1.6vw", fontWeight: 600, letterSpacing: "-0.01em", marginTop: "0.4vh", fontVariantNumeric: "tabular-nums" }}>0123456789</div>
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
        <div style={{ fontSize: "1vw", fontWeight: 400, color: "#999999" }}>07</div>
      </div>
    </div>
  );
}
