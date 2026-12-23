// Loaded into the application process by the tests: reports every outgoing connection on stderr.
const net = require('node:net');

const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...request) {
  const [first, second] = Array.isArray(request[0]) ? request[0] : request;
  const target = typeof first === 'object' ? first : { port: first, host: second };
  process.stderr.write(`[connection] ${target.host}:${target.port}\n`);
  return connect.apply(this, request);
};
