import type { APIRoute } from 'astro'

// Every .astro page in this folder is a route, so the sitemap is built from
// the folder itself. A page added here is listed without touching this file.
const pages = import.meta.glob('./*.astro')
const EXCLUDED = new Set(['404'])

export const GET: APIRoute = ({ site }) => {
  const base = (site?.href ?? 'https://kim.han-minjok.org/').replace(/\/$/, '')

  const paths = Object.keys(pages)
    .map((file) => file.replace(/^\.\//, '').replace(/\.astro$/, ''))
    .filter((name) => !EXCLUDED.has(name))
    .map((name) => (name === 'index' ? '/' : `/${name}/`))
    .sort()

  const urls = paths.map((path) => `  <url><loc>${base}${path}</loc></url>`).join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  })
}
