import { createSelector } from '@reduxjs/toolkit'
import { calculateBalances } from '../lib/balances'
import { sortNewestFirst } from '../lib/expenses'
import type { RootState } from './index'

export const selectMembers = (state: RootState) => state.members
export const selectExpenses = (state: RootState) => state.expenses

export const selectSortedExpenses = createSelector([selectExpenses], sortNewestFirst)
export const selectBalances = createSelector([selectMembers, selectExpenses], calculateBalances)
