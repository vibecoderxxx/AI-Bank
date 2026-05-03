import LuluMonogram from "@/components/LuluMonogram";
import PhoneFrame from "@/components/PhoneFrame";

export default function VoiceAI() {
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
        <div style={{ fontSize: "1.2vw", fontWeight: 400, color: "#999999" }}>Mockup · Voice AI</div>
      </div>

      <div className="grid grid-cols-12" style={{ marginTop: "4vh", gap: "4vw", alignItems: "center" }}>
        <div className="col-span-5 flex justify-center items-center">
          <div className="lulu-anim-scale-in" style={{ animationDelay: "0.2s" }}>
            <PhoneFrame>
              <div
                className="w-full h-full flex flex-col"
                style={{
                  padding: "2.6vh 2.2vh 2.4vh 2.2vh",
                  color: "#F5EAFE",
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center" style={{ gap: "1vh" }}>
                    <LuluMonogram size="3vh" radius="0.8vh" />
                    <div>
                      <div style={{ fontSize: "1.6vh", fontWeight: 600 }}>LULU</div>
                      <div style={{ fontSize: "1vh", color: "#3DD68C", fontWeight: 600, letterSpacing: "0.04em" }}>
                        ● Online
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: "1.6vh", color: "#B9A6CC" }}>×</div>
                </div>

                <div
                  className="lulu-anim-fade-up"
                  style={{
                    marginTop: "3vh",
                    alignSelf: "flex-end",
                    maxWidth: "78%",
                    padding: "1.4vh 1.6vh",
                    borderRadius: "1.6vh 1.6vh 0.4vh 1.6vh",
                    background: "#22102e",
                    fontSize: "1.45vh",
                    color: "#fff",
                    lineHeight: 1.4,
                    animationDelay: "0.4s",
                  }}
                >
                  Send €40 to mum from main account.
                </div>

                <div
                  className="lulu-anim-fade-up"
                  style={{
                    marginTop: "1.6vh",
                    alignSelf: "flex-start",
                    maxWidth: "82%",
                    padding: "1.4vh 1.6vh",
                    borderRadius: "1.6vh 1.6vh 1.6vh 0.4vh",
                    background: "linear-gradient(135deg, #6B099C 0%, #BD1FB8 100%)",
                    fontSize: "1.45vh",
                    color: "#fff",
                    lineHeight: 1.4,
                    animationDelay: "0.9s",
                  }}
                >
                  I can send <span style={{ fontWeight: 700 }}>€40</span> to <span style={{ fontWeight: 700 }}>Mum</span> from your <span style={{ fontWeight: 700 }}>Main</span> account. Confirm?
                </div>

                <div
                  className="lulu-anim-fade-up"
                  style={{
                    marginTop: "1.6vh",
                    alignSelf: "flex-end",
                    padding: "1vh 1.4vh",
                    borderRadius: "1.2vh",
                    background: "#0F2E1F",
                    color: "#3DD68C",
                    fontSize: "1.3vh",
                    fontWeight: 700,
                    letterSpacing: "0.04em",
                    animationDelay: "1.4s",
                  }}
                >
                  Yes
                </div>

                <div style={{ flex: 1 }} />

                <div
                  className="flex items-end justify-center"
                  style={{
                    gap: "0.6vh",
                    height: "5vh",
                    marginBottom: "1.4vh",
                  }}
                >
                  <div className="lulu-bar" style={{ width: "0.5vh", height: "100%", borderRadius: "0.4vh", background: "linear-gradient(180deg, #BD1FB8, #6B099C)", animationDelay: "0s" }} />
                  <div className="lulu-bar" style={{ width: "0.5vh", height: "100%", borderRadius: "0.4vh", background: "linear-gradient(180deg, #BD1FB8, #6B099C)", animationDelay: "0.1s" }} />
                  <div className="lulu-bar" style={{ width: "0.5vh", height: "100%", borderRadius: "0.4vh", background: "linear-gradient(180deg, #BD1FB8, #6B099C)", animationDelay: "0.2s" }} />
                  <div className="lulu-bar" style={{ width: "0.5vh", height: "100%", borderRadius: "0.4vh", background: "linear-gradient(180deg, #BD1FB8, #6B099C)", animationDelay: "0.3s" }} />
                  <div className="lulu-bar" style={{ width: "0.5vh", height: "100%", borderRadius: "0.4vh", background: "linear-gradient(180deg, #BD1FB8, #6B099C)", animationDelay: "0.4s" }} />
                  <div className="lulu-bar" style={{ width: "0.5vh", height: "100%", borderRadius: "0.4vh", background: "linear-gradient(180deg, #BD1FB8, #6B099C)", animationDelay: "0.5s" }} />
                  <div className="lulu-bar" style={{ width: "0.5vh", height: "100%", borderRadius: "0.4vh", background: "linear-gradient(180deg, #BD1FB8, #6B099C)", animationDelay: "0.4s" }} />
                  <div className="lulu-bar" style={{ width: "0.5vh", height: "100%", borderRadius: "0.4vh", background: "linear-gradient(180deg, #BD1FB8, #6B099C)", animationDelay: "0.3s" }} />
                  <div className="lulu-bar" style={{ width: "0.5vh", height: "100%", borderRadius: "0.4vh", background: "linear-gradient(180deg, #BD1FB8, #6B099C)", animationDelay: "0.2s" }} />
                  <div className="lulu-bar" style={{ width: "0.5vh", height: "100%", borderRadius: "0.4vh", background: "linear-gradient(180deg, #BD1FB8, #6B099C)", animationDelay: "0.1s" }} />
                </div>

                <div
                  style={{
                    padding: "1.4vh",
                    borderRadius: "1.4vh",
                    background: "#1d0a2a",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div style={{ fontSize: "1.3vh", color: "#B9A6CC" }}>Listening…</div>
                  <div className="relative" style={{ width: "4vh", height: "4vh" }}>
                    <div
                      className="lulu-anim-pulse-ring absolute inset-0 rounded-full"
                      style={{ background: "#BD1FB8" }}
                    />
                    <div
                      className="absolute inset-0 rounded-full flex items-center justify-center"
                      style={{ background: "linear-gradient(135deg, #6B099C, #BD1FB8)", color: "#fff", fontSize: "1.6vh", fontWeight: 700 }}
                    >
                      ●
                    </div>
                  </div>
                </div>
              </div>
            </PhoneFrame>
          </div>
        </div>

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
            The voice assistant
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
            Just <span className="lulu-shimmer-text" style={{ fontWeight: 600 }}>say it.</span>
          </h2>
          <p
            className="lulu-anim-fade-up"
            style={{
              fontSize: "1.7vw",
              fontWeight: 300,
              color: "#666666",
              maxWidth: "40vw",
              marginTop: "3vh",
              lineHeight: 1.45,
              letterSpacing: "-0.01em",
              animationDelay: "0.45s",
            }}
          >
            Transfers, balances, and beneficiary changes — done by talking. LULU summarizes the action and waits for your yes before anything moves.
          </p>

          <div className="grid grid-cols-3" style={{ marginTop: "5vh", gap: "1.4vw" }}>
            <div className="lulu-anim-fade-up" style={{ animationDelay: "0.7s" }}>
              <div style={{ fontSize: "0.95vw", color: "#86868B", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 600 }}>
                Transcribe
              </div>
              <div style={{ fontSize: "1.6vw", fontWeight: 500, marginTop: "0.6vh", letterSpacing: "-0.02em" }}>
                gpt-4o-mini
              </div>
            </div>
            <div className="lulu-anim-fade-up" style={{ animationDelay: "0.85s" }}>
              <div style={{ fontSize: "0.95vw", color: "#86868B", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 600 }}>
                Reason
              </div>
              <div style={{ fontSize: "1.6vw", fontWeight: 500, marginTop: "0.6vh", letterSpacing: "-0.02em" }}>
                gpt-5-nano
              </div>
            </div>
            <div className="lulu-anim-fade-up" style={{ animationDelay: "1.0s" }}>
              <div style={{ fontSize: "0.95vw", color: "#86868B", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 600 }}>
                Speak
              </div>
              <div style={{ fontSize: "1.6vw", fontWeight: 500, marginTop: "0.6vh", letterSpacing: "-0.02em" }}>
                gpt-audio
              </div>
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
        <div style={{ fontSize: "1vw", fontWeight: 400, color: "#999999" }}>05</div>
      </div>
    </div>
  );
}
