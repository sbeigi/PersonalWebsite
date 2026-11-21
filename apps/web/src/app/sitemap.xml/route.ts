export function GET() {
  // All public routes remain noindex until the integrated release is approved.
  // Omitting these URLs keeps the sitemap aligned with the active robots policy.
  const body = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>';
  return new Response(body, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
}
