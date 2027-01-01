import { useId } from 'react';
import { areas } from './lifecycle';
import { AreaIcon, ResetIcon } from './icons';
import { LogoMark } from './ui';

export interface SidebarProps {
  area: string;
  onHome: () => void;
  onArea: (area: string) => void;
  onReset: () => void;
}

export function Brand() {
  return (
    <>
      <LogoMark />
      <span className="brand-name">
        <span className="brand-accent">Release</span> Desk
      </span>
    </>
  );
}

/**
 * What the release tabs don't already cover: product-area filters and the demo reset.
 * Shared by the sidebar and the menu drawer.
 */
export function Sidebar({ area, onHome, onArea, onReset }: SidebarProps) {
  const areasLabel = useId();

  return (
    <div className="sidebar-inner">
      <a
        className="brand"
        href="#/"
        onClick={(event) => {
          event.preventDefault();
          onHome();
        }}
      >
        <Brand />
      </a>

      <div className="nav-section">
        <p className="nav-heading" id={areasLabel}>
          Product areas
        </p>
        <ul role="group" aria-labelledby={areasLabel}>
          {areas.map((name) => (
            <li key={name}>
              <button type="button" className="nav-item" aria-pressed={area === name} onClick={() => onArea(name)}>
                <AreaIcon area={name} />
                <span className="nav-label">{name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="nav-footer">
        <button type="button" className="nav-item nav-reset" onClick={onReset}>
          <ResetIcon />
          <span className="nav-label">Reset demo data</span>
        </button>
      </div>
    </div>
  );
}
