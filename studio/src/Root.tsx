// Registers the video chosen by the VIDEO env var (render.command asks). Story = src/videos/<VIDEO>/.
import {Composition} from 'remotion';
import {TOTAL} from './engine/core/clock';
import {fontsReady} from './engine/look/fonts';
const VideoAfterFonts = () => fontsReady.then(() => import('./engine/render/Video')).then((m) => ({default: m.Video}));
export const Root = () => (<>
  <Composition id="Video" lazyComponent={VideoAfterFonts} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
  <Composition id="Preview" lazyComponent={VideoAfterFonts} durationInFrames={TOTAL} fps={30} width={540} height={960} />
</>);
