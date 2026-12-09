// The preview worker can run in a container with no installed fonts.
const letters = {
  P: ['110', '101', '110', '100', '100'],
  E: ['111', '100', '110', '100', '111'],
  T: ['111', '010', '010', '010', '010'],
  W: ['10001', '10001', '10101', '10101', '01010'],
  I: ['111', '010', '010', '010', '111'],
  H: ['101', '101', '111', '101', '101'],
  M: ['10001', '11011', '10101', '10001', '10001'],
  R: ['110', '101', '110', '101', '101'],
  V: ['101', '101', '101', '101', '010'],
  '·': ['000', '000', '010', '000', '000'],
} as const;
const label = 'PET WITH ME · PREVIEW';
const letterPath = [...label].flatMap((letter, position) =>
  (letters[letter as keyof typeof letters] ?? []).flatMap((row, y) =>
    [...row].flatMap((pixel, x) => pixel === '1' ? [`M${position * 12 + x * 2} ${y * 2}h2v2h-2z`] : []),
  ),
).join('');

export function portraitWatermark(width: number, height: number) {
  return Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="mark" width="270" height="86" patternUnits="userSpaceOnUse" patternTransform="rotate(-26)"><path d="${letterPath}" transform="translate(10 36)" fill="white" stroke="#17222a" stroke-width=".25" opacity=".68"/></pattern></defs><rect width="100%" height="100%" fill="url(#mark)"/></svg>`);
}
