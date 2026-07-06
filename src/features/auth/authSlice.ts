import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface AuthState {
  isAuthenticated: boolean;
  address: string | null;
  roles: {
    canHR: boolean;
    isManager: boolean;
    isEmployee: boolean;
  };
}

const initialState: AuthState = {
  isAuthenticated: false,
  address: null,
  roles: { canHR: false, isManager: false, isEmployee: true },
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setConnected(state, action: PayloadAction<{ address: string }>) {
      state.isAuthenticated = true;
      state.address = action.payload.address;
    },
    setRoles(state, action: PayloadAction<{ canHR: boolean; isManager: boolean; isEmployee: boolean }>) {
      state.roles = action.payload;
    },
    logout(state) {
      state.isAuthenticated = false;
      state.address = null;
      state.roles = { canHR: false, isManager: false, isEmployee: true };
    },
  },
});

export const { setConnected, setRoles, logout } = authSlice.actions;
export default authSlice.reducer;
