// Tee & Timber Curling Club — shared measurements and club colours.
// The sheet runs left to right: hack at the west end, house at the east.
export const W = 1280;
export const H = 720;

export const SHEET = { x: 56, y: 104, w: 1168, h: 512 };
export const CENTRE_Y = SHEET.y + SHEET.h / 2;          // 360
export const HACK_X = 168;
export const HOUSE_X = 1012;
export const HOUSE_R = 152;                              // outer ring radius
export const RING_RADII = [152, 104, 58, 20];            // blue, white, red, button
export const NEAR_HOG_X = 372;
export const FAR_HOG_X = 806;
export const TEE_X = HOUSE_X;
export const BACK_X = 1188;
export const STONE_R = 17;
export const CREST_X = 566;                              // painted club crest, mid-sheet

export const ENDS = 4;
export const STONES_PER_END = 6;                         // per team, alternating
export const FRICTION = 52;                              // px/s^2 on pebbled ice
export const SWEPT_FRICTION = 27;                        // polished by the brushes
export const RESTITUTION = 0.92;                         // granite on granite

export const TEAMS = {
  you:   { key: 'you',   name: 'YOU',   club: 'Tee & Timber', cap: '#c62f3b', capDark: '#8e1f29',
           capLight: '#ef7d84', coat: '#7a2e35', scarf: '#e8b34b' },
  rival: { key: 'rival', name: 'RIVAL', club: 'Frost & Fir',  cap: '#e5a812', capDark: '#a97608',
           capLight: '#ffd968', coat: '#2e4a5a', scarf: '#c62f3b' },
};

export const COL = {
  ink: '#17242f', paper: '#f6ecd8', brass: '#c9a24b', brassLight: '#ecd28a',
  timber: '#4a3421', timberDark: '#33241a', felt: '#1d3a34',
  iceTop: '#eaf6fb', iceMid: '#cfe9f4', iceLow: '#a9d2e6',
  lineRed: '#c0392b', lineBlue: '#2b5ea7', lineInk: 'rgba(23,36,47,.55)',
};
