import { BellIcon, MenuIcon, SearchIcon } from './icons';
import { Brand } from './Sidebar';
import { Avatar } from './ui';

interface TopBarProps {
  search: string;
  onSearch: (value: string) => void;
  pending: number;
  onQueue: () => void;
  onMenu: () => void;
}

export function TopBar({ search, onSearch, pending, onQueue, onMenu }: TopBarProps) {
  return (
    <header className="topbar">
      <button type="button" className="icon-button menu-button" aria-label="Open menu" onClick={onMenu}>
        <MenuIcon />
      </button>
      <a className="brand topbar-brand" href="#/">
        <Brand />
      </a>

      <div className="topbar-search" role="search">
        <label htmlFor="release-search" className="sr-only">
          Search releases
        </label>
        <SearchIcon />
        <input
          id="release-search"
          type="search"
          placeholder="Search releases, people or areas"
          autoComplete="off"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
        />
      </div>

      <button
        type="button"
        className="icon-button bell-button"
        onClick={onQueue}
        aria-label={pending > 0 ? `Review queue: ${pending} waiting on you` : 'Review queue: nothing waiting on you'}
      >
        <BellIcon />
        {pending > 0 && <span className="bell-dot" aria-hidden="true" />}
      </button>

      <div className="profile">
        <Avatar name="You" size="profile" />
        <p className="profile-text">
          <span className="profile-name">You</span>
          <span className="profile-role">Reviewer</span>
        </p>
      </div>
    </header>
  );
}
