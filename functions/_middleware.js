// Cloudflare Pages middleware: source files must never be served publicly.
export const onRequest = async (context) => {
  try {
    const path = new URL(context.request.url).pathname;
    if (path === '/README.md' || path === '/package.json' || path.startsWith('/_data/')) {
      return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
  } catch (e) { /* fall through to the asset */ }
  return context.next();
};
