import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { releases } from './releases';
import type { Status } from './releases';
import { resetReviews, useReviews } from './reviews';
import { statusCounts } from './lifecycle';
import { ReleaseList } from './ReleaseList';
import { ReleaseDetail } from './ReleaseDetail';
import { Sidebar } from './Sidebar';
import type { SidebarProps } from './Sidebar';
import { TopBar } from './TopBar';
import { CloseIcon } from './icons';
import { ArrowIcon } from './ui';
import { revealSelector, useScrollReveal } from './motion';

function useRoute() {
  const [route, setRoute] = useState(window.location.hash);

  useEffect(() => {
    const update = () => {
      const next = window.location.hash;
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (typeof document.startViewTransition !== 'function' || reduceMotion || document.hidden) {
        setRoute(next);
        return;
      }
      // A short cross-fade between pages. If the browser skips it, the page still updates.
      const transition = document.startViewTransition(() => flushSync(() => setRoute(next)));
      transition.ready.catch(() => {});
    };
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  return route;
}

type ScrollTarget = 'top' | 'releases';

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

/** Bring the release table into view and move focus to its heading. */
function revealReleases(behavior: ScrollBehavior) {
  document.getElementById('releases')?.scrollIntoView({ behavior, block: 'start' });
  document.getElementById('releases-title')?.focus({ preventScroll: true });
}

export function App() {
  const route = useRoute();
  const reviews = useReviews();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Status | ''>('');
  const [area, setArea] = useState('');
  const [toast, setToast] = useState('');
  const main = useRef<HTMLElement>(null);
  const drawer = useRef<HTMLDialogElement>(null);
  // Where the reviewer was in the list, so coming back doesn't lose their place.
  const listScroll = useRef(0);
  const returnToId = useRef<string | null>(null);
  // Where to land after navigating back to the list from the sidebar or the search.
  const scrollTarget = useRef<ScrollTarget | null>(null);
  const keepFocus = useRef(false);

  const release = releases.find(({ id }) => route === `#/releases/${id}`);
  const isOverview = route === '' || route === '#/';
  const counts = statusCounts(reviews);

  useScrollReveal(main, revealSelector, route);

  useEffect(() => {
    document.title = release ? `${release.title} | Release Desk` : 'Release Desk';

    if (isOverview && returnToId.current) {
      const id = returnToId.current;
      returnToId.current = null;
      window.scrollTo(0, listScroll.current);
      const link = main.current?.querySelector<HTMLElement>(`[data-release-id="${id}"]`);
      link?.focus({ preventScroll: true });
      link?.closest('li')?.scrollIntoView({ block: 'nearest' });
      return;
    }

    if (isOverview && scrollTarget.current === 'releases') {
      scrollTarget.current = null;
      revealReleases('auto');
      return;
    }

    scrollTarget.current = null;
    window.scrollTo(0, 0);
    if (keepFocus.current) {
      keepFocus.current = false;
      return;
    }
    if (route) main.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  }, [route, release, isOverview]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // The drawer only exists on small screens; close it if the window grows past that.
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1024px)');
    const onChange = () => {
      if (wide.matches) drawer.current?.close();
    };
    wide.addEventListener('change', onChange);
    return () => wide.removeEventListener('change', onChange);
  }, []);

  function openDrawer() {
    drawer.current?.showModal();
  }

  function closeDrawer() {
    if (drawer.current?.open) drawer.current.close();
  }

  function openRelease(id: string) {
    listScroll.current = window.scrollY;
    returnToId.current = id;
  }

  /** Show the list, at the top or at the release table. */
  function showList(target: ScrollTarget) {
    closeDrawer();
    returnToId.current = null;
    if (!isOverview) {
      scrollTarget.current = target;
      window.location.hash = '#/';
      return;
    }
    if (target === 'releases') {
      // Wait a frame so the filtered table has rendered before scrolling to it.
      requestAnimationFrame(() => revealReleases(scrollBehavior()));
    } else {
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
      main.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    }
  }

  function handleSearch(value: string) {
    setSearch(value);
    if (!isOverview) {
      // Typing from a release page takes you to the results; keep the cursor in the search field.
      keepFocus.current = true;
      returnToId.current = null;
      window.location.hash = '#/';
    }
  }

  function resetDemo() {
    if (!window.confirm('Reset the demo? This clears your review decisions and comments, which are saved only in this browser.')) return;
    resetReviews();
    setSearch('');
    setFilter('');
    setArea('');
    closeDrawer();
    returnToId.current = null;
    setToast('Demo data reset.');
    if (!isOverview) window.location.hash = '#/';
    else window.scrollTo(0, 0);
  }

  const navProps: SidebarProps = {
    area,
    onHome: () => {
      setFilter('');
      setArea('');
      showList('top');
    },
    onArea: (value) => {
      setArea((current) => (current === value ? '' : value));
      showList('releases');
    },
    onReset: resetDemo,
  };

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Sidebar">
        <Sidebar {...navProps} />
      </aside>

      <dialog
        ref={drawer}
        className="drawer"
        aria-label="Menu"
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDrawer();
        }}
      >
        <div className="drawer-panel">
          <button type="button" className="icon-button drawer-close" aria-label="Close menu" onClick={closeDrawer}>
            <CloseIcon />
          </button>
          <Sidebar {...navProps} />
        </div>
      </dialog>

      <div className="workspace">
        <TopBar
          search={search}
          onSearch={handleSearch}
          pending={counts['Pending review']}
          onQueue={() => {
            setFilter('Pending review');
            showList('releases');
          }}
          onMenu={openDrawer}
        />

        <main ref={main} className="page" data-view={release ? 'detail' : 'list'}>
          {isOverview && (
            <ReleaseList
              reviews={reviews}
              search={search}
              onSearch={setSearch}
              filter={filter}
              onFilter={setFilter}
              area={area}
              onArea={setArea}
              onOpen={openRelease}
            />
          )}
          {release && <ReleaseDetail key={release.id} release={release} />}
          {!isOverview && !release && (
            <div className="not-found card">
              <h1 tabIndex={-1}>Release not found</h1>
              <p>This release doesn’t exist or the link is incorrect.</p>
              <a className="button" href="#/">
                <ArrowIcon direction="left" /> Back to releases
              </a>
            </div>
          )}
        </main>
      </div>

      <div className="toast-region" role="status">
        {toast && <p className="toast">{toast}</p>}
      </div>
    </div>
  );
}
