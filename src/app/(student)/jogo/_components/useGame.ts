'use client';

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getStudentJourney } from '@/http/operations';
import type { Scene, StudentJourney, StoryAction } from '@/http/contracts';
import { useStudentRoute } from '../../_components/useStudentRoute';
import { gamePath } from './gameRoutes';

export const GameContext = createContext<ReturnType<typeof useGameSession> | null>(null);

export function useGameSession() {
  const router = useRouter();
  const { student, loading, busy, error, studentOffline, advance, logout, updateArenaProgress } = useStudentRoute('/jogo');
  const [journal, setJournal] = useState<{ currentScene: Scene; journey: StudentJourney }>();
  const [journeyError, setJourneyError] = useState(false);
  const stationDrafts = useRef(new Map<number, Record<number, string>>()).current;
  const scene = student?.scene;

  useEffect(() => {
    let active = true;
    if (!scene) {
      setJournal(undefined);
      stationDrafts.clear();
      setJourneyError(false);
      return;
    }
    setJourneyError(false);
    getStudentJourney().then((result) => {
      if (active) setJournal({ currentScene: scene, journey: result });
    }).catch(() => {
      if (active) setJourneyError(true);
    });
    return () => { active = false; };
  }, [scene, stationDrafts]);

  async function advanceGame(action?: StoryAction) {
    if (!student) return;
    const next = await advance(student, action);
    if (next && next !== student.scene) router.push(gamePath(next));
  }

  return {
    student, loading, busy, error, studentOffline, logout, stationDrafts, updateArenaProgress,
    journey: journal?.journey, journeyReady: journal?.currentScene === scene, journeyError, advanceGame,
  };
}

export function useGame() {
  const game = useContext(GameContext);
  if (!game) throw new Error('Game context is required.');
  return game;
}
