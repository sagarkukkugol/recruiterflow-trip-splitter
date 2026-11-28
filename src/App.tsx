import { Outlet, Route, Routes } from 'react-router-dom'
import { Navbar } from './components/Navbar'
import { AddExpensePage } from './pages/AddExpensePage'
import { ExpensesPage } from './pages/ExpensesPage'
import { NotFoundPage } from './pages/NotFoundPage'

function Layout() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="main">
        <Outlet />
      </main>
    </>
  )
}

/** Routes only; the router itself is provided by main.tsx (or by tests). */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<ExpensesPage />} />
        <Route path="expenses/new" element={<AddExpensePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
