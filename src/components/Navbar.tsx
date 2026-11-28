import { NavLink } from 'react-router-dom'

const linkClass = ({ isActive }: { isActive: boolean }) => (isActive ? 'nav-link nav-link--active' : 'nav-link')

export function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar__inner">
        <span className="navbar__brand">Trip Splitter</span>
        <nav aria-label="Main">
          <ul className="navbar__links">
            <li>
              {/* `end` so "/" is not also active on /expenses/new. NavLink sets aria-current="page" when active. */}
              <NavLink to="/" end className={linkClass}>
                Expenses
              </NavLink>
            </li>
            <li>
              <NavLink to="/expenses/new" className={linkClass}>
                Add expense
              </NavLink>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}
