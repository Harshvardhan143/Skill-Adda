import { NextResponse } from 'next/server';
import { AUTH_COOKIE } from '@/lib/auth';

export async function POST() {
    const response = NextResponse.json({ success: true });

    // Clear the auth cookie by setting Max-Age to 0
    response.cookies.set(AUTH_COOKIE.name, '', {
        ...AUTH_COOKIE.options,
        maxAge: 0,
    });

    return response;
}
