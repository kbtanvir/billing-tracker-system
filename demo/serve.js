// Serves the single demo page. Nothing else is exposed.
const { createServer } = require('http');
const { readFileSync } = require('fs');
const { join } = require('path');

createServer((request, response) => {
  if (request.url.split('?')[0] !== '/') {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  response.end(readFileSync(join(__dirname, 'index.html')));
}).listen(8082);
