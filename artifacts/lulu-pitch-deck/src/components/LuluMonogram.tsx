interface LuluMonogramProps {
  size?: string;
  radius?: string;
}

export default function LuluMonogram({ size = "8vh", radius = "1.8vh" }: LuluMonogramProps) {
  return (
    <div
      className="flex items-center justify-center"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: "linear-gradient(135deg, #6B099C 0%, #BD1FB8 100%)",
        boxShadow: "0 1vh 2.5vh -0.5vh rgba(107,9,156,0.45)",
      }}
    >
      <span
        style={{
          color: "#fff",
          fontWeight: 800,
          fontSize: `calc(${size} * 0.62)`,
          lineHeight: 1,
          letterSpacing: "-0.04em",
          marginTop: `calc(${size} * -0.04)`,
        }}
      >
        L
      </span>
    </div>
  );
}
