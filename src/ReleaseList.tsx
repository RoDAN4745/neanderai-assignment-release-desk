import { useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import { releases } from './releases';
import type { Release, Status } from './releases';
import { currentStatus } from './reviews';
import type { Reviews } from './reviews';
import { byReviewDate, feedbackFrom, owners, pendingReleases, statusMeta, statusOrder } from './lifecycle';
import { ClockIcon, CloseIcon, CommentIcon, ViewIcon } from './icons';
import { ArrowIcon, Avatar, AvatarStack, Chip, DateLabel, PriorityLabel, StatusIcon, dateRange, shortDate } from './ui';
import { CountUp, useThumb } from './motion';

interface ReleaseListProps {
  reviews: Reviews;
  search: string;
  onSearch: (value: string) => void;
  filter: Status | '';
  onFilter: (value: Status | '') => void;
  area: string;
  onArea: (value: string) => void;
  onOpen: (id: string) => void;
}

interface Item {
  release: Release;
  status: Status;
}

/** Per-element values for staggered animations, set as CSS custom properties. */
const stagger = (index: number) => ({ '--i': index }) as CSSProperties;

export function ReleaseList({ reviews, search, onSearch, filter, onFilter, area, onArea, onOpen }: ReleaseListProps) {
  const withStatus: Item[] = releases.map((release) => ({ release, status: currentStatus(release, reviews) }));
  const byStatus = (status: Status) => withStatus.filter((item) => item.status === status).map((item) => item.release);
  const counts = Object.fromEntries(statusOrder.map((status) => [status, byStatus(status).length])) as Record<Status, number>;
  const pending = pendingReleases(reviews);

  return (
    <>
      <Greeting pending={pending} onOpen={onOpen} />

      <div className="dashboard">
        <div className="dash-col dash-main">
          <section className="kpis" aria-labelledby="kpis-title">
            <h2 id="kpis-title" className="sr-only">
              Releases by status
            </h2>
            {statusOrder.map((status) => (
              <KpiCard key={status} status={status} items={byStatus(status)} />
            ))}
          </section>

          <ReleasesCard
            items={withStatus}
            search={search}
            onSearch={onSearch}
            filter={filter}
            onFilter={onFilter}
            area={area}
            onArea={onArea}
            onOpen={onOpen}
          />

          <BreakdownCard counts={counts} next={pending[0]} />
        </div>

        <div className="dash-col dash-side">
          <ReadinessCard counts={counts} />
          <QueueCard pending={pending} reviews={reviews} onOpen={onOpen} />
        </div>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- Greeting */

function Greeting({ pending, onOpen }: { pending: Release[]; onOpen: (id: string) => void }) {
  const next = pending[0];
  return (
    <header className="greeting">
      <div>
        <h1 tabIndex={-1}>
          {next ? (
            <>
              You have <em>{pending.length === 1 ? '1 release' : `${pending.length} releases`}</em> to review
            </>
          ) : (
            <>
              You’re <em>all caught up</em>
            </>
          )}
        </h1>
        <p className="greeting-sub">
          {next ? 'Here’s a quick look at where every release stands.' : 'Nothing is waiting on you right now.'}
        </p>
      </div>
      <div className="greeting-actions">
        <p className="team">
          <AvatarStack names={owners} max={4} size="lg" />
          <span className="sr-only">{owners.length} release owners</span>
        </p>
        {next && (
          <a className="button button-primary greeting-button" href={`#/releases/${next.id}`} onClick={() => onOpen(next.id)}>
            Start review
          </a>
        )}
      </div>
    </header>
  );
}

/* --------------------------------------------------------------- KPI cards */

const priorityHeight = { High: 16, Medium: 11, Low: 7 } as const;

/** One bar per release: this status's releases are coloured, sized by priority; the rest are stubs. */
function ShareBars({ items }: { items: Release[] }) {
  const total = releases.length;
  const bars = [...items].sort((a, b) => priorityHeight[b.priority] - priorityHeight[a.priority]);
  return (
    <svg className="share-bars" viewBox={`0 0 ${total * 5 - 2} 18`} aria-hidden="true" focusable="false">
      {Array.from({ length: total }, (_, index) => {
        const release = bars[index];
        const height = release ? priorityHeight[release.priority] : 3;
        return (
          <rect
            key={index}
            className={release ? 'share-bar is-filled' : 'share-bar'}
            x={index * 5}
            y={18 - height}
            width="3"
            height={height}
            rx="1.5"
            style={stagger(index)}
          />
        );
      })}
    </svg>
  );
}

function KpiCard({ status, items }: { status: Status; items: Release[] }) {
  const meta = statusMeta[status];
  const share = Math.round((items.length / releases.length) * 100);
  const high = items.filter((release) => release.priority === 'High').length;
  return (
    <article className="kpi" data-tone={meta.tone}>
      <div className="kpi-head">
        <h3 className="kpi-label">{status}</h3>
        <ShareBars items={items} />
      </div>
      <p className="kpi-value">
        <CountUp id={`kpi-${status}`} value={items.length} />
      </p>
      <p className="kpi-share">
        <strong>
          <CountUp id={`share-${status}`} value={share} suffix="%" />
        </strong>{' '}
        of all releases
      </p>
      <dl className="kpi-rows">
        <div>
          <dt>Review dates</dt>
          <dd>{dateRange(items.map((release) => release.reviewDate))}</dd>
        </div>
        <div>
          <dt>High priority</dt>
          <dd data-emphasis={high > 0 || undefined}>{high}</dd>
        </div>
      </dl>
      <Chip tone={meta.tone} size="sm">
        {meta.groupHint}
      </Chip>
    </article>
  );
}

/* ---------------------------------------------------------- Releases table */

interface ReleasesCardProps extends Omit<ReleaseListProps, 'reviews'> {
  items: Item[];
}

function ReleasesCard({ items, search, onSearch, filter, onFilter, area, onArea, onOpen }: ReleasesCardProps) {
  const query = search.trim().toLowerCase();
  const matches = items.filter(
    ({ release }) =>
      (area === '' || release.area === area) &&
      [release.title, release.id, release.owner, release.area, release.description].join(' ').toLowerCase().includes(query),
  );
  const visible = matches.filter(({ status }) => filter === '' || status === filter);
  const tabs = useThumb<HTMLDivElement>('[aria-pressed="true"]');
  const countFor = (status: Status) => matches.filter((item) => item.status === status).length;

  const groups = statusOrder
    .filter((status) => filter === '' || status === filter)
    .map((status) => ({
      status,
      items: visible
        .filter((item) => item.status === status)
        .map((item) => item.release)
        .sort(byReviewDate),
    }))
    .filter((group) => group.items.length > 0);

  const narrowed = query !== '' || area !== '';
  // Rows stagger in reading order across the groups.
  let rowIndex = 0;

  return (
    <section className="card releases" id="releases" aria-labelledby="releases-title">
      <div className="card-head">
        <h2 id="releases-title" className="card-title" tabIndex={-1}>
          Releases
        </h2>
        {area && (
          <button type="button" className="filter-chip" onClick={() => onArea('')}>
            Area: {area}
            <CloseIcon />
            <span className="sr-only">(clear area filter)</span>
          </button>
        )}
      </div>

      <div ref={tabs} className="tabs" role="group" aria-label="Filter by status" data-tone={filter ? statusMeta[filter].tone : 'all'}>
        <TabButton label="All" count={matches.length} pressed={filter === ''} onClick={() => onFilter('')} />
        {statusOrder.map((status) => (
          <TabButton
            key={status}
            status={status}
            label={status}
            count={countFor(status)}
            pressed={filter === status}
            onClick={() => onFilter(status)}
          />
        ))}
      </div>

      {/* The tabs already show counts; this line appears only when a search or area narrows the list. */}
      <p className={narrowed ? 'result-count' : 'sr-only'} role="status">
        {visible.length === releases.length
          ? `${releases.length} releases`
          : `Showing ${visible.length} of ${releases.length} releases${narrowed ? ` matching ${[query && `“${search.trim()}”`, area].filter(Boolean).join(' in ')}` : ''}`}
      </p>

      {groups.length > 0 ? (
        <div className="release-table" key={filter || 'all'}>
          <div className="release-columns" aria-hidden="true">
            <span>Release</span>
            <span>Owner</span>
            <span>Area</span>
            <span>Priority</span>
            <span>Review date</span>
          </div>
          {groups.map(({ status, items: rows }) => (
            <section className="release-group" key={status} aria-labelledby={`group-${statusMeta[status].tone}`}>
              <h3 className="group-head" id={`group-${statusMeta[status].tone}`} style={stagger(rowIndex)}>
                <span className="group-name">{status}</span>
                <span className="group-count">{rows.length}</span>
                <Chip tone={statusMeta[status].tone}>{statusMeta[status].groupHint}</Chip>
              </h3>
              <ul>
                {rows.map((release) => (
                  <ReleaseRow key={release.id} release={release} index={rowIndex++} onOpen={onOpen} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <p className="empty-title">No releases match</p>
          <p>
            {query && filter
              ? `Nothing in “${filter}” matches “${search.trim()}”.`
              : query
                ? `Nothing matches “${search.trim()}”.`
                : area && filter
                  ? `There are no ${area} releases in “${filter}”.`
                  : `There are no releases in “${filter}”.`}
          </p>
          <button
            type="button"
            className="button"
            onClick={() => {
              onSearch('');
              onFilter('');
              onArea('');
            }}
          >
            Clear search and filters
          </button>
        </div>
      )}
    </section>
  );
}

function TabButton({
  label,
  count,
  pressed,
  onClick,
  status,
}: {
  label: string;
  count: number;
  pressed: boolean;
  onClick: () => void;
  status?: Status;
}) {
  return (
    <button type="button" className="tab" aria-pressed={pressed} onClick={onClick} data-tone={status ? statusMeta[status].tone : 'all'}>
      <ViewIcon status={status ?? ''} />
      <span>{label}</span>
      <span className="tab-count">{count}</span>
    </button>
  );
}

function ReleaseRow({ release, index, onOpen }: { release: Release; index: number; onOpen: (id: string) => void }) {
  return (
    <li className="release-row" style={stagger(index)}>
      <div className="row-main">
        <p className="row-title">
          <a className="row-link" href={`#/releases/${release.id}`} data-release-id={release.id} onClick={() => onOpen(release.id)}>
            {release.title}
          </a>
          <span className="row-id">{release.id}</span>
        </p>
        <p className="row-description">{release.description}</p>
      </div>
      <div className="row-meta">
        <span className="row-owner">
          <span className="sr-only">Owner: </span>
          <Avatar name={release.owner} size="sm" />
          {release.owner}
        </span>
        <span className="row-area">
          <span className="sr-only">Area: </span>
          {release.area}
        </span>
        <span className="row-priority">
          <PriorityLabel priority={release.priority} />
        </span>
        <span className="row-date">
          <span className="row-date-label">Review </span>
          <DateLabel date={release.reviewDate} />
        </span>
      </div>
      <span className="row-go">
        <ArrowIcon />
      </span>
    </li>
  );
}

/* ----------------------------------------------------------- Readiness gauge */

function ReadinessCard({ counts }: { counts: Record<Status, number> }) {
  const total = releases.length;
  const approved = counts.Approved;
  const waiting = counts['Pending review'];
  const withOwners = counts['Changes requested'] + counts.Draft;
  const percent = Math.round((approved / total) * 100);
  return (
    <section className="card readiness" aria-labelledby="readiness-title">
      <h2 id="readiness-title" className="card-title">
        Release readiness
      </h2>
      <div className="readiness-body">
        <ul className="readiness-legend">
          <li>
            <strong>{approved}</strong> approved
          </li>
          <li data-current={waiting > 0 || undefined}>
            <strong>{waiting}</strong> awaiting your review
          </li>
          <li>
            <strong>{withOwners}</strong> with owners
          </li>
        </ul>
        <TickGauge percent={percent} />
      </div>
    </section>
  );
}

const TICKS = 46;

function TickGauge({ percent }: { percent: number }) {
  const active = Math.round((percent / 100) * TICKS);
  const cx = 110;
  const cy = 112;
  return (
    <div className="gauge">
      <svg viewBox="0 0 220 114" aria-hidden="true" focusable="false">
        <path className="gauge-inner" d={`M ${cx - 74} ${cy} A 74 74 0 0 1 ${cx + 74} ${cy}`} />
        {Array.from({ length: TICKS }, (_, index) => {
          const angle = Math.PI - (index / (TICKS - 1)) * Math.PI;
          const long = index % 2 === 0;
          const inner = long ? 84 : 88;
          const outer = 104;
          const lit = index < active;
          // Lit ticks run from soft peach (#ffc9a3) to the full orange (#ff6600) at the current value.
          const mix = active > 1 ? index / (active - 1) : 1;
          const share = 0.4 + mix * 0.6;
          const litColour = `rgb(255 ${Math.round(201 - 99 * share)} ${Math.round(163 - 163 * share)})`;
          return (
            <line
              key={index}
              className={lit ? 'gauge-tick is-lit' : 'gauge-tick'}
              x1={cx + Math.cos(angle) * inner}
              y1={cy - Math.sin(angle) * inner}
              x2={cx + Math.cos(angle) * outer}
              y2={cy - Math.sin(angle) * outer}
              style={{
                ...stagger(index),
                stroke: lit ? litColour : undefined,
              }}
            />
          );
        })}
      </svg>
      <p className="gauge-value">
        <CountUp id="readiness" value={percent} suffix="%" delay={250} />
        <span className="sr-only"> of releases approved</span>
      </p>
    </div>
  );
}

/* ------------------------------------------------------------- Review queue */

function QueueCard({ pending, reviews, onOpen }: { pending: Release[]; reviews: Reviews; onOpen: (id: string) => void }) {
  return (
    <section className="card queue" aria-labelledby="queue-title">
      <h2 id="queue-title" className="card-title">
        Your review queue
      </h2>
      {pending.length > 0 ? (
        <ol className="queue-list">
          {pending.map((release, index) => (
            <QueueItem key={release.id} release={release} index={index} reviews={reviews} onOpen={onOpen} />
          ))}
        </ol>
      ) : (
        <div className="queue-empty">
          <p className="empty-title">You’re all caught up</p>
          <p>Releases land here when an owner submits them for your review.</p>
        </div>
      )}
    </section>
  );
}

function QueueItem({ release, index, reviews, onOpen }: { release: Release; index: number; reviews: Reviews; onOpen: (id: string) => void }) {
  const next = index === 0;
  const people = feedbackFrom(release, reviews);
  const notes = release.comments.length + (reviews[release.id]?.length ?? 0);
  return (
    <li className="queue-item" data-next={next || undefined} style={stagger(index)}>
      <div className="qi-head">
        <h3 className="qi-title">
          <a className="qi-link" href={`#/releases/${release.id}`} onClick={() => onOpen(release.id)}>
            {release.title}
          </a>
        </h3>
        {next ? (
          <Chip tone="next">
            <span className="live-dot" aria-hidden="true" />
            Next up
          </Chip>
        ) : (
          <Chip tone="review">Pending</Chip>
        )}
      </div>
      <p className="qi-sub">
        {release.area} · {release.id}
      </p>
      <div className="qi-progress">
        <span className="qi-bar" aria-hidden="true">
          <span style={{ width: '66.6%' }} />
        </span>
        <span className="qi-step">Step 2 of 3</span>
        <span className="sr-only">: in review, after draft and before approval</span>
      </div>
      <div className="qi-people">
        <div>
          <p className="qi-label">Owner</p>
          <p className="qi-person">
            <Avatar name={release.owner} size="sm" />
            {release.owner}
          </p>
        </div>
        <div className="qi-feedback">
          <p className="qi-label">Feedback from</p>
          {people.length > 0 ? (
            <>
              <AvatarStack names={people} max={3} size="sm" />
              <span className="sr-only">{people.join(', ')}</span>
            </>
          ) : (
            <p className="qi-none">No one yet</p>
          )}
        </div>
      </div>
      <div className="qi-foot">
        <span className="qi-date">
          <ClockIcon />
          Review {shortDate(release.reviewDate)}
        </span>
        <span className="qi-counts">
          <PriorityLabel priority={release.priority} />
          <span className="qi-comments">
            {notes}
            <CommentIcon />
            <span className="sr-only">{notes === 1 ? ' comment' : ' comments'}</span>
          </span>
        </span>
      </div>
    </li>
  );
}

/* ---------------------------------------------------------- Status breakdown */

/**
 * One whole (all nine releases) split by status: a segmented bar, in the same order and
 * status colours as the stat cards and tabs. Each block prints its share; the legend
 * names the parts with their counts. Hovering a block or legend entry shows its details.
 */
function BreakdownCard({ counts, next }: { counts: Record<Status, number>; next?: Release }) {
  const total = releases.length;
  const parts = statusOrder.map((status) => ({
    status,
    count: counts[status],
    share: Math.round((counts[status] / total) * 100),
  }));
  const chart = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ status: Status; open: boolean; x: number }>({ status: 'Pending review', open: false, x: 0 });

  const show = (status: Status) => {
    const frame = chart.current;
    const block = frame?.querySelector<HTMLElement>(`[data-status="${status}"]`);
    if (!frame || !block) return;
    // Centre the card over the block, kept inside the chart.
    const half = 92;
    const centre = block.offsetLeft + block.offsetWidth / 2;
    const x = Math.min(Math.max(centre, half), frame.offsetWidth - half);
    setTip({ status, open: true, x });
  };
  const hide = () => setTip((current) => ({ ...current, open: false }));
  const hideForMouse = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') hide();
  };
  const active = tip.open ? tip.status : undefined;
  const tipPart = parts.find((part) => part.status === tip.status)!;

  return (
    <section className="card breakdown" aria-labelledby="breakdown-title">
      <div className="card-head">
        <h2 id="breakdown-title" className="card-title">
          Status breakdown
        </h2>
        <p className="bd-total">{total} releases</p>
      </div>

      <div className="breakdown-body" data-active={active ? statusMeta[active].tone : undefined}>
        <div ref={chart} className="bd-chart" onPointerLeave={hideForMouse}>
          <div
            className="seg-bar"
            role="img"
            aria-label={`Releases by status: ${parts.map((part) => `${part.status} ${part.count} (${part.share}%)`).join(', ')}`}
          >
            {parts
              .filter((part) => part.count > 0)
              .map((part) => (
                <div
                  key={part.status}
                  className="seg"
                  data-status={part.status}
                  data-tone={statusMeta[part.status].tone}
                  data-active={active === part.status || undefined}
                  style={{ flexGrow: part.count }}
                  onPointerEnter={() => show(part.status)}
                >
                  <span className="seg-label">{part.share}%</span>
                </div>
              ))}
          </div>

          <div className="bd-tip" data-open={tip.open || undefined} style={{ left: tip.x }} aria-hidden="true">
            <div className="bd-tip-body" key={tip.status}>
              <p className="bd-tip-value">
                {tipPart.count}
                <span>
                  {tipPart.count === 1 ? 'release' : 'releases'} · {tipPart.share}%
                </span>
              </p>
              <p className="bd-tip-name">
                <span className="bd-tip-key" data-tone={statusMeta[tip.status].tone} />
                {tip.status}
              </p>
              <p className="bd-tip-hint">
                {statusMeta[tip.status].groupHint}
                {tip.status === 'Pending review' && next ? ` · next ${shortDate(next.reviewDate)}` : ''}
              </p>
            </div>
          </div>
        </div>

        <ul className="bd-legend">
          {parts.map((part, index) => (
            <li
              key={part.status}
              className="bd-item"
              data-tone={statusMeta[part.status].tone}
              data-active={active === part.status || undefined}
              style={stagger(index)}
              onPointerEnter={() => show(part.status)}
              onPointerLeave={hideForMouse}
            >
              <StatusIcon status={part.status} />
              <span className="bd-label">{part.status}</span>
              <span className="bd-count">{part.count}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
