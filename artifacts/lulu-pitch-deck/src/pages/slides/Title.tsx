import LuluMonogram from "@/components/LuluMonogram";

export default function Title() {
  return (
    <div
      className="relative w-screen h-screen overflow-hidden font-display"
      style={{
        background:
          "radial-gradient(120vh 80vh at 80% 20%, rgba(189,31,184,0.12) 0%, rgba(189,31,184,0) 60%), radial-gradient(100vh 70vh at 10% 90%, rgba(107,9,156,0.10) 0%, rgba(107,9,156,0) 55%), #FFFFFF",
        color: "#0a0612",
        padding: "6vh 6vw",
        boxSizing: "border-box",
      }}
    >
      <div className="flex justify-between items-start">
        <div className="flex items-center" style={{ gap: "1vw" }}>
          <LuluMonogram size="4.5vh" radius="1vh" />
          <div style={{ fontSize: "1.2vw", fontWeight: 500, color: "#666666", letterSpacing: "-0.01em" }}>
            lulubank.app <span style={{ color: "#999999" }}>(by LULU Bank UAB)</span>
          </div>
        </div>
        <div style={{ fontSize: "1.2vw", fontWeight: 400, color: "#999999" }}>2026</div>
      </div>

      <div
        className="absolute left-0 right-0 flex flex-col items-center text-center px-[6vw]"
        style={{ top: "30vh" }}
      >
        <h1
          className="lulu-anim-fade-up"
          style={{
            fontSize: "10vw",
            fontWeight: 200,
            letterSpacing: "-0.05em",
            margin: 0,
            lineHeight: 1,
            animationDelay: "0.05s",
          }}
        >
          LULU <span className="lulu-shimmer-text" style={{ fontWeight: 600 }}>Bank</span>
        </h1>
        <p
          className="lulu-anim-fade-up"
          style={{
            fontSize: "1.9vw",
            fontWeight: 300,
            color: "#666666",
            maxWidth: "60vw",
            marginTop: "4vh",
            lineHeight: 1.4,
            letterSpacing: "-0.01em",
            animationDelay: "0.45s",
          }}
        >
          Banking that actually listens.
        </p>
        <div
          className="lulu-anim-fade-in"
          style={{
            marginTop: "3vh",
            height: "0.3vh",
            width: "8vw",
            borderRadius: "0.3vh",
            background: "linear-gradient(90deg, #6B099C 0%, #BD1FB8 100%)",
            animationDelay: "0.9s",
          }}
        />
      </div>

      <div
        className="absolute left-0 right-0 flex justify-center"
        style={{ bottom: "6vh" }}
      >
        <div style={{ fontSize: "1vw", fontWeight: 400, color: "#999999", letterSpacing: "0.04em" }}>
          LULU Bank UAB · Confidential
        </div>
      </div>
    </div>
  );
}
