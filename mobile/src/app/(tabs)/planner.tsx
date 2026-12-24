import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';

import { EventSection } from '@/components/planner/event-section';
import { HabitSection } from '@/components/planner/habit-section';
import { NoteSection } from '@/components/planner/note-section';
import { PlannerScreen } from '@/components/planner/planner-screen';
import { Screen } from '@/components/screen';

export default function PlannerRoute() {
  const router = useRouter();
  const [reloadKey, setReloadKey] = useState(0);

  const onTasksChanged = useCallback(() => {
    setReloadKey((current) => current + 1);
  }, []);

  const onClose = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    }
  }, [router]);

  return (
    <Screen title="Planner" contentClassName="pb-0">
      <PlannerScreen
        onClose={onClose}
        onTasksChanged={onTasksChanged}
        isModal={false}
        key={reloadKey}
      />
      <EventSection />
      <NoteSection />
      <HabitSection />
    </Screen>
  );
}