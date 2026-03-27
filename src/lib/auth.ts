import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';

export const SECRET_KEY = process.env.JWT_SECRET || "my_super_secret_jwt_key_for_auth";

export const AUTH_COOKIE = {
    name: 'auth_token',
    options: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict' as const,
        path: '/'
    }
};

export const verifyAuth = (req: NextRequest) => {
  let token = null;

  // 1. Try to get token from Authorization header
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } 
  
  // 2. Fallback to getting token from cookies
  if (!token) {
    token = req.cookies.get(AUTH_COOKIE.name)?.value || null;
  }

  if (!token) {
    return null;
  }
  
  try {
    const decoded = jwt.verify(token, SECRET_KEY);
    return decoded as any;
  } catch (error) {
    return null;
  }
};

export const requireRole = (decodedToken: any, allowedRoles: string[]) => {
    if (!decodedToken || !decodedToken.role) return false;
    return allowedRoles.includes(decodedToken.role);
};
