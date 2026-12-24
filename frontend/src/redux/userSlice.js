
import { createSlice } from "@reduxjs/toolkit";

const authSlice = createSlice({
  name: "auth",

  initialState: {
    user: null,
    loading: true,
    error: null,
  },

  reducers: {
    setUser: (state, action) => {
      state.user = action.payload;
      state.loading = false;
      state.error = null;
    },

    updateCredits: (state, action) => {
      if (state.user && typeof action.payload === "number") {
        state.user.credits = action.payload;
      }
    },

    clearUser: (state) => {
      state.user = null;
      state.loading = false;
      state.error = null;
    },
  },
});

export const { setUser, updateCredits, clearUser } = authSlice.actions;
export default authSlice.reducer;