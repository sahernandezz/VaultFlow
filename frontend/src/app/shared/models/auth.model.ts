export interface User {
  id: string;
  username: string;
  email: string;
  role: 'USER' | 'ROOT';
}

export interface AuthResponse {
  token: string;
  username: string;
  role: string;
  expiresIn: number;
}

export interface AuthRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  role: string;
  createdAt: string;
}

