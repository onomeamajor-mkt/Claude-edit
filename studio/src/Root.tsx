import { Composition } from "remotion";
import { MyComposition } from "./Composition";
import { Playbook } from "./Playbook";
import { SantaCall } from "./SantaCall";
import { Test3D } from "./Test3D";
import { NervousPassport } from "./Passport3D";
import { PopupBook } from "./PopupBook";
import { PopupBookFast } from "./PopupBookFast";
import { PopupBookGuide } from "./PopupBookGuide";
import { FlatLay, FL_DURATION } from "./FlatLay";
import { BeatAd, BEAT_AD_DURATION } from "./BeatAd";
import { BeatAdVO, BEAT_AD_VO_DURATION } from "./BeatAdVO";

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
      <Composition
        id="DenvikSantaCall"
        component={SantaCall}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ music: "music/bed.wav" as string | null }}
      />
      <Composition id="Test3D" component={Test3D} durationInFrames={60} fps={30} width={1080} height={1920} />
      <Composition
        id="DenvikNervousPassport"
        component={NervousPassport}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ music: "music/bed.wav" as string | null }}
      />
      <Composition
        id="DenvikPopupBook"
        component={PopupBook}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ music: "music/book.wav" as string | null }}
      />
      <Composition
        id="DenvikPopupBookFast"
        component={PopupBookFast}
        durationInFrames={600}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ music: "music/travel.wav" as string | null }}
      />
      <Composition
        id="DenvikPlaybookGuide"
        component={PopupBookGuide}
        durationInFrames={720}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ music: "music/travel24.wav" as string | null }}
      />
      <Composition
        id="DenvikFlatLay"
        component={FlatLay}
        durationInFrames={FL_DURATION}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ music: "music/travel24.wav" as string | null }}
      />
      <Composition
        id="DenvikBeatAd"
        component={BeatAd}
        durationInFrames={BEAT_AD_DURATION}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ music: "music/pop.wav" as string | null }}
      />
      <Composition
        id="DenvikBeatAdVO"
        component={BeatAdVO}
        durationInFrames={BEAT_AD_VO_DURATION}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ music: "music/pop195.wav" as string | null }}
      />
    </>
  );
};
