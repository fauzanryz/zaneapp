import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SymbolView } from '@/components/ui/icon';

import { EventSection } from '@/components/planner/event-section';
import { HabitSection } from '@/components/planner/habit-section';
import { NoteSection } from '@/components/planner/note-section';
import { PlannerScreen } from '@/components/planner/planner-screen';
import { Screen } from '@/components/screen';
import { useAuth } from '@/contexts/use-auth';
import { subscribeUserRealtime } from '@/lib/realtime';

import { Text } from '@/components/ui/text';
type PlannerTab = 'tasks' | 'events' | 'notes' | 'habits';

type IconName = React.ComponentProps<typeof SymbolView>['name'];

const plannerTabs: { key: PlannerTab; label: string; icon: IconName }[] = [
  {
    key: 'tasks',
    label: 'Tugas',
    icon: { ios: 'checklist', android: 'checklist', web: 'checklist' },
  },
  {
    key: 'events',
    label: 'Agenda',
    icon: { ios: 'calendar', android: 'calendar_month', web: 'calendar_month' },
  },
  {
    key: 'notes',
    label: 'Catatan',
    icon: { ios: 'note.text', android: 'sticky_note_2', web: 'sticky_note_2' },
  },
  {
    key: 'habits',
    label: 'Kebiasaan',
    icon: { ios: 'repeat', android: 'repeat', web: 'repeat' },
  },
];

export default function PlannerRoute() {
  const router = useRouter();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [reloadKey, setReloadKey] = useState(0);
  const [activeTab, setActiveTab] = useState<PlannerTab>('tasks');

  const onTasksChanged = useCallback(() => {
    setReloadKey((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!userId) {
      return;
    }
    let timer: ReturnType<typeof setTimeout> | null = null;
    const unsubscribe = subscribeUserRealtime(userId, () => {
      if (timer) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => setReloadKey((current) => current + 1), 800);
    });
    return () => {
      if (timer) {
        clearTimeout(timer);
      }
      unsubscribe();
    };
  }, [userId]);

  const onClose = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    }
  }, [router]);

  return (
    <Screen title="Planner" contentClassName="pb-0">
      <View
        accessibilityRole="tablist"
        className="h-12 flex-row items-center gap-1 rounded-full border border-border bg-card p-1">
        {plannerTabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Pressable
              accessibilityLabel={tab.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              className={`h-full flex-1 flex-row items-center justify-center gap-1.5 rounded-full px-2 active:opacity-80 ${
                isActive ? 'bg-brand' : ''
              }`}
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}>
              <SymbolView
                filled={isActive}
                name={tab.icon}
                size={17}
                tintColor={isActive ? '#FFFFFF' : '#636E7B'}
              />
              <Text
                className={`text-[12px] ${
                  isActive ? 'font-semibold text-primary-foreground' : 'font-medium text-muted-foreground'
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
