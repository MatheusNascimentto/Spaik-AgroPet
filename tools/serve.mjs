import './build.mjs';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const folder = fileURLToPath(new URL('../dist/', import.meta.url));
const mimeTypes = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};
const port = Number(process.argv[2] || process.env.PORT || 4175);
const send = async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const pathname = decodeURIComponent(url.pathname);
  let file = resolve(folder, '.' + pathname, ...(pathname.endsWith('/') ? ['index.html'] : []));
  if (!file.startsWith(resolve(folder) + sep)) {
    response.writeHead(400).end();
    return;
  }
  let size;
  let status = 200;
  try {
    const info = await stat(file);
    if (info.isDirectory() && !pathname.endsWith('/')) {
      response.writeHead(308, {Location: url.pathname + '/' + url.search}).end();
      return;
    }
    if (!info.isFile()) throw new Error('Not a file');
    size = info.size;
  } catch {
    file = resolve(folder, '404.html');
    size = (await stat(file)).size;
    status = 404;
  }
  const headers = {'Content-Type': mimeTypes[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store'};
  let start = 0;
  let end = size - 1;
  if (status === 200 && extname(file) === '.mp4') {
    headers['Accept-Ranges'] = 'bytes';
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range || '');
    if (range) {
      start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
      end = range[1] && range[2] ? Math.min(end, Number(range[2])) : end;
      if (start > end) {
        response.writeHead(416, {'Content-Range': 'bytes */' + size}).end();
        return;
      }
      status = 206;
      headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + size;
    }
  }
  headers['Content-Length'] = end - start + 1;
  response.writeHead(status, headers);
  if (request.method === 'HEAD' || size === 0) response.end();
  else createReadStream(file, {start, end}).on('error', () => response.destroy()).pipe(response);
};

createServer((request, response) => {
  send(request, response).catch(() => {
    if (response.headersSent) response.destroy();
    else response.writeHead(400).end();
  });
}).listen(port, '127.0.0.1', () => console.log('Prévia em http://127.0.0.1:' + port + '/'));
