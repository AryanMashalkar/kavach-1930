import React from 'react';
import { Composition } from 'remotion';
import { Main } from './Main';
import { TOTAL } from './timeline';
import { VO_TOTAL } from './vo';

export const Root: React.FC = () => (
  <>
    <Composition id="KavachCaseStudy" component={Main} durationInFrames={TOTAL} fps={30} width={1920} height={1080} defaultProps={{ bgm: true, vo: false }} />
    <Composition id="KavachCaseStudyVO" component={Main} durationInFrames={VO_TOTAL} fps={30} width={1920} height={1080} defaultProps={{ bgm: true, vo: true }} />
  </>
);
