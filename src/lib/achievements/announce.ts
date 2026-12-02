/**
 * Unlock announcements: a tiny in-memory queue between the places that know
 * an achievement was just earned and the one toast that shows it.
 *
 * Nothing here is persisted and nothing leaves the device. Announcements are
 * a view of an unlock that has already been recorded by the achievements
 * store; dropping one (for example on reload) never loses the achievement.
 */

export interface AchievementAnnouncement {
  id: string;
  title: string;
  description: string;
}

type Listener = (queue: readonly AchievementAnnouncement[]) => void;

let queue: AchievementAnnouncement[] = [];
const listeners = new Set<Listener>();

function emit() {
  for (const listener of listeners) listener(queue);
}

/** Queue an unlock for the toast. The same id is never queued twice at once. */
export function announceAchievement(announcement: AchievementAnnouncement): void {
  if (queue.some((entry) => entry.id === announcement.id)) return;
  queue = [...queue, announcement];
  emit();
}

/** Remove the announcement the toast has finished showing. */
export function dismissAchievementAnnouncement(id: string): void {
  const next = queue.filter((entry) => entry.id !== id);
  if (next.length === queue.length) return;
  queue = next;
  emit();
}

export function getAchievementAnnouncements(): readonly AchievementAnnouncement[] {
  return queue;
}

export function subscribeAchievementAnnouncements(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Test helper: start from an empty queue. */
export function resetAchievementAnnouncements(): void {
  queue = [];
  emit();
}
