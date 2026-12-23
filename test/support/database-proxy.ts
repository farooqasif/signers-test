import { type AddressInfo, connect, createServer, type Server, type Socket } from 'node:net';

/** Stands between the application and PostgreSQL, and can lose the database's reply to a save. */
export class DatabaseProxy {
  private loseReply = false;
  private readonly sockets = new Set<Socket>();

  private constructor(
    private readonly server: Server,
    readonly url: string,
  ) {}

  static async start(databaseUrl: string): Promise<DatabaseProxy> {
    const target = new URL(databaseUrl);
    const server = createServer();
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const url = new URL(databaseUrl);
    url.port = String((server.address() as AddressInfo).port);
    const proxy = new DatabaseProxy(server, url.href);
    server.on('connection', (client) => proxy.forward(client, Number(target.port)));
    return proxy;
  }

  loseReplyToNextSave(): void {
    this.loseReply = true;
  }

  private forward(client: Socket, port: number): void {
    const database = connect(port, '127.0.0.1');
    let saveSent = false;
    for (const socket of [client, database]) {
      this.sockets.add(socket);
      socket.on('error', () => undefined);
      socket.on('close', () => {
        this.sockets.delete(socket);
        client.destroy();
        database.end();
      });
    }
    client.on('data', (data) => {
      if (this.loseReply && data.includes('INSERT INTO')) {
        this.loseReply = false;
        saveSent = true;
      }
      database.write(data);
    });
    database.on('data', (data) => {
      // PostgreSQL replies after it has committed. That reply is dropped with the connection.
      if (saveSent) client.destroy();
      else client.write(data);
    });
  }

  async stop(): Promise<void> {
    for (const socket of this.sockets) socket.destroy();
    await new Promise((resolve) => this.server.close(resolve));
  }
}
