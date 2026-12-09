import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import next from 'next';

if (existsSync('.env')) process.loadEnvFile('.env');
if (!process.env.TEACHER_PASSWORD) throw new Error('Defina TEACHER_PASSWORD no ambiente ou em .env.');
const dev = process.argv.includes('--dev');
const hostname = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);
const app = next({ dev, hostname, port });
await app.prepare();
const handle = app.getRequestHandler();
const server = createServer(handle);
server.once('error', async (error) => {
  console.error(`Não foi possível iniciar o servidor em ${hostname}:${port}. ${error.message}`);
  process.exitCode = 1;
  await app.close();
});
server.listen(port, hostname, () => {
  console.log(`HTTP listening on http://${hostname}:${server.address().port}`);
});
