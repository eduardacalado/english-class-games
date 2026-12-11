import type { ReactElement } from 'react';
import type { StoryAction, ProfileId } from '@/http/contracts';
import type { profiles } from '@/content/profiles';

export type StoryHeading = (text: string) => ReactElement;
export type StoryNext = (label: string, destination?: StoryAction) => ReactElement | null;
export type TributeProfileDetails = (typeof profiles)[ProfileId];
