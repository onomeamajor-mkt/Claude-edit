import { Composition } from "remotion";
import { MyComposition } from "./Composition";
import { Playbook } from "./Playbook";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <Composition
        id="DenvikPlaybook"
        component={Playbook}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
