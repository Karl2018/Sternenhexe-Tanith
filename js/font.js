// 5x7 pixel font, one byte per column (bit 0 = top), ASCII 32..90.
const DATA =
  '000000000000005F00000007000700147F147F14242A7F2A12231308646236495620500008070300001C2241000041221C00' +
  '2A1C7F1C2A08083E080800807030000808080808000060600020100804023E5149453E00427F4000724949494621414' +
  '94D331814127F1027454545393C4A49493141211109073649494936464949291E00001400000040340000000814224114' +
  '14141414004122140802015909063E415D594E7C1211127C7F494949363E414141227F4141413E7F494949417F09090901' +
  '3E414151737F0808087F00417F41002040413F017F081422417F404040407F021C027F7F0408107F3E4141413E7F0909' +
  '09063E4151215E7F0919294626494949320301' + '7F01033F4040403F1F2040201F3F4038403F63140814630304780403' + '6159494D43';

const COLS = DATA.match(/../g).map(h => parseInt(h, 16));
const sheets = new Map();

function sheet(colour) {
  let c = sheets.get(colour);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = COLS.length + 5; c.height = 8;
  const g = c.getContext('2d');
  g.fillStyle = colour;
  COLS.forEach((bits, x) => { for (let y = 0; y < 8; y++) if (bits >> y & 1) g.fillRect(x, y, 1, 1); });
  sheets.set(colour, c);
  return c;
}

export const textWidth = (s, scale = 1) => (String(s).length * 6 - 1) * scale;

// align: 0 left, 0.5 centre, 1 right
export function text(ctx, str, x, y, colour = '#cfc6b4', align = 0, scale = 1, shadow = '#0a080c') {
  str = String(str).toUpperCase();
  x = Math.round(x - textWidth(str, scale) * align);
  if (shadow) blit(ctx, sheet(shadow), str, x + scale, y + scale, scale);
  blit(ctx, sheet(colour), str, x, y, scale);
}

function blit(ctx, img, str, x, y, s) {
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i) - 32;
    if (c > 0 && c < COLS.length / 5) ctx.drawImage(img, c * 5, 0, 5, 8, x + i * 6 * s, y, 5 * s, 8 * s);
  }
}
