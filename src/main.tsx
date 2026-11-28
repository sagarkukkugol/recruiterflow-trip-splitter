import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import { AppRoutes } from './App'
import { SAMPLE_EXPENSES, SAMPLE_MEMBERS } from './data/sampleData'
import { getBrowserStorage, loadExpenses } from './lib/storage'
import { createAppStore, persistExpenses } from './store'
import './styles/index.css'

const storage = getBrowserStorage()
const loaded = loadExpenses(storage, SAMPLE_MEMBERS.map((m) => m.id), SAMPLE_EXPENSES)
const store = createAppStore({ expenses: loaded.expenses })
persistExpenses(store, storage)

const container = document.getElementById('root')
if (!container) throw new Error('Missing #root element in index.html')

createRoot(container).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
)
