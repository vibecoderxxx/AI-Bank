import LuluMonogram from "@/components/LuluMonogram";

export default function Closing() {
  return (
    <div
      className="relative w-screen h-screen overflow-hidden font-display"
      style={{
        background:
          "radial-gradient(140vh 100vh at 50% 60%, rgba(189,31,184,0.18) 0%, rgba(189,31,184,0) 60%), linear-gradient(160deg, #1b0833 0%, #0a0612 100%)",
        color: "#FFFFFF",
        padding: "6vh 6vw",
        boxSizing: "border-box",
      }}
    >
      <div className="flex justify-between items-start">
        <div className="flex items-center" style={{ gap: "1vw" }}>
          <LuluMonogram size="4.5vh" radius="1vh" />
          <div style={{ fontSize: "1.2vw", fontWeight: 500, color: "#E6CFF6", letterSpacing: "-0.01em" }}>
            lulubank.app <span style={{ color: "#B79CD0" }}>(by LULU Bank UAB)</span>
          </div>
        </div>
        <div style={{ fontSize: "1.2vw", fontWeight: 400, color: "#B79CD0" }}>Thank you</div>
      </div>

      <div
        className="absolute left-0 right-0 flex flex-col items-center text-center px-[6vw]"
        style={{ top: "32vh" }}
      >
        <h2
          className="lulu-anim-fade-up"
          style={{
            fontSize: "8vw",
            fontWeight: 200,
            letterSpacing: "-0.05em",
            margin: 0,
            lineHeight: 1.0,
            animationDelay: "0.05s",
          }}
        >
          Stay <span style={{ fontWeight: 600 }}>calm</span>.
        </h2>
        <h2
          className="lulu-anim-fade-up"
          style={{
            fontSize: "8vw",
            fontWeight: 200,
            letterSpacing: "-0.05em",
            margin: 0,
            lineHeight: 1.0,
            animationDelay: "0.35s",
          }}
        >
          Stay <span className="lulu-shimmer-text" style={{ fontWeight: 600 }}>clear</span>.
        </h2>
        <p
          className="lulu-anim-fade-in"
          style={{
            fontSize: "1.6vw",
            fontWeight: 300,
            color: "#E6CFF6",
            maxWidth: "50vw",
            marginTop: "4vh",
            lineHeight: 1.4,
            letterSpacing: "0.01em",
            animationDelay: "0.9s",
          }}
        >
          That's how LULU sounds.
        </p>
      </div>

      <div
        className="absolute left-[6vw] right-[6vw] flex justify-between items-end"
        style={{ bottom: "6vh", color: "#B79CD0" }}
      >
        <div style={{ fontSize: "1vw", letterSpacing: "0.04em" }}>hello@lulubank.example</div>
        <div style={{ fontSize: "1vw", letterSpacing: "0.04em" }}>lulubank.app</div>
        <div style={{ fontSize: "1vw" }}>09</div>
      </div>
    </div>
  );
}
