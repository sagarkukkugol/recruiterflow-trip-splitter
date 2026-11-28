import { createSlice } from '@reduxjs/toolkit'
import { SAMPLE_MEMBERS } from '../data/sampleData'
import type { Member } from '../types'

export type MembersState = Member[]

/** The five trip members. Fixed for this trip, so there are no actions yet. */
const membersSlice = createSlice({
  name: 'members',
  initialState: SAMPLE_MEMBERS,
  reducers: {},
})

export default membersSlice.reducer
