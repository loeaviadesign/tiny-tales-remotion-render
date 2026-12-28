import React from "react";
import { Composition } from "remotion";
import { FiveShort } from "./videos/five/Five";
import { STORIES } from "./videos/five/stories";

export const RemotionRoot: React.FC = () => (
  <>
    {STORIES.map((def) => (
      <Composition key={def.id} id={def.id} component={() => <FiveShort def={def} />}
        durationInFrames={def.frames} fps={30} width={1080} height={1920} />
    ))}
  </>
);
