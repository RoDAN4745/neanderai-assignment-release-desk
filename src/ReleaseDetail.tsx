import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { Comment, Decision, Release } from './releases';
import { currentStatus, recordReview, useReviews } from './reviews';
import { firstName, nextStep, pendingReleases, splitContext, statusMeta } from './lifecycle';
import { ArrowIcon, Avatar, Chip, DateLabel, PriorityLabel, StatusBadge, StatusIcon } from './ui';

export function ReleaseDetail({ release }: { release: Release }) {
  const reviews = useReviews();
  const history = reviews[release.id] ?? [];
  const status = currentStatus(release, reviews);
  const step = nextStep(release, status);
  const latestDecision = history.at(-1);
  const { summary, focus } = splitContext(release.context);
  const activity: Comment[] = [...release.comments, ...history];

  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [outcome, setOutcome] = useState<Decision | null>(null);
  const [highlighted, setHighlighted] = useState<number | null>(null);
  const [composerInView, setComposerInView] = useState(true);
  const commentInput = useRef<HTMLTextAreaElement>(null);
  const composer = useRef<HTMLElement>(null);
  const composerHeading = useRef<HTMLHeadingElement>(null);

  // On small screens a floating bar offers a shortcut to the review form until it scrolls into view.
  useEffect(() => {
    const target = composer.current;
    if (!target || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => setComposerInView(entry.isIntersecting), {
      rootMargin: '0px 0px -40px 0px',
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (highlighted === null) return;
    const timer = window.setTimeout(() => setHighlighted(null), 2400);
    return () => window.clearTimeout(timer);
  }, [highlighted]);

  function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const button = (event.nativeEvent as SubmitEvent).submitter;
    if (!(button instanceof HTMLButtonElement)) return;

    const decision = button.value as Decision;
    const text = comment.trim();
    if (decision === 'Changes requested' && !text) {
      setError(`Add a comment so ${firstName(release.owner)} knows what to change.`);
      setOutcome(null);
      commentInput.current?.focus();
      return;
    }

    recordReview(release.id, decision, text);
    setComment('');
    setError('');
    setOutcome(decision);
    setHighlighted(activity.length);
  }

  function jumpToReview() {
    composer.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    composerHeading.current?.focus({ preventScroll: true });
  }

  const nextUp = outcome ? pendingReleases(reviews, release.id)[0] : undefined;

  return (
    <>
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li>
            <a href="#/">Releases</a>
          </li>
          <li aria-current="page">{release.id}</li>
        </ol>
      </nav>

      <header className="detail-header">
        <p className="eyebrow">{release.area}</p>
        <h1 tabIndex={-1}>{release.title}</h1>
        <p className="page-lede">{release.description}</p>
      </header>

      <div className="detail-layout">
        <section className="status-panel" data-tone={statusMeta[status].tone} data-actor={step.actor} aria-labelledby="status-title">
          <div className="status-panel-top">
            <StatusBadge status={status} />
            {step.actor === 'you' && <Chip tone="next">Action needed</Chip>}
          </div>
          <h2 id="status-title">{step.title}</h2>
          <p className="status-detail">{step.detail}</p>
          {latestDecision && (
            <p className="status-decision">
              <StatusIcon status={latestDecision.decision} />
              <span>
                You {latestDecision.decision === 'Approved' ? 'approved' : 'requested changes'} on{' '}
                <DateLabel date={latestDecision.date} />
              </span>
            </p>
          )}
          <dl className="facts">
            <div>
              <dt>Owner</dt>
              <dd>
                <Avatar name={release.owner} />
                {release.owner}
              </dd>
            </div>
            <div>
              <dt>Reviewer</dt>
              <dd>
                <Avatar name="You" />
                You
              </dd>
            </div>
            <div>
              <dt>Priority</dt>
              <dd>
                <PriorityLabel priority={release.priority} />
              </dd>
            </div>
            <div>
              <dt>Review date</dt>
              <dd>
                <DateLabel date={release.reviewDate} />
              </dd>
            </div>
          </dl>
        </section>

        <div className="detail-main">
          <section className="content-section" aria-labelledby="context-title">
            <h2 id="context-title">What’s changing</h2>
            <p>{summary}</p>
            {focus && (
              <div className="review-focus">
                <h3>Review focus</h3>
                <p>{focus}</p>
              </div>
            )}
          </section>

          <section className="content-section" aria-labelledby="preview-title">
            <h2 id="preview-title">Proposed change</h2>
            <figure className="preview">
              <div className="preview-canvas">
                <span className="preview-tag" aria-hidden="true">
                  Preview
                </span>
                <div className="mock-window">
                  <p className="mock-title">{release.preview.title}</p>
                  <dl className="mock-fields">
                    {release.preview.rows.map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mock-footer">
                    <span className="sr-only">Primary action: </span>
                    <span className="mock-button">{release.preview.action}</span>
                  </div>
                </div>
              </div>
              <figcaption>Static mockup of the proposed screen. It isn’t interactive.</figcaption>
            </figure>
          </section>
        </div>

        <div className="review-column">
          <section className="activity" aria-labelledby="activity-title">
            <h2 id="activity-title">
              Review activity <span className="heading-count">{activity.length}</span>
            </h2>
            {activity.length > 0 ? (
              <ol className="activity-list">
                {activity.map((entry, index) => (
                  <ActivityItem key={index} entry={entry} owner={release.owner} highlighted={index === highlighted} />
                ))}
              </ol>
            ) : (
              <p className="muted">No feedback yet.</p>
            )}
          </section>

          <section className="composer" ref={composer} aria-labelledby="review-heading">
            <h2 id="review-heading" ref={composerHeading} tabIndex={-1}>
              {latestDecision ? 'Update your review' : 'Your review'}
            </h2>

            <div className="decision-result-region" role="status">
              {outcome && (
                <div className="decision-result" data-tone={statusMeta[outcome].tone}>
                  <StatusIcon status={outcome} />
                  <div>
                    <p className="decision-result-title">
                      {outcome === 'Approved' ? 'You approved this release.' : 'You requested changes.'}
                    </p>
                    <p>
                      {outcome === 'Approved'
                        ? `${firstName(release.owner)} can go ahead and ship it.`
                        : `Your feedback for ${firstName(release.owner)} is in the review activity.`}
                    </p>
                    {nextUp ? (
                      <a className="next-link" href={`#/releases/${nextUp.id}`}>
                        Review next: {nextUp.title} <ArrowIcon />
                      </a>
                    ) : (
                      <a className="next-link" href="#/">
                        Nothing else needs review. Back to releases <ArrowIcon />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>

            <form className="review-form" onSubmit={submitReview} noValidate>
              <label htmlFor="review-comment">Comment</label>
              <p id="comment-hint" className="field-hint">
                Optional when approving. Required when requesting changes, so say what should change and why.
              </p>
              <textarea
                id="review-comment"
                ref={commentInput}
                rows={4}
                maxLength={1000}
                placeholder={`Leave feedback for ${firstName(release.owner)}…`}
                value={comment}
                onChange={(event) => {
                  setComment(event.target.value);
                  if (event.target.value.trim()) setError('');
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'comment-hint comment-error' : 'comment-hint'}
              />
              {error && (
                <p id="comment-error" className="field-error" role="alert">
                  {error}
                </p>
              )}
              <div className="decision-buttons">
                <button className="button button-changes" type="submit" value="Changes requested">
                  <StatusIcon status="Changes requested" />
                  Request changes
                </button>
                <button className="button button-approve" type="submit" value="Approved">
                  <StatusIcon status="Approved" />
                  Approve
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>

      {!composerInView && (
        <div className="review-jump">
          <StatusBadge status={status} />
          <button type="button" className="button button-primary" onClick={jumpToReview}>
            {step.actor === 'you' ? 'Review now' : 'Add review'}
          </button>
        </div>
      )}
    </>
  );
}

function ActivityItem({ entry, owner, highlighted }: { entry: Comment; owner: string; highlighted: boolean }) {
  if (entry.decision) {
    return (
      <li className="activity-item" data-kind="decision" data-tone={statusMeta[entry.decision].tone} data-highlighted={highlighted || undefined}>
        <span className="activity-marker">
          <StatusIcon status={entry.decision} />
        </span>
        <div className="activity-body">
          <p className="activity-meta">
            <strong>{entry.author}</strong>{' '}
            <span className="activity-verb">{entry.decision === 'Approved' ? 'approved this release' : 'requested changes'}</span>
            <span className="activity-date">
              <DateLabel date={entry.date} />
            </span>
          </p>
          {entry.text && <p className="activity-text">{entry.text}</p>}
        </div>
      </li>
    );
  }

  return (
    <li className="activity-item" data-kind="comment" data-highlighted={highlighted || undefined}>
      <span className="activity-marker">
        <Avatar name={entry.author} />
      </span>
      <div className="activity-body">
        <p className="activity-meta">
          <strong>{entry.author}</strong>
          {entry.author === owner && <span className="role-tag">Owner</span>}
          <span className="activity-date">
            <DateLabel date={entry.date} />
          </span>
        </p>
        <p className="activity-text">{entry.text}</p>
      </div>
    </li>
  );
}
