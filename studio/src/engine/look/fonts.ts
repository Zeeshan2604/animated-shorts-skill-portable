// Sign/label fonts used by the canvas textures (draw.ts, town.tsx, street.tsx). Files live in public/fonts.
// Canvas text is baked into textures when the set modules are first imported, so the fonts must be loaded BEFORE
// engine/render/Video is imported (Root.tsx does that through lazyComponent).
import {staticFile} from 'remotion';

const FILES: [string, string][] = [['Archivo Black', 'fonts/ArchivoBlack-Regular.ttf'], ['Anton', 'fonts/Anton-Regular.ttf']];

export const fontsReady: Promise<void> = typeof document === 'undefined' ? Promise.resolve() : Promise.all(FILES.map(async ([family, file]) => {
  const face = new FontFace(family, `url(${staticFile(file)})`, {weight: '100 900'});
  await face.load(); document.fonts.add(face);
})).then(() => undefined);
