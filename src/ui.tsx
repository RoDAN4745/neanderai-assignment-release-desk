import type { ReactNode } from 'react';
import type { Release, Status } from './releases';
import { statusMeta } from './lifecycle';
import type { Tone } from './lifecycle';

const dateOnly = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });
const dateAndTime = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });
const monthDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const dayOnly = new Intl.DateTimeFormat('en-US', { day: 'numeric', timeZone: 'UTC' });
const monthOnly = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });

/** Seeded dates are calendar days (UTC); decisions made here carry a full timestamp. */
export function formatDate(date: string) {
  return date.length > 10 ? dateAndTime.format(new Date(date)) : dateOnly.format(new Date(date));
}

export function DateLabel({ date }: { date: string }) {
  return <time dateTime={date}>{formatDate(date)}</time>;
}

export function shortDate(date: string) {
  return monthDay.format(new Date(date));
}

/** "Jan 12 – 22", "Jan 28 – Feb 3", "Jan 14" or an em dash when there are no dates. */
export function dateRange(dates: string[]) {
  if (dates.length === 0) return '—';
  const sorted = [...dates].sort();
  const first = new Date(sorted[0]);
  const last = new Date(sorted[sorted.length - 1]);
  if (sorted[0] === sorted[sorted.length - 1]) return monthDay.format(first);
  const sameMonth = monthOnly.format(first) === monthOnly.format(last);
  return `${monthDay.format(first)} – ${sameMonth ? dayOnly.format(last) : monthDay.format(last)}`;
}

/** Each status gets its own shape as well as colour, so it reads without relying on colour alone. */
export function StatusIcon({ status, label }: { status: Status; label?: boolean }) {
  const tone = statusMeta[status].tone;
  const a11y = label ? { role: 'img', 'aria-label': status } : { 'aria-hidden': true };
  return (
    <svg className="status-icon" data-tone={tone} viewBox="0 0 16 16" width="16" height="16" focusable="false" {...a11y}>
      {label && <title>{status}</title>}
      {tone === 'draft' && (
        <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.6 2.1" />
      )}
      {tone === 'review' && (
        <>
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M8 4.4a3.6 3.6 0 0 1 0 7.2Z" fill="currentColor" />
        </>
      )}
      {tone === 'changes' && (
        <>
          <circle cx="8" cy="8" r="7" fill="currentColor" />
          <path className="icon-knockout" d="M8 4.4v4.3" fill="none" strokeWidth="1.7" strokeLinecap="round" />
          <circle className="icon-knockout-fill" cx="8" cy="11.2" r="1" />
        </>
      )}
      {tone === 'approved' && (
        <>
          <circle cx="8" cy="8" r="7" fill="currentColor" />
          <path className="icon-knockout" d="M5.1 8.3l2 2 3.9-4.2" fill="none" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

/** Pill label. Tones follow the status colours; "next" is the orange highlight. */
export function Chip({ tone, size, children }: { tone: Tone | 'next'; size?: 'sm'; children: ReactNode }) {
  return (
    <span className="chip" data-tone={tone} data-size={size}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className="chip status-badge" data-tone={statusMeta[status].tone}>
      <StatusIcon status={status} />
      {status}
    </span>
  );
}

const priorityLevel = { Low: 1, Medium: 2, High: 3 } as const;

export function PriorityLabel({ priority }: { priority: Release['priority'] }) {
  const level = priorityLevel[priority];
  return (
    <span className="priority" data-priority={priority}>
      <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true" focusable="false">
        {[0, 1, 2].map((bar) => (
          <rect
            key={bar}
            x={1 + bar * 4.5}
            y={9 - bar * 3}
            width="3"
            height={4 + bar * 3}
            rx="0.8"
            fill="currentColor"
            opacity={bar < level ? 1 : 0.22}
          />
        ))}
      </svg>
      {priority}
      <span className="sr-only"> priority</span>
    </span>
  );
}

/** Each person gets a stable soft colour so they're recognisable across the app. */
function avatarHue(name: string) {
  return [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 6;
}

type AvatarSize = 'sm' | 'lg' | 'profile';

export function Avatar({ name, size }: { name: string; size?: AvatarSize }) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const self = name === 'You';
  return (
    <span
      className="avatar"
      data-size={size}
      data-self={self || undefined}
      data-hue={self ? undefined : avatarHue(name)}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

/** Overlapping avatars with a "+N" for the rest. Decorative: give the names in text nearby. */
export function AvatarStack({ names, max = 4, size }: { names: string[]; max?: number; size?: AvatarSize }) {
  const shown = names.slice(0, max);
  const extra = names.length - shown.length;
  return (
    <span className="avatar-stack" data-size={size} aria-hidden="true">
      {shown.map((name) => (
        <Avatar key={name} name={name} size={size} />
      ))}
      {extra > 0 && <span className="avatar-more">+{extra}</span>}
    </span>
  );
}

export function ArrowIcon({ direction = 'right' }: { direction?: 'left' | 'right' }) {
  return (
    <svg
      className="arrow-icon"
      viewBox="0 0 16 16"
      width="16"
      height="16"
      aria-hidden="true"
      focusable="false"
      style={direction === 'left' ? { transform: 'scaleX(-1)' } : undefined}
    >
      <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Block "R" brand mark. */
export function LogoMark() {
  return (
    <svg className="logo-mark" viewBox="0 0 24 36" width="24" height="36" aria-hidden="true" focusable="false">
      <path
        fillRule="evenodd"
        fill="currentColor"
        d="M0 1.5C0 .67.67 0 1.5 0H13c6.2 0 10 3.6 10 9.6 0 4.1-1.9 7-5.2 8.4L24 34.2c.34.88-.31 1.8-1.25 1.8h-5.6a1.5 1.5 0 0 1-1.4-.96L10.9 19.3H7.6v15.2c0 .83-.67 1.5-1.5 1.5H1.5C.67 36 0 35.33 0 34.5zm7.6 4.9v6.7h4.9c2.2 0 3.4-1.2 3.4-3.35S14.7 6.4 12.5 6.4z"
      />
    </svg>
  );
}
