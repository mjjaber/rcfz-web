import { checkout, type Env } from './checkout';
/** Serves the built site, plus one API route that opens a Stripe checkout page. */
export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const u = new URL(req.url);
    if (u.pathname === '/api/checkout') return checkout(req, env);
    if (u.pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    return env.ASSETS.fetch(req);
  },
};
