import { stationIds, type StationId } from '../api/contracts';
import assetPanacheEncounter from '../assets/panache-encounter.webp';
import assetPanacheApproved from '../assets/panache-approved.webp';
import assetPanacheEscaped from '../assets/panache-escaped.webp';
import assetSilkaEncounter from '../assets/silka-encounter.webp';
import assetSilkaApproved from '../assets/silka-approved.webp';
import assetSilkaEscaped from '../assets/silka-escaped.webp';
import assetMaritteEncounter from '../assets/maritte-encounter.webp';
import assetMaritteApproved from '../assets/maritte-approved.webp';
import assetMaritteEscaped from '../assets/maritte-escaped.webp';
export const ordinalItems = [
  'January is the _____ (1st) month of the year.',
  'My classroom is on the _____ (2nd) floor.',
  'March is the _____ (3rd) month of the year.',
  'Today is my _____ (12th) birthday.',
  'She finished the race in _____ (5th) place.',
  'Christmas is on the _____ (25th) of December.',
  'August is the _____ (8th) month of the year.',
] as const;

export const stationContent = {
  sword: {
    label: 'Sword', speaker: 'Panache', reward: 'combat',
    introduction: 'You find Panache from District 1 on your way to the swords.',
    speech: "Do you think you're stronger than me? Try.",
    decline: 'Run away', accept: 'Fight him back', success: 'You won.', refusal: 'He intimidated you.',
    title: 'Ordinal numbers', instructions: 'Complete the sentences with the correct ordinal numbers. Write them in words.',
    items: ordinalItems,
    portraits: {
      encounter: assetPanacheEncounter.src,
      approved: assetPanacheApproved.src,
      escaped: assetPanacheEscaped.src,
    },
  },
  axe: {
    label: 'Axe', speaker: 'Silka', reward: 'combat',
    introduction: 'You find Silka from District 1 on your way to the axes.',
    speech: "Back off. You don't even know how to use these.",
    decline: 'Go back and give up', accept: 'Intimidate her back',
    success: 'She left you alone.', refusal: 'She intimidated you.',
    title: 'What or which', instructions: 'Complete the sentences with WHAT or WHICH.',
    items: [
      '_____ is your favorite animal?',
      '_____ color do you prefer, blue or red?',
      '_____ do you usually eat for breakfast?',
      '_____ of these two books do you want to read?',
      "_____ is your mother's name?",
      '_____ T-shirt do you like more, the black one or the white one?',
      '_____ are you doing right now?',
    ],
    portraits: {
      encounter: assetSilkaEncounter.src,
      approved: assetSilkaApproved.src,
      escaped: assetSilkaEscaped.src,
    },
  },
  trident: {
    label: 'Trident', speaker: 'Maritte', reward: 'camouflage',
    introduction: 'You find Maritte, your ally from District 4, on your way to training.',
    speech: 'Do you want to train camouflage together?',
    decline: 'Train alone', accept: 'Train with her',
    success: 'You train together.', refusal: 'You train alone.',
    title: 'Days of the week', instructions: 'Answer the questions about the days of the week.',
    items: [
      'How many days are there in a week?',
      'What day comes after Monday?',
      'What day comes before Friday?',
      'What day comes between Tuesday and Thursday?',
      'What are the two days of the weekend?',
      'If today is Wednesday, what day is tomorrow?',
      'If today is Saturday, what day was yesterday?',
    ],
    portraits: {
      encounter: assetMaritteEncounter.src,
      approved: assetMaritteApproved.src,
      escaped: assetMaritteEscaped.src,
    },
  },
} as const;

export function isStation(scene: string): scene is StationId {
  return stationIds.some((id) => id === scene);
}
