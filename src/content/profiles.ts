import baseAttributes from '../../shared/tribute-attributes.json';

export const attributeLabels = ['Swimming', 'Physical strength', 'Combat', 'Speed', 'Camouflage'] as const;

type Profile = {
  district: number;
  industry: string;
  description: string;
  crest: string;
  mentor: { name: string; district: number; portrait: string; speech: string };
  attributes: readonly number[];
};

export const profiles = {
  sthefanie: {
    district: 4,
    industry: 'Fishing',
    description: 'District 4 lies near the ocean and supplies fish and seafood to the Capitol.',
    crest: new URL('../assets/district-4.webp', import.meta.url).href,
    mentor: {
      name: 'Mags', district: 4,
      portrait: new URL('../assets/mags.webp', import.meta.url).href,
      speech: "My name is Mags. I'm a victor from District 4. I'll be your mentor from now on.",
    },
    attributes: baseAttributes.sthefanie,
  },
  kethelem: {
    district: 7,
    industry: 'Lumber',
    description: 'District 7 is known for its forests and supplies wood, paper and other forest products to the Capitol.',
    crest: new URL('../assets/district-7.webp', import.meta.url).href,
    mentor: {
      name: 'Wiress', district: 3,
      portrait: new URL('../assets/wiress.webp', import.meta.url).href,
      speech: "My name is Wiress. I'm a victor from District 3. I'll be your mentor starting today.",
    },
    attributes: baseAttributes.kethelem,
  },
  wagner: {
    district: 9,
    industry: 'Grain',
    description: 'District 9 is known for its fields and supplies grains such as wheat to the Capitol.',
    crest: new URL('../assets/district-9.webp', import.meta.url).href,
    mentor: {
      name: 'Beetee', district: 3,
      portrait: new URL('../assets/beetee.webp', import.meta.url).href,
      speech: "My name is Beetee. I'm a victor from District 3. I'll be your mentor through the games.",
    },
    attributes: baseAttributes.wagner,
  },
} as const satisfies Record<string, Profile>;

export type ProfileId = keyof typeof profiles;
