import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { saveExpenses, type KeyValueStorage } from '../lib/storage'
import expensesReducer from './expensesSlice'
import membersReducer from './membersSlice'

const rootReducer = combineReducers({
  members: membersReducer,
  expenses: expensesReducer,
})

export type RootState = ReturnType<typeof rootReducer>

export function createAppStore(preloadedState?: Partial<RootState>) {
  return configureStore({ reducer: rootReducer, preloadedState })
}

export type AppStore = ReturnType<typeof createAppStore>
export type AppDispatch = AppStore['dispatch']

/**
 * Saves expenses to storage whenever they change. Because Redux state is
 * immutable, comparing references tells us cheaply whether anything changed,
 * so we never rewrite storage on unrelated updates or on startup.
 */
export function persistExpenses(store: AppStore, storage: KeyValueStorage | undefined): () => void {
  let last = store.getState().expenses
  return store.subscribe(() => {
    const current = store.getState().expenses
    if (current !== last) {
      last = current
      saveExpenses(storage, current)
    }
  })
}
