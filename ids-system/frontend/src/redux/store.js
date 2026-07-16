import { configureStore } from '@reduxjs/toolkit';
import alertReducer from './slices/alertSlice';
import authReducer from './slices/authSlice';
import threatReducer from './slices/threatSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    threats: threatReducer,
    alerts: alertReducer,
  },
});