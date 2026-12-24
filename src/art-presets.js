// Public-domain sources, downloaded at build time and bundled locally as optimized WebP.
export const ART_PRESETS = Object.freeze([
  {
    id: 'greatwave',
    name: '큰 파도',
    creator: '가쓰시카 호쿠사이',
    source: 'https://commons.wikimedia.org/wiki/File:The_Great_Wave_off_Kanagawa.jpg',
    license: 'Public Domain Mark 1.0',
    url: 'assets/art/greatwave.webp',
  },
  {
    id: 'starrynight',
    name: '별이 빛나는 밤',
    creator: '빈센트 반 고흐',
    source:
      'https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg',
    license: 'Public Domain Mark 1.0',
    url: 'assets/art/starrynight.webp',
  },
  {
    id: 'monalisa',
    name: '모나리자',
    creator: '레오나르도 다 빈치',
    source: 'https://commons.wikimedia.org/wiki/File:Mona_Lisa.jpg',
    license: 'Public Domain Mark 1.0',
    url: 'assets/art/monalisa.webp',
  },
  {
    id: 'grandejatte',
    name: '그랑드자트섬',
    creator: '조르주 쇠라',
    source:
      'https://commons.wikimedia.org/wiki/File:A_Sunday_on_La_Grande_Jatte,_Georges_Seurat,_1884.jpg',
    license: 'Public Domain Mark 1.0',
    url: 'assets/art/grandejatte.webp',
  },
  {
    id: 'irises',
    name: '아이리스',
    creator: '빈센트 반 고흐',
    source: 'https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Irises_(1889).jpg',
    license: 'Public Domain Mark 1.0',
    url: 'assets/art/irises.webp',
  },
  {
    id: 'waterlilies',
    name: '수련',
    creator: '클로드 모네',
    source:
      'https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Water_Lilies_-_1933.1157_-_Art_Institute_of_Chicago.jpg',
    license: 'Public Domain Mark 1.0',
    url: 'assets/art/waterlilies.webp',
  },
  {
    id: 'bluemarble',
    name: '블루 마블',
    creator: 'NASA · 아폴로 17',
    source: 'https://commons.wikimedia.org/wiki/File:The_Earth_seen_from_Apollo_17.jpg',
    license: 'US Government Public Domain',
    url: 'assets/art/bluemarble.webp',
  },
]);
export const ART_BY_ID = Object.freeze(Object.fromEntries(ART_PRESETS.map((a) => [a.id, a])));
export const DEFAULT_ART_BY_MODE = Object.freeze({ strips: 'greatwave', tiles: 'monalisa' });
