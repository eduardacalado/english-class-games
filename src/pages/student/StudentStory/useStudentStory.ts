import { useEffect, useRef, useState } from 'react';
import { profiles } from '../../../content/profiles';
import type { StudentSession, StoryAction } from '../../../api/contracts';

export function useStudentStory(student: StudentSession, onAdvance: (destination?: StoryAction) => Promise<void>) {
  const { name, profileId, scene } = student;
  const profile = profiles[profileId];
  const title = useRef<HTMLHeadingElement>(null);
  const [busy, setBusy] = useState(false);
  const station = student.availableStation;
  const completed = student.completedStations.includes(station);
  useEffect(() => { title.current?.focus(); }, [scene, student.interview?.position]);

  async function advance(destination?: StoryAction) {
    setBusy(true);
    try {
      await onAdvance(destination);
    } finally {
      setBusy(false);
    }
  }

  return { name, scene, profile, title, busy, station, completed, advance };
}
