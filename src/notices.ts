import { useSyncExternalStore } from 'react';
import { releases } from './releases';
import type { Decision, Release } from './releases';
import { currentStatus } from './reviews';
import type { Reviews } from './reviews';

/**
 * Notifications are built from data the app already has: a review request for every
 * release waiting on you, the seeded feedback, and the decisions made in this browser.
 */
export type NoticeKind = 'request' | 'comment' | 'decision';

export interface Notice {
  id: string;
  kind: NoticeKind;
  release: Release;
  actor: string;
  /** When it happened. A review request has no recorded time, so it carries its due date. */
  date: string;
  text?: string;
  decision?: Decision;
}

export interface NoticeGroup {
  priority: Release['priority'];
  notices: Notice[];
}

const priorityOrder: Release['priority'][] = ['High', 'Medium', 'Low'];

/** Requests come first (soonest due), then your decisions, then feedback, each newest first. */
const kindRank: Record<NoticeKind, number> = { request: 0, decision: 1, comment: 2 };

function byTime(a: Notice, b: Notice) {
  const rank = kindRank[a.kind] - kindRank[b.kind];
  if (rank !== 0) return rank;
  const order = a.kind === 'request' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date);
  return order || a.id.localeCompare(b.id);
}

export function buildNotices(reviews: Reviews): NoticeGroup[] {
  const notices: Notice[] = [];
  releases.forEach((release) => {
    if (currentStatus(release, reviews) === 'Pending review') {
      notices.push({ id: `request:${release.id}`, kind: 'request', release, actor: release.owner, date: release.reviewDate });
    }
    release.comments.forEach((comment, index) => {
      notices.push({
        id: `comment:${release.id}:${index}`,
        kind: 'comment',
        release,
        actor: comment.author,
        date: comment.date,
        text: comment.text,
      });
    });
    (reviews[release.id] ?? []).forEach((review, index) => {
      notices.push({
        id: `decision:${release.id}:${index}`,
        kind: 'decision',
        release,
        actor: 'You',
        date: review.date,
        text: review.text || undefined,
        decision: review.decision,
      });
    });
  });

  return priorityOrder
    .map((priority) => ({
      priority,
      notices: notices.filter((notice) => notice.release.priority === priority).sort(byTime),
    }))
    .filter((group) => group.notices.length > 0);
}

/** Your own decisions never count as new. */
export function canBeNew(notice: Notice) {
  return notice.kind !== 'decision';
}

/* Which notifications have been seen, kept in this browser like the reviews. */
const seenKey = 'release-desk-seen-v1';

function readSeen(): ReadonlySet<string> {
  try {
    const value = JSON.parse(window.localStorage.getItem(seenKey) ?? '[]');
    return new Set(Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

let seen = readSeen();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

window.addEventListener('storage', (event) => {
  if (event.key === seenKey || event.key === null) {
    seen = readSeen();
    listeners.forEach((listener) => listener());
  }
});

function saveSeen(next: ReadonlySet<string>) {
  seen = next;
  try {
    if (next.size > 0) window.localStorage.setItem(seenKey, JSON.stringify([...next]));
    else window.localStorage.removeItem(seenKey);
  } catch {
    // Keep working when the browser blocks storage.
  }
  listeners.forEach((listener) => listener());
}

export function useSeen() {
  return useSyncExternalStore(subscribe, () => seen);
}

export function markSeen(ids: string[]) {
  if (ids.every((id) => seen.has(id))) return;
  saveSeen(new Set([...seen, ...ids]));
}

export function resetSeen() {
  saveSeen(new Set());
}
