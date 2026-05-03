import LuluMonogram from "@/components/LuluMonogram";
import PhoneFrame from "@/components/PhoneFrame";

export default function Onboarding() {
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
        <div style={{ fontSize: "1.2vw", fontWeight: 400, color: "#999999" }}>Mockup · Onboarding</div>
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
            Onboarding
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
            From hello to <span style={{ fontWeight: 600 }}>account</span>
            <br />
            in <span className="lulu-shimmer-text" style={{ fontWeight: 600 }}>60 seconds</span>.
          </h2>
          <p
            className="lulu-anim-fade-up"
            style={{
              fontSize: "1.6vw",
              fontWeight: 300,
              color: "#666666",
              maxWidth: "38vw",
              marginTop: "3vh",
              lineHeight: 1.45,
              letterSpacing: "-0.01em",
              animationDelay: "0.45s",
            }}
          >
            Name, mobile number, and a six-digit code. ID check happens in the background while you set your spending limits.
          </p>

          <div
            className="lulu-anim-fade-up"
            style={{
              marginTop: "5vh",
              maxWidth: "32vw",
              animationDelay: "0.7s",
            }}
          >
            <div className="flex justify-between" style={{ fontSize: "0.95vw", color: "#86868B", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 600 }}>
              <span>Average signup</span>
              <span style={{ color: "#6B099C" }}>58s</span>
            </div>
            <div
              style={{
                marginTop: "1.2vh",
                height: "0.8vh",
                width: "100%",
                borderRadius: "0.4vh",
                background: "#E6DBEF",
                overflow: "hidden",
              }}
            >
              <div
                className="lulu-anim-progress"
                style={{
                  height: "100%",
                  background: "linear-gradient(90deg, #6B099C 0%, #BD1FB8 100%)",
                  animationDelay: "0.9s",
                }}
              />
            </div>
          </div>
        </div>

        <div className="col-span-5 flex justify-center items-center">
          <div className="lulu-anim-scale-in" style={{ animationDelay: "0.3s" }}>
            <PhoneFrame>
              <div
                className="w-full h-full flex flex-col"
                style={{
                  padding: "3vh 2.4vh 2.4vh 2.4vh",
                  color: "#F5EAFE",
                }}
              >
                <div className="flex items-center" style={{ gap: "1vh" }}>
                  <LuluMonogram size="3.4vh" radius="0.9vh" />
                  <span style={{ fontSize: "2vh", fontWeight: 600, letterSpacing: "-0.01em" }}>
                    LULU Bank
                  </span>
                </div>

                <div className="flex" style={{ gap: "0.6vh", marginTop: "2.2vh" }}>
                  <div style={{ flex: 1, height: "0.5vh", borderRadius: "0.3vh", background: "linear-gradient(90deg, #6B099C, #BD1FB8)" }} />
                  <div style={{ flex: 1, height: "0.5vh", borderRadius: "0.3vh", background: "rgba(255,255,255,0.12)" }} />
                  <div style={{ flex: 1, height: "0.5vh", borderRadius: "0.3vh", background: "rgba(255,255,255,0.12)" }} />
                  <div style={{ flex: 1, height: "0.5vh", borderRadius: "0.3vh", background: "rgba(255,255,255,0.12)" }} />
                </div>

                <div style={{ fontSize: "1.05vh", color: "#BD1FB8", fontWeight: 700, letterSpacing: "0.18em", marginTop: "3vh" }}>
                  GET STARTED
                </div>
                <div style={{ fontSize: "3vh", fontWeight: 700, lineHeight: 1.1, marginTop: "0.8vh", letterSpacing: "-0.02em" }}>
                  Create your account
                </div>
                <div style={{ fontSize: "1.4vh", color: "#B9A6CC", marginTop: "1.2vh", lineHeight: 1.4 }}>
                  Just your name and mobile number — we'll send a one-time code.
                </div>

                <div
                  style={{
                    marginTop: "2.6vh",
                    padding: "2vh 1.8vh",
                    borderRadius: "1.6vh",
                    background: "#1d0a2a",
                  }}
                >
                  <div style={{ fontSize: "1.1vh", color: "#B9A6CC", letterSpacing: "0.04em" }}>Full name</div>
                  <div style={{ height: "1vh" }} />
                  <div style={{ fontSize: "1.6vh", color: "#fff", fontWeight: 500 }}>Diana Thompson</div>
                  <div style={{ height: "1.6vh" }} />
                  <div style={{ fontSize: "1.1vh", color: "#B9A6CC", letterSpacing: "0.04em" }}>Mobile number</div>
                  <div style={{ height: "1vh" }} />
                  <div className="flex items-center" style={{ gap: "1vh" }}>
                    <div style={{ padding: "0.6vh 1vh", borderRadius: "0.8vh", background: "#2a102e", color: "#fff", fontSize: "1.4vh", fontWeight: 600 }}>+31</div>
                    <div style={{ fontSize: "1.6vh", color: "#fff", fontWeight: 500 }}>6 12 34 56 78</div>
                  </div>

                  <div
                    style={{
                      marginTop: "2.4vh",
                      padding: "1.6vh 0",
                      borderRadius: "1.2vh",
                      background: "linear-gradient(90deg, #6B099C 0%, #BD1FB8 100%)",
                      color: "#fff",
                      fontWeight: 700,
                      fontSize: "1.6vh",
                      textAlign: "center",
                      letterSpacing: "-0.01em",
                    }}
                  >
                    Send code
                  </div>
                </div>

                <div style={{ fontSize: "1.2vh", color: "#B9A6CC", textAlign: "center", marginTop: "2vh" }}>
                  Already have an account? <span style={{ color: "#fff", fontWeight: 600 }}>Sign in</span>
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
        <div style={{ fontSize: "1vw", fontWeight: 400, color: "#999999" }}>04</div>
      </div>
    </div>
  );
}
