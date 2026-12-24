import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { EventSection } from '@/components/planner/event-section';
import { HabitSection } from '@/components/planner/habit-section';
import { NoteSection } from '@/components/planner/note-section';
import { PlannerScreen } from '@/components/planner/planner-screen';
import { Screen } from '@/components/screen';

type PlannerTab = 'tasks' | 'events' | 'notes' | 'habits';

const plannerTabs: { key: PlannerTab; label: string }[] = [
  { key: 'tasks', label: 'Tugas' },
  { key: 'events', label: 'Agenda' },
  { key: 'notes', label: 'Catatan' },
  { key: 'habits', label: 'Kebiasaan' },
];

export default function PlannerRoute() {
  const router = useRouter();
  const [reloadKey, setReloadKey] = useState(0);
  const [activeTab, setActiveTab] = useState<PlannerTab>('tasks');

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
      <View
        accessibilityRole="tablist"
        className="flex-row gap-1 rounded-xl bg-secondary p-1">
        {plannerTabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              className={`flex-1 items-center justify-center rounded-lg py-2.5 active:opacity-80 ${
                isActive ? 'bg-card' : ''
              }`}
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}>
              <Text
                className={`text-[13px] ${
                  isActive
                    ? 'font-semibold text-foreground'
                    : 'font-medium text-muted-foreground'
                }`}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {activeTab === 'tasks' ? (
        <PlannerScreen
          onClose={onClose}
          onTasksChanged={onTasksChanged}
          isModal={false}
          key={reloadKey}
        />
      ) : null}
      {activeTab === 'events' ? <EventSection /> : null}
      {activeTab === 'notes' ? <NoteSection /> : null}
      {activeTab === 'habits' ? <HabitSection /> : null}
    </Screen>
  );
}
