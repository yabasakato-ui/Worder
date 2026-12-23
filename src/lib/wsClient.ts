type WSListener = (payload: Record<string, unknown>) => void;

export class WordSwitchSocket {
  private ws: WebSocket | null = null;
  private listeners = new Set<WSListener>();
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private intentionalClose = false;
  private identity: { playerId: string; name: string; avatarId: string; rating: number; blockedIds: string[] } | null = null;
  private activeRoomCode: string | null = null;
  private pendingQueue: Record<string, unknown>[] = [];
  public status: 'connecting' | 'connected' | 'disconnected' = 'disconnected';
  private statusListeners = new Set<(s: 'connecting' | 'connected' | 'disconnected') => void>();

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.intentionalClose = false;
    const url = this.getSocketUrl();
    if (!url) {
      this.setStatus('disconnected');
      return;
    }
    this.setStatus('connecting');

    try {
      this.ws = new WebSocket(url);
    } catch {
      this.setStatus('disconnected');
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      this.setStatus('connected');
      if (this.identity) {
        this.ws?.send(JSON.stringify({ type: 'auth:identify', ...this.identity }));
      }
      if (this.activeRoomCode) {
        this.ws?.send(JSON.stringify({ type: 'room:reconnect', roomCode: this.activeRoomCode }));
      }
      // Flush queued actions sent while connecting
      const queued = this.pendingQueue.splice(0, 20);
      for (const item of queued) {
        try {
          this.ws?.send(JSON.stringify(item));
        } catch {
          // ignore send race
        }
      }
      this.startHeartbeat();
    };

    this.ws.onmessage = (evt) => {
      try {
        const data = JSON.parse(String(evt.data)) as Record<string, unknown>;
        for (const fn of this.listeners) fn(data);
      } catch {
        // ignore invalid frame
      }
    };

    this.ws.onclose = () => {
      this.stopHeartbeat();
      this.setStatus('disconnected');
      if (!this.intentionalClose) {
        this.scheduleReconnect();
      }
    };

    this.ws.onerror = () => {
      this.ws?.close();
    };
  }

  disconnect() {
    this.intentionalClose = true;
    this.stopHeartbeat();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
    this.setStatus('disconnected');
  }

  identify(identity: { playerId: string; name: string; avatarId: string; rating: number; blockedIds: string[] }) {
    this.identity = identity;
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.send({ type: 'auth:identify', ...identity });
    }
  }

  setActiveRoom(code: string | null) {
    this.activeRoomCode = code;
  }

  send(payload: Record<string, unknown>) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      if (!this.getSocketUrl()) {
        return false;
      }
      if (payload.type !== 'room:heartbeat' && this.pendingQueue.length < 20) {
        this.pendingQueue.push(payload);
      }
      this.connect();
      return false;
    }
    try {
      this.ws.send(JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  subscribe(fn: WSListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  subscribeStatus(fn: (s: 'connecting' | 'connected' | 'disconnected') => void): () => void {
    this.statusListeners.add(fn);
    fn(this.status);
    return () => this.statusListeners.delete(fn);
  }

  private setStatus(s: 'connecting' | 'connected' | 'disconnected') {
    this.status = s;
    for (const fn of this.statusListeners) fn(s);
  }

  private scheduleReconnect() {
    if (this.reconnectTimer !== null) return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 2200);
  }

  private getSocketUrl(): string | null {
    const configuredUrl = import.meta.env.VITE_WS_URL?.trim();
    if (configuredUrl) {
      return configuredUrl;
    }
    if (window.location.hostname === 'github.io' || window.location.hostname.endsWith('.github.io')) {
      return null;
    }
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}/ws`;
  }

  private startHeartbeat() {
    this.stopHeartbeat();
    this.heartbeatTimer = window.setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.send({ type: 'room:heartbeat' });
      }
    }, 15000);
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }
}

export const gameSocket = new WordSwitchSocket();
