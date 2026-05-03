import type { ReactNode } from "react";

interface PhoneFrameProps {
  children: ReactNode;
  className?: string;
}

export default function PhoneFrame({ children, className = "" }: PhoneFrameProps) {
  return (
    <div
      className={`relative ${className}`}
      style={{
        width: "32vh",
        height: "65vh",
        borderRadius: "5vh",
        padding: "0.9vh",
        background: "linear-gradient(160deg, #2a1138 0%, #0a0612 60%, #1a0a24 100%)",
        boxShadow:
          "0 4vh 8vh -2vh rgba(107, 9, 156, 0.35), 0 1.5vh 3vh -1vh rgba(0,0,0,0.25), 0 0 0 0.2vh rgba(255,255,255,0.04) inset",
      }}
    >
      <div
        className="relative w-full h-full overflow-hidden"
        style={{
          borderRadius: "4.2vh",
          background: "#0a0612",
        }}
      >
        <div
          className="absolute left-1/2 -translate-x-1/2"
          style={{
            top: "1vh",
            width: "10vh",
            height: "1.6vh",
            borderRadius: "1vh",
            background: "#000",
            zIndex: 5,
          }}
        />
        <div
          className="absolute left-0 right-0 flex items-center justify-between"
          style={{
            top: "0.6vh",
            paddingLeft: "2.4vh",
            paddingRight: "2.4vh",
            color: "#F5EAFE",
            fontSize: "1.05vh",
            fontWeight: 600,
            letterSpacing: "0.02em",
            zIndex: 4,
          }}
        >
          <span>9:41</span>
          <span style={{ opacity: 0.85 }}>● ● ●</span>
        </div>
        <div
          className="absolute inset-0"
          style={{ paddingTop: "3.2vh" }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
