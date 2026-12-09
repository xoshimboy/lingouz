import type { Server as HttpServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { serverConfig } from './config.ts';
import { verifyJwt } from './security.ts';

class RealtimeHub {
  private wss: WebSocketServer | null = null;
  private clients = new Set<WebSocket>();

  public attach(server: HttpServer): void {
    this.wss = new WebSocketServer({ server, path: '/ws' });
    this.wss.on('connection', (ws, req) => {
      const url = new URL(req.url || '/ws', 'http://localhost');
      const token = url.searchParams.get('token') || '';
      const claims = token ? verifyJwt(token, serverConfig.jwtSecret) : null;
      if (!claims) {
        ws.close(1008, 'Unauthorized');
        return;
      }

      this.clients.add(ws);
      this.broadcast({ type: 'presence:count', count: this.clients.size });

      ws.on('close', () => {
        this.clients.delete(ws);
        this.broadcast({ type: 'presence:count', count: this.clients.size });
      });

      ws.on('error', () => {
        this.clients.delete(ws);
      });
    });
  }

  public getOnlineCount(): number {
    return this.clients.size;
  }

  public broadcast(payload: Record<string, unknown>): void {
    const serialized = JSON.stringify(payload);
    for (const client of this.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    }
  }

  public close(): void {
    this.wss?.close();
    this.clients.clear();
  }
}

export const realtimeHub = new RealtimeHub();
