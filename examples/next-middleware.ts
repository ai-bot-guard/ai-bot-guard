// Next.js: save as middleware.ts in your project root.
import { NextResponse, type NextRequest } from 'next/server';
import { createFetchGuard } from 'ai-bot-guard/fetch';

const guard = createFetchGuard({
  block: ['training', 'data-provider'],
  paths: [{ path: '/blog/*', block: ['all'] }],
});

export function middleware(req: NextRequest) {
  return guard(req) ?? NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
