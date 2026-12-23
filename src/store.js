import { configureStore } from '@reduxjs/toolkit'
import UserDetailsReducer from './slices/UserSlice'

const store = configureStore({
  reducer: {
    user: UserDetailsReducer,
  },
})

export default store
