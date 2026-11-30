import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import './PortalNavigation.css';

const asset = '/assets/navigation/';
const items = [
  ['/dashboard', 'Dashboard', 'home'],
  ['/classes', 'Classes', 'classes'],
  ['/students', 'Students', 'students'],
  ['/templates', 'Templates', 'templates'],
  ['/textbook', 'Textbook', 'textbook'],
  ['/skills', 'Skills', 'skills'],
  ['/prototypes', 'Prototypes', 'templates'],
];

function NavIcon({ name }: { name: string }) {
  return <span aria-hidden="true" className="portal-icon" style={{ maskImage: `url(${asset}${name}.svg)` }} />;
}

function PortalLink({ to, label, icon, className, active, children }: {
  to: string;
  label: string;
  icon: ReactNode;
  className: string;
  active?: boolean;
  children?: ReactNode;
}) {
  return (
    <Link
      to={to}
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      className={className}
    >
      {icon}
      <span className="portal-label" aria-hidden="true">
        {label}
      </span>
      <span className="portal-hover-label" aria-hidden="true">
        {icon}
        {label}
      </span>
      {children}
    </Link>
  );
}

export default function PortalNavigation({ collapsed, onToggle, searchPath }: {
  collapsed: boolean;
  onToggle: () => void;
  searchPath?: string;
}) {
  const { pathname } = useLocation();
  const toggleLabel = collapsed ? 'Expand navigation' : 'Collapse navigation';

  return (
    <aside
      className={`portal-navigation${collapsed ? ' is-collapsed' : ''}`}
      aria-label="Teacher portal"
      onScroll={({ currentTarget }) => currentTarget.style.setProperty('--nav-scroll-top', `${currentTarget.scrollTop}px`)}
    >
      <div className="portal-top">
        <Link to="/dashboard" aria-label="Mathspace dashboard">
          <img className="portal-logo" src={`${asset}logo.svg`} alt="Mathspace" />
        </Link>
        <PortalLink to="/tasks/create" label="Assign task" icon={<NavIcon name="add" />} className="portal-assign" />
      </div>
      <nav aria-label="Main navigation">
        {items.map(([path, label, icon]) => {
          const active = pathname.startsWith(path)
            || (path === '/dashboard' && pathname === '/')
            || (path === '/prototypes' && pathname === '/test-controls');
          return (
            <PortalLink
              key={path}
              to={path}
              label={label}
              icon={<NavIcon name={icon} />}
              active={active}
              className={`portal-nav-link${active ? ' is-active' : ''}`}
            />
          );
        })}
        <PortalLink
          to={searchPath ?? '/textbook'}
          label={searchPath ? 'Search & ask' : 'Search'}
          icon={<NavIcon name="search" />}
          className="portal-search"
        />
      </nav>
      <div className="portal-secondary">
        <PortalLink to="/notifications" label="Updates" icon={<NavIcon name="updates" />} className="portal-updates">
          <span className="portal-new"><NavIcon name="new" /></span>
        </PortalLink>
        <PortalLink to="/support" label="Live support" icon={<NavIcon name="support" />} className="portal-support" />
        <PortalLink
          to="/profile"
          label="Account"
          icon={<img src={`${asset}avatar.png`} alt="" />}
          className="portal-account"
        />
        <button
          type="button"
          className="portal-collapse"
          aria-expanded={!collapsed}
          aria-label={toggleLabel}
          onClick={onToggle}
        >
          <NavIcon name="collapse" />
          <span className="portal-label" aria-hidden="true">Collapse</span>
          <span className="portal-hover-label" aria-hidden="true">
            <NavIcon name="collapse" />
            {toggleLabel}
          </span>
        </button>
      </div>
    </aside>
  );
}
