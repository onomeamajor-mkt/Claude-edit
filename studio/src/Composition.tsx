import { AbsoluteFill, Composition, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export const MyComposition = () => {
  return (
    <Composition
      id="SetupTest"
      component={SetupTest}
      durationInFrames={60}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};

export const SetupTest: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14 } });
  const fade = interpolate(frame, [10, 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "linear-gradient(135deg,#1b1f3b,#3a2b6b)", justifyContent: "center", alignItems: "center", fontFamily: "Helvetica, Arial, sans-serif", color: "white" }}>
      <div style={{ fontSize: 150, fontWeight: 800, transform: `scale(${pop})` }}>Motion Kit</div>
      <div style={{ fontSize: 56, opacity: fade, marginTop: 20, color: "#b9b4ff" }}>Setup complete ✓ ready to make videos</div>
    </AbsoluteFill>
  );
};
