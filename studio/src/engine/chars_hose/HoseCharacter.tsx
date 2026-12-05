// HOSE characters: React Three Fiber wrapper used by render/Video.tsx. The figure is created once and updated in place on every
// frame (deterministic: the pose is a pure function of the frame), so Remotion can render frames in any order.
import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {HoseFigure} from './figure';
import type {HosePersonP} from './types';

export const HoseCharacter: React.FC<{c: HosePersonP; f: number; cam: THREE.Vector3; vel?: THREE.Vector3 | null}> = ({c, f, cam, vel}) => {
  const fig = useMemo(() => new HoseFigure(), []);
  useEffect(() => () => fig.dispose(), [fig]);
  fig.update(c, f, cam, vel);
  return <primitive object={fig.group} />;
};
