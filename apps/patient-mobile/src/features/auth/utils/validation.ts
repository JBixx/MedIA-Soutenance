import { LoginFormData, RegisterFormData } from '../types/auth.types';

export function validateLogin(data: LoginFormData): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!data.email.trim()) errors.email = 'Email is required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = 'Invalid email';
  if (!data.password.trim()) errors.password = 'Password is required';
  else if (data.password.length < 8) errors.password = 'Minimum 8 characters';
  return errors;
}

export function validateRegister(data: RegisterFormData): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!data.firstName.trim()) errors.firstName = 'First name is required';
  if (!data.lastName.trim()) errors.lastName = 'Last name is required';
  if (!data.email.trim()) errors.email = 'Email is required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = 'Invalid email';
  if (!data.phone.trim()) errors.phone = 'Phone is required';
  if (!data.password.trim()) errors.password = 'Password is required';
  else if (data.password.length < 8) errors.password = 'Minimum 8 characters';
  if (data.password !== data.confirmPassword) errors.confirmPassword = 'Passwords do not match';
  if (!data.acceptTerms) errors.acceptTerms = 'You must accept the terms';
  return errors;
}
