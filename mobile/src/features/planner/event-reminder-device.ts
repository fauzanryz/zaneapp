import type { PlannerEvent } from '@/features/planner/types';

export async function syncEventReminders(
  _events: PlannerEvent[],
  _promptPermission: boolean
): Promise<number> {
  return 0;
}
