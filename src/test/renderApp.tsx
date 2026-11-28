import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../App'
import { createAppStore, type RootState } from '../store'

/** Renders the full app (navbar + routes) with a fresh store at the given URL. */
export function renderApp(route = '/', preloadedState?: Partial<RootState>) {
  const store = createAppStore(preloadedState)
  const user = userEvent.setup()
  const utils = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>
        <AppRoutes />
      </MemoryRouter>
    </Provider>,
  )
  return { store, user, ...utils }
}
