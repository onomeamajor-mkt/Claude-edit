import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { RoundedBox, ContactShadows, Environment, Lightformer } from "@react-three/drei";

export const Test3D: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#ffffff" }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 1.6, 7], fov: 35 }} gl={{ antialias: true }} shadows>
        <color attach="background" args={["#ffffff"]} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[3, 6, 4]} intensity={2.2} castShadow shadow-mapSize={[2048, 2048]} />
        <Environment resolution={256}>
          <Lightformer intensity={2} position={[0, 5, -2]} scale={[10, 5, 1]} />
          <Lightformer intensity={1} position={[-5, 1, 1]} scale={[5, 5, 1]} />
        </Environment>
        <group rotation={[0, f * 0.02 - 0.4, 0]}>
          <RoundedBox args={[1.6, 1.2, 1.6]} radius={0.08} smoothness={6} position={[0, 0.6, 0]} castShadow>
            <meshPhysicalMaterial color="#2F426C" roughness={0.45} clearcoat={0.3} />
          </RoundedBox>
          <RoundedBox args={[0.32, 1.24, 1.64]} radius={0.04} position={[0, 0.6, 0]}>
            <meshPhysicalMaterial color="#FFCC00" roughness={0.3} metalness={0.1} />
          </RoundedBox>
          <mesh position={[0.2, 1.4, 0]} rotation={[0, 0, 0.6]} castShadow>
            <torusGeometry args={[0.28, 0.09, 24, 48]} />
            <meshPhysicalMaterial color="#E39801" roughness={0.35} />
          </mesh>
          <mesh position={[-0.2, 1.4, 0]} rotation={[0, 0, -0.6]} castShadow>
            <torusGeometry args={[0.28, 0.09, 24, 48]} />
            <meshPhysicalMaterial color="#E39801" roughness={0.35} />
          </mesh>
        </group>
        <ContactShadows position={[0, 0, 0]} opacity={0.35} scale={8} blur={2.6} far={3} frames={1} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
