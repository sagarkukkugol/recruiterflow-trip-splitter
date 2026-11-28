import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit'
import { SAMPLE_EXPENSES } from '../data/sampleData'
import type { Expense, NewExpense } from '../types'

export type ExpensesState = Expense[]

const expensesSlice = createSlice({
  name: 'expenses',
  initialState: SAMPLE_EXPENSES,
  reducers: {
    expenseAdded: {
      reducer(state, action: PayloadAction<Expense>) {
        state.push(action.payload)
      },
      // The id is generated here so the reducer itself stays pure.
      prepare(expense: NewExpense) {
        return { payload: { ...expense, id: nanoid() } }
      },
    },
    expenseDeleted(state, action: PayloadAction<string>) {
      return state.filter((e) => e.id !== action.payload)
    },
  },
})

export const { expenseAdded, expenseDeleted } = expensesSlice.actions
export default expensesSlice.reducer
