import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const qaDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.dirname(qaDirectory);
const distDirectory = path.join(projectDirectory, 'dist');
const host = '127.0.0.1';

function readPort() {
  const cliIndex = process.argv.indexOf('--port');
  const raw = cliIndex >= 0 ? process.argv[cliIndex + 1] : process.env.QA_PORT;
  const port = Number(raw || 4174);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error(`Некорректный порт QA: ${raw}`);
  }
  return port;
}

const port = readPort();
const contentTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.jpeg', 'image/jpeg'],
  ['.jpg', 'image/jpeg'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.map', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.ttf', 'font/ttf'],
  ['.woff', 'font/woff'],
  ['.woff2', 'font/woff2'],
]);

function sendText(response, status, body, type = 'text/plain; charset=utf-8') {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': type,
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(body);
}

function redirect(response, location) {
  response.writeHead(302, { Location: location, 'Cache-Control': 'no-store' });
  response.end();
}

function safePath(baseDirectory, requestPath) {
  const relative = requestPath.replace(/^\/+/, '');
  const candidate = path.resolve(baseDirectory, relative || 'index.html');
  const base = path.resolve(baseDirectory);
  const relativeToBase = path.relative(base, candidate);
  return relativeToBase && !relativeToBase.startsWith('..') && !path.isAbsolute(relativeToBase)
    ? candidate
    : null;
}

async function serveFile(response, baseDirectory, requestPath, spaFallback = false) {
  let filePath = safePath(baseDirectory, requestPath);
  if (!filePath) {
    sendText(response, 403, 'Доступ запрещён');
    return;
  }

  try {
    const info = await stat(filePath);
    if (info.isDirectory()) filePath = path.join(filePath, 'index.html');
    await stat(filePath);
  } catch {
    if (!spaFallback) {
      sendText(response, 404, 'Файл не найден');
      return;
    }
    filePath = path.join(baseDirectory, 'index.html');
  }

  const extension = path.extname(filePath).toLowerCase();
  response.writeHead(200, {
    'Cache-Control': 'no-store',
    'Content-Type': contentTypes.get(extension) || 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
  });
  createReadStream(filePath).pipe(response);
}

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url || '/', `http://${host}:${port}`);
    const pathname = decodeURIComponent(url.pathname);

    if (pathname === '/favicon.ico') {
      response.writeHead(204, { 'Cache-Control': 'no-store' });
      response.end();
      return;
    }

    if (pathname === '/health') {
      sendText(
        response,
        200,
        JSON.stringify({ status: 'ok', app: '/synergy-notes-mobile/', qa: '/manual-qa/' }),
        'application/json; charset=utf-8',
      );
      return;
    }
    if (pathname === '/') {
      redirect(response, '/manual-qa/');
      return;
    }
    if (pathname === '/manual-qa') {
      redirect(response, '/manual-qa/');
      return;
    }
    if (pathname === '/synergy-notes-mobile') {
      redirect(response, '/synergy-notes-mobile/');
      return;
    }
    if (pathname.startsWith('/manual-qa/')) {
      await serveFile(response, qaDirectory, pathname.slice('/manual-qa/'.length));
      return;
    }
    if (pathname.startsWith('/synergy-notes-mobile/')) {
      await serveFile(response, distDirectory, pathname.slice('/synergy-notes-mobile/'.length), true);
      return;
    }
    sendText(response, 404, 'Маршрут не найден');
  } catch (error) {
    sendText(response, 500, `Ошибка QA-сервера: ${error instanceof Error ? error.message : error}`);
  }
});

server.listen(port, host, () => {
  console.log(`Manual QA: http://${host}:${port}/manual-qa/`);
  console.log(`Приложение: http://${host}:${port}/synergy-notes-mobile/`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
