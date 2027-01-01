import { releases } from './releases';
import type { Release, Status } from './releases';
import { currentStatus } from './reviews';
import type { Reviews } from './reviews';

/**
 * Order statuses by how much they need the reviewer's attention,
 * so the list always leads with work that is waiting on someone.
 */
export const statusOrder: Status[] = ['Pending review', 'Changes requested', 'Draft', 'Approved'];

export type Tone = 'review' | 'changes' | 'draft' | 'approved';

interface StatusMeta {
  tone: Tone;
  /** Who the status is waiting on, shown next to list groups. */
  groupHint: string;
}

export const statusMeta: Record<Status, StatusMeta> = {
  'Pending review': {
    tone: 'review',
    groupHint: 'Waiting on you',
  },
  'Changes requested': {
    tone: 'changes',
    groupHint: 'Waiting on owners',
  },
  Draft: {
    tone: 'draft',
    groupHint: 'Not yet submitted',
  },
  Approved: {
    tone: 'approved',
    groupHint: 'Ready to ship',
  },
};

/** Product areas in the sample data, for the sidebar's area filter. */
export const areas = [...new Set(releases.map((release) => release.area))].sort();

/** Everyone who owns a release. */
export const owners = [...new Set(releases.map((release) => release.owner))];

export function statusCounts(reviews: Reviews) {
  const counts = Object.fromEntries(statusOrder.map((status) => [status, 0])) as Record<Status, number>;
  releases.forEach((release) => {
    counts[currentStatus(release, reviews)] += 1;
  });
  return counts;
}

/** People other than the owner who have left feedback or a decision on a release. */
export function feedbackFrom(release: Release, reviews: Reviews) {
  const authors = [...release.comments, ...(reviews[release.id] ?? [])].map((entry) => entry.author);
  return [...new Set(authors)].filter((author) => author !== release.owner);
}

export type Actor = 'you' | 'owner' | 'none';

export interface NextStep {
  actor: Actor;
  title: string;
  detail: string;
}

export function firstName(name: string) {
  return name.split(' ')[0];
}

/** Plain-language summary of where a release is and who needs to act next. */
export function nextStep(release: Release, status: Status): NextStep {
  switch (status) {
    case 'Pending review':
      return {
        actor: 'you',
        title: 'Waiting for your review',
        detail: `${release.owner} submitted this release. Read the context and feedback, then approve it or request changes.`,
      };
    case 'Changes requested':
      return {
        actor: 'owner',
        title: `Waiting on ${release.owner}`,
        detail: `${firstName(release.owner)} needs to address the requested changes before this release can be approved.`,
      };
    case 'Draft':
      return {
        actor: 'owner',
        title: 'Still in draft',
        detail: `${release.owner} hasn’t submitted this release for review yet. You can still leave feedback or a decision.`,
      };
    case 'Approved':
      return {
        actor: 'none',
        title: 'Approved and ready to ship',
        detail: 'Review is complete. No one needs to act on this release.',
      };
  }
}

export function byReviewDate(a: Release, b: Release) {
  return a.reviewDate.localeCompare(b.reviewDate) || a.id.localeCompare(b.id);
}

export function pendingReleases(reviews: Reviews, excludeId?: string) {
  return releases
    .filter((release) => release.id !== excludeId && currentStatus(release, reviews) === 'Pending review')
    .sort(byReviewDate);
}

/**
 * Most release contexts end with a sentence describing what the review covers.
 * Pull that sentence out so it can be shown as the review focus. When no such
 * sentence exists, the whole context is shown as the summary.
 */
export function splitContext(context: string) {
  const sentences = context.split(/(?<=\.)\s+/);
  const index = sentences.findIndex((sentence) => /^(The|This) (review|draft) (covers|previews)\b/.test(sentence));
  if (index === -1) return { summary: context, focus: null };
  return {
    summary: sentences.filter((_, i) => i !== index).join(' '),
    focus: sentences[index],
  };
}
