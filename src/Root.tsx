import React from "react";
import {Composition} from "remotion";
import {ThreeShort} from "./videos/three/Three";
const DEFS=[{id:"BlueTeeth",frames:570},{id:"HugDreams",frames:795},{id:"LastBite",frames:540}];
export const RemotionRoot:React.FC=()=>(<>{DEFS.map(d=>(<Composition key={d.id} id={d.id} component={()=><ThreeShort id={d.id}/>} durationInFrames={d.frames} fps={30} width={1080} height={1920}/>))}</>);
