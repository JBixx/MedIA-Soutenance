import { useState, useCallback } from 'react';
import { useAuthStore } from '../../../store/authStore';
import { validateLogin, validateRegister } from '../utils/validation';
import type { LoginFormData, RegisterFormData } from '../types/auth.types';

export function useAuth() {
  const { login, register, logout, isLoading, error, clearError } = useAuthStore();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleLogin = useCallback(
    async (data: LoginFormData) => {
      const errors = validateLogin(data);
      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        return false;
      }
      setFieldErrors({});
      await login(data.email, data.password);
      return useAuthStore.getState().isAuthenticated;
    },
    [login]
  );

  const handleRegister = useCallback(
    async (data: RegisterFormData) => {
      const errors = validateRegister(data);
      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        return false;
      }
      setFieldErrors({});
      await register({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        password: data.password,
      });
      return useAuthStore.getState().isAuthenticated;
    },
    [register]
  );

  return {
    handleLogin,
    handleRegister,
    logout,
    isLoading,
    error,
    fieldErrors,
    clearError,
  };
}
