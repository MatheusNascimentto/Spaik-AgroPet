import React from 'react';
import {AbsoluteFill, Composition, Img, interpolate, registerRoot, staticFile, useCurrentFrame} from 'remotion';

const duration = 240;

function HeroLoop({mobile}) {
  const frame = useCurrentFrame();
  const phase = Math.sin(Math.PI * frame / (duration - 1));
  const interior = interpolate(frame, [53, 70, 123, 139], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const aquarium = interpolate(frame, [123, 139, 185, 202], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const size = {height: '100%', width: '100%', objectFit: 'cover'};

  return (
    <AbsoluteFill style={{backgroundColor: '#075063', overflow: 'hidden'}}>
      <Img src={staticFile('media/fachada.webp')} style={{...size, objectPosition: mobile ? '56% center' : 'center', transform: `scale(${1.01 + phase * .09})`}} />
      <AbsoluteFill style={{opacity: interior}}>
        <Img src={staticFile('media/interior.webp')} style={{...size, transform: `scale(${1.01 + phase * .09})`}} />
      </AbsoluteFill>
      <AbsoluteFill style={{opacity: aquarium}}>
        <Img src={staticFile('media/aquarismo.webp')} style={{...size, objectPosition: mobile ? '60% center' : 'center', transform: `scale(${1.02 + phase * .12})`}} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function Root() {
  return <>
    <Composition id="HeroDesktop" component={HeroLoop} fps={30} durationInFrames={duration} width={1280} height={720} defaultProps={{mobile: false}} />
    <Composition id="HeroMobile" component={HeroLoop} fps={30} durationInFrames={duration} width={720} height={900} defaultProps={{mobile: true}} />
  </>;
}

registerRoot(Root);
