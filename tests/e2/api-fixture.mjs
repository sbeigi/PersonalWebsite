import { createServer } from 'node:http';

const articleId = '00000000-0000-4000-8000-000000000001';
const locales = {
  fa: { title: 'مقالهٔ آزمایشی', summary: 'محتوای ساختگی فقط برای بررسی نمای محلی.', body: 'این متن فقط fixture است و ادعای واقعی دربارهٔ سایت ندارد.' },
  en: { title: 'Fixture article', summary: 'Local fixture content for layout review.', body: 'This text is test-only fixture content and makes no factual claim about the site.' },
  tr: { title: 'Deneme makalesi', summary: 'Yerel yerleşim incelemesi için örnek içerik.', body: 'Bu metin yalnızca test fixture içeriğidir ve site hakkında gerçek bir iddia değildir.' },
};

function item(kind, locale, slug, title, summary, body) {
  return {
    id: articleId,
    kind,
    locale,
    slug,
    title,
    summary,
    body,
    seo: { title, description: summary },
    publishedAt: '2026-11-01T12:00:00Z',
    version: '00000000-0000-4000-8000-000000000002',
  };
}

const published = Object.entries(locales).flatMap(([locale, text]) => [
  item('Article', locale, 'qa-smoke', text.title, text.summary, text.body),
  item('Page', locale, 'about', `About fixture (${locale})`, text.summary, text.body),
  item('Page', locale, 'contact', `Contact fixture (${locale})`, text.summary, text.body),
  item('Project', locale, 'qa-project', `Project fixture (${locale})`, text.summary, text.body),
  item('Resource', locale, 'qa-resource', `Resource fixture (${locale})`, text.summary, text.body),
]);

const comment = {
  id: '00000000-0000-4000-8000-000000000011',
  parentId: null,
  body: 'A public approved fixture comment, with enough text to exercise normal line wrapping without including private data.',
  createdAt: '2026-11-20T10:00:00Z',
  author: 'Fixture Reader',
};

function sendJson(response, status, value, headers = {}) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });
  response.end(JSON.stringify(value));
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://127.0.0.1');
  const route = url.pathname;
  const adminCookie = (request.headers.cookie ?? '').split(';').some((part) => part.trim() === 'pb.session=e2-fixture-admin');

  const publicMatch = route.match(/^\/api\/v1\/public\/(Page|Article|Project|Resource)\/(fa|en|tr)(?:\/([^/]+))?$/);
  if (publicMatch && request.method === 'GET') {
    const [, kind, locale, slug] = publicMatch;
    const rows = published.filter((row) => row.kind === kind && row.locale === locale);
    if (!slug) return sendJson(response, 200, { items: rows, page: Number(url.searchParams.get("page") ?? 1), hasMore: false });
    const found = rows.find((row) => row.slug === decodeURIComponent(slug));
    return found ? sendJson(response, 200, found) : sendJson(response, 404, { error: 'not_found' });
  }

  if (/^\/api\/v1\/public\/content\/[0-9a-f-]+\/(fa|en|tr)\/comments$/i.test(route) && request.method === 'GET')
    return sendJson(response, 200, { page: Number(url.searchParams.get('page') ?? 1), pageSize: 25, items: [comment] });

  if (route === '/api/v1/auth/me' && request.method === 'GET') {
    return adminCookie
      ? sendJson(response, 200, { id: '00000000-0000-4000-8000-000000000010', userName: 'fixture-admin', displayName: 'Fixture Admin', emailVerified: true, roles: ['Admin', 'Moderator'] })
      : sendJson(response, 401, { error: 'unauthorized' });
  }
  if (route === '/api/v1/auth/notifications/preferences' && request.method === 'GET')
    return sendJson(response, adminCookie ? 200 : 401, adminCookie ? { replyNotificationsEnabled: true } : { error: 'unauthorized' });
  if (route === '/api/v1/auth/sessions' && request.method === 'GET') return sendJson(response, adminCookie ? 200 : 401, { items: [], page: 1, hasMore: false });
  if (route === '/api/v1/auth/csrf' && request.method === 'GET')
    return sendJson(response, 200, { token: 'e2-fixture-csrf-token' }, { 'set-cookie': 'pb.csrf=e2-fixture-csrf-cookie; Path=/; HttpOnly; SameSite=Lax' });

  if (route === '/api/v1/content' && request.method === 'GET') return sendJson(response, adminCookie ? 200 : 401, { items: [], page: 1, hasMore: false });
  if (route === '/api/v1/admin/comments' && request.method === 'GET') return sendJson(response, adminCookie ? 200 : 401, { page: 1, items: [] });
  if (route === '/api/v1/admin/media' && request.method === 'GET') return sendJson(response, adminCookie ? 200 : 401, { items: [] });
  if (route === '/api/v1/admin/contact' && request.method === 'GET') return sendJson(response, adminCookie ? 200 : 401, { items: [], page: 1, hasMore: false });
  if (route === '/api/v1/admin/newsletter' && request.method === 'GET') return sendJson(response, adminCookie ? 200 : 401, { items: [], page: 1, hasMore: false });

  sendJson(response, 404, { error: 'fixture_route_not_found', method: request.method, route });
});

const port = Number(process.env.E2_API_FIXTURE_PORT ?? 0);
server.listen(port, '127.0.0.1', () => {
  const address = server.address();
  console.log(`E2 API fixture listening on http://127.0.0.1:${address.port}`);
});
