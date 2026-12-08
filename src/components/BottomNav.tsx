import { NavLink } from 'react-router-dom';
import { useI18n } from '../i18n';
import type { TranslationKey } from '../i18n/vi';

interface NavItem {
  to: string;
  icon: string;
  labelKey: TranslationKey;
}

const ITEMS: NavItem[] = [
  { to: '/', icon: '⌂', labelKey: 'nav.home' },
  { to: '/calendar', icon: '📅', labelKey: 'nav.calendar' },
  { to: '/tasks', icon: '☑', labelKey: 'nav.tasks' },
  { to: '/agenda', icon: '≡', labelKey: 'nav.agenda' },
  { to: '/settings', icon: '⚙', labelKey: 'nav.settings' },
];

export function BottomNav(): React.JSX.Element {
  const { t } = useI18n();
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      {ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
        >
          <span className="nav-icon" aria-hidden="true">
            {item.icon}
          </span>
          <span>{t(item.labelKey)}</span>
        </NavLink>
      ))}
    </nav>
  );
}
