import { Request } from 'express';

// Attached to req by the auth middleware after JWT is verified
export interface AuthPayload {
  userId:   string;
  role:     'TRAINER' | 'CLIENT';
  // Profile ID (trainer.id or client.id) — avoids an extra DB lookup in every controller
  profileId: string;
}

// Extends Express Request with the authenticated user
export interface AuthRequest extends Request {
  user?: AuthPayload;
}

// Standard API response shape — keeps all responses consistent
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?:   T;
  errors?: string[];
}
