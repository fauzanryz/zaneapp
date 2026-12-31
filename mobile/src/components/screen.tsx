import type { PropsWithChildren, ReactNode } from 'react';
import { RefreshControl, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppBar } from '@/components/app-bar';
import { AmbientBackground } from '@/components/ui/ambient-background';

type ScreenProps = PropsWithChildren<{
  title: string;
  description?: string;
  className?: string;
  contentClassName?: string;
  onBack?: () => void;
  right?: ReactNode;
  onRefresh?: () => void;
  refreshing?: boolean;
}>;

export function Screen({
  title,
  description,
  className,
  contentClassName,
  onBack,
  right,
  onRefresh,
  refreshing = false,
  children,
}: ScreenProps) {
  return (
    <SafeAreaView className={`flex-1 bg-background ${className ?? ''}`} edges={['top']}>
      <AmbientBackground />
      <ScrollView
        className="flex-1"
        contentContainerClassName={`mx-auto w-full max-w-[720px] gap-6 px-5 pb-28 pt-5 ${contentClassName ?? ''}`}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              colors={['#0F2F52']}
              onRefresh={onRefresh}
              refreshing={refreshing}
              tintColor="#0F2F52"
            />
          ) : undefined
        }
        showsVerticalScrollIndicator={false}>
        <AppBar onBack={onBack} right={right} subtitle={description} title={title} />
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
