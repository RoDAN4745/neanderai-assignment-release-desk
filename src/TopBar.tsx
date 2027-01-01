import { MenuIcon, SearchIcon } from './icons';
import { Notifications } from './Notifications';
import { Brand } from './Sidebar';
import { Avatar } from './ui';

interface TopBarProps {
  search: string;
  onSearch: (value: string) => void;
  onQueue: () => void;
  onMenu: () => void;
}

export function TopBar({ search, onSearch, onQueue, onMenu }: TopBarProps) {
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

      <Notifications onQueue={onQueue} />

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
