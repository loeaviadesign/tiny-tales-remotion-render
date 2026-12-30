import React from "react";
import { Composition } from "remotion";
import { DoorwayStrong } from "./videos/strong/DoorwayStrong";
export const RemotionRoot: React.FC = () => (
  <Composition id="DoorwayStrong" component={DoorwayStrong} durationInFrames={765} fps={30} width={1080} height={1920} />
);
