import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { BellIcon } from './icons';
import { buildNotices, canBeNew, markSeen, useSeen } from './notices';
import type { Notice } from './notices';
import { useReviews } from './reviews';
import { Avatar, Chip, PriorityLabel, shortDate } from './ui';

const timeOnly = new Intl.DateTimeFormat('en-US', { timeStyle: 'short' });

/** Seeded dates are calendar days; a decision made here reads "Today, 3:24 PM". */
function when(date: string) {
  if (date.length <= 10) return shortDate(date);
  const value = new Date(date);
  const today = new Date().toDateString() === value.toDateString();
  return today ? `Today, ${timeOnly.format(value)}` : shortDate(date);
}

function verb(notice: Notice) {
  if (notice.kind === 'request') return 'asked you to review';
  if (notice.kind === 'decision') return notice.decision === 'Approved' ? 'approved' : 'requested changes on';
  return notice.actor === notice.release.owner ? 'replied on' : 'commented on';
}

/**
 * The bell and its panel. The panel is a native popover, so the browser handles
 * Escape, clicking outside, and returning focus to the bell.
 */
export function Notifications({ onQueue }: { onQueue: () => void }) {
  const reviews = useReviews();
  const seen = useSeen();
  const groups = buildNotices(reviews);
  const all = groups.flatMap((group) => group.notices);
  const unread = all.filter((notice) => canBeNew(notice) && !seen.has(notice.id));
  const waiting = all.filter((notice) => notice.kind === 'request').length;

  const bell = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  // What was new when the panel opened; it stays marked while the panel is open.
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());
  const latest = useRef({ unread, all });
  latest.current = { unread, all };
  // Focus before opening, and whether the panel is closing because you picked something in it.
  const before = useRef<Element | null>(null);
  const leaving = useRef(false);

  useEffect(() => {
    const element = panel.current;
    if (!element) return;

    // Sit under the bell, right edges lined up, scrolling with the page.
    const place = () => {
      const rect = bell.current?.getBoundingClientRect();
      if (!rect) return;
      element.style.setProperty('--notice-top', `${rect.bottom + window.scrollY + 10}px`);
      element.style.setProperty('--notice-right', `${document.documentElement.clientWidth - rect.right}px`);
    };
    const onBeforeToggle = (event: Event) => {
      if ((event as ToggleEvent).newState !== 'open') return;
      before.current = document.activeElement;
      leaving.current = false;
      place();
    };
    const onToggle = (event: Event) => {
      const isOpen = (event as ToggleEvent).newState === 'open';
      setOpen(isOpen);
      if (!isOpen) {
        // Picking an item or the footer hands focus to the page you land on.
        if (leaving.current) return;
        // Escape or a click outside returns to the bell, unless the click landed on another control.
        const active = document.activeElement;
        const nowhere = !active || active === document.body || active === before.current || element.contains(active);
        if (nowhere) bell.current?.focus({ preventScroll: true });
        return;
      }
      const { unread: newOnes, all: everything } = latest.current;
      setFresh(new Set(newOnes.map((notice) => notice.id)));
      markSeen(everything.filter(canBeNew).map((notice) => notice.id));
      element.focus({ preventScroll: true });
      element.querySelector('.notice-scroll')?.scrollTo({ top: 0 });
    };
    const onResize = () => {
      if (element.matches(':popover-open')) place();
    };
    const onRoute = () => {
      if (!element.matches(':popover-open')) return;
      leaving.current = true;
      element.hidePopover();
    };

    element.addEventListener('beforetoggle', onBeforeToggle);
    element.addEventListener('toggle', onToggle);
    window.addEventListener('resize', onResize);
    window.addEventListener('hashchange', onRoute);
    return () => {
      element.removeEventListener('beforetoggle', onBeforeToggle);
      element.removeEventListener('toggle', onToggle);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('hashchange', onRoute);
    };
  }, []);

  const close = () => {
    leaving.current = true;
    panel.current?.hidePopover();
  };
  let index = 0;

  return (
    <>
      <button
        ref={bell}
        type="button"
        className="icon-button bell-button"
        popoverTarget="notifications"
        aria-controls="notifications"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={unread.length > 0 ? `Notifications, ${unread.length} new` : 'Notifications'}
        data-open={open || undefined}
      >
        <BellIcon />
        {unread.length > 0 && <span className="bell-dot" aria-hidden="true" />}
      </button>

      <div
        ref={panel}
        id="notifications"
        className="notifications"
        popover="auto"
        role="dialog"
        aria-labelledby="notifications-title"
        tabIndex={-1}
      >
        <div className="notice-head">
          <div>
            <h2 id="notifications-title" className="notice-title">
              Notifications
            </h2>
            <p className="notice-sub">Highest priority first, then the most recent</p>
          </div>
          {fresh.size > 0 && <Chip tone="next" size="sm">{fresh.size} new</Chip>}
        </div>

        <div className="notice-scroll">
          {groups.length === 0 && <p className="notice-empty">You’re all caught up.</p>}
          {groups.map((group) => (
            <section key={group.priority} className="notice-group" aria-labelledby={`notice-group-${group.priority}`}>
              <h3 id={`notice-group-${group.priority}`} className="notice-group-head">
                <PriorityLabel priority={group.priority} />
                <span className="notice-group-count">{group.notices.length}</span>
              </h3>
              <ul className="notice-list">
                {group.notices.map((notice) => {
                  const isFresh = fresh.has(notice.id);
                  return (
                    <li key={notice.id} style={{ '--i': Math.min(index++, 8) } as CSSProperties}>
                      <a
                        className="notice"
                        href={`#/releases/${notice.release.id}`}
                        data-kind={notice.kind}
                        data-fresh={isFresh || undefined}
                        onClick={close}
                      >
                        <Avatar name={notice.actor} size="sm" />
                        <span className="notice-body">
                          <span className="notice-line">
                            {isFresh && <span className="sr-only">New: </span>}
                            <strong>{notice.actor}</strong> {verb(notice)} <strong>{notice.release.title}</strong>
                          </span>
                          {notice.text && <span className="notice-text">“{notice.text}”</span>}
                          <span className="notice-meta">
                            <span>{notice.release.id}</span>
                            {notice.kind === 'request' ? (
                              <Chip tone="review" size="sm">
                                Review due {shortDate(notice.date)}
                              </Chip>
                            ) : (
                              <time dateTime={notice.date}>{when(notice.date)}</time>
                            )}
                          </span>
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>

        {waiting > 0 && (
          <div className="notice-foot">
            <button
              type="button"
              className="notice-foot-button"
              onClick={() => {
                close();
                onQueue();
              }}
            >
              Show the {waiting} {waiting === 1 ? 'release' : 'releases'} waiting on you
            </button>
          </div>
        )}
      </div>
    </>
  );
}
