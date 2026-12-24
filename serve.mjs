import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve, sep, extname } from 'node:path'
// SERVICE
const root = fileURLToPath(new URL('./dist/', import.meta.url))
const mount = ''
const port = Number(process.env.PORT ?? 7109)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
}
const server = http.createServer(async (req, res) => {
  try {
    const origin = 'http://127.0.0.1:' + server.address().port
    if (req.headers.host !== new URL(origin).host) return res.writeHead(403).end()
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    const route = decodeURIComponent(new URL(req.url, origin).pathname)
    // HANDLE
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end()
    if (mount && (route === '/' || route === mount))
      return res.writeHead(302, { Location: mount + '/' }).end()
    if (!route.startsWith(mount + '/') || route.includes('\\') || route.includes('\0'))
      return res.writeHead(404).end()
    let file = resolve(
      root,
      '.' + route.slice(mount.length) + (route.endsWith('/') ? 'index.html' : ''),
    )
    if (!file.startsWith(root) || file.includes(sep + '..' + sep)) return res.writeHead(403).end()
    const body = await readFile(file)
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' })
    res.end(req.method === 'HEAD' ? undefined : body)
  } catch {
    res.writeHead(404).end('File unavailable. Run npm run build first.')
  }
})
server.listen(port, '127.0.0.1', () =>
  console.log('http://127.0.0.1:' + server.address().port + mount + '/'),
)
