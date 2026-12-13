export type UserRole = 'user' | 'admin';

// The logged-in user, built from the JWT payload
export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface LoginUserDto {
  email: string;
  password: string;
}

export interface RegisterUserDto {
  name: string;
  email: string;
  password: string;
}
