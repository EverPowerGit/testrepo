import type { ContractMessage, ContractResponse, ContractEvent, AbiDescriptor } from '../types';

const HotPocket = (window as any).HotPocket;

interface PendingResolver { resolve: (value: any) => void; reject: (reason?: any) => void }

type EventListener = (evt: ContractEvent) => void;

export default class ContractService {
  private static instance: ContractService;
  private client: any = null;
  private keyPair: { publicKey: string } | null = null;
  private connected = false;
  private mockMode = false;
  private readonly servers: string[] = (import.meta.env.VITE_CONTRACT_URLS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  private writeQueue: PendingResolver[] = [];
  private eventSubscribers: Set<EventListener> = new Set();
  private recentEvents: ContractEvent[] = [];

  private constructor() {}

  static getInstance(): ContractService {
    if (!ContractService.instance) ContractService.instance = new ContractService();
    return ContractService.instance;
  }

  getPublicKeyHex(): string | null { return this.keyPair?.publicKey ?? null; }

  getRecentEvents(): ContractEvent[] { return [...this.recentEvents]; }

  subscribeToEvents(listener: EventListener): () => void {
    this.eventSubscribers.add(listener);
    return () => this.eventSubscribers.delete(listener);
  }

  async init(): Promise<boolean> {
    if (import.meta.env.VITE_MOCK_MODE === 'true') {
      this.mockMode = true;
      console.warn('Running in MOCK MODE — set VITE_MOCK_MODE=false to connect to HotPocket nodes.');
      return true;
    }

    if (!HotPocket) throw new Error('HotPocket SDK not found. Ensure CDN script in index.html loads before app.');
    if (this.servers.length === 0) throw new Error('No contract URLs configured. Set VITE_CONTRACT_URLS or enable mock mode.');

    if (!this.keyPair) this.keyPair = await HotPocket.generateKeys();
    if (!this.client) this.client = await HotPocket.createClient(this.servers, this.keyPair);

    this.registerEvents();

    if (!this.connected) {
      const ok = await this.client.connect();
      if (!ok) throw new Error('HotPocket connection failed. Check VITE_CONTRACT_URLS or enable mock mode.');
      this.connected = true;
    }

    return true;
  }

  private registerEvents(): void {
    if (!this.client) return;
    this.client.on(HotPocket.events.disconnect, () => { this.connected = false; window.location.reload(); });
    this.client.on(HotPocket.events.connectionChange, (server: string, action: string) => { console.log(`HotPocket ${action}: ${server}`); });
    this.client.on(HotPocket.events.contractOutput, (r: { outputs: unknown[] }) => {
      for (const raw of r.outputs) {
        const parsed = this.deserialize<ContractResponse>(raw);
        // Dispatch events to subscribers
        if (parsed?.events && Array.isArray(parsed.events)) {
          for (const ev of parsed.events) {
            this.recentEvents.unshift(ev);
            if (this.recentEvents.length > 25) this.recentEvents.pop();
            this.eventSubscribers.forEach((l) => l(ev));
          }
        }
        // Resolve next pending promise (FIFO)
        const pending = this.writeQueue.shift();
        if (!pending) continue;
        if (parsed.error) pending.reject(parsed.error);
        else pending.resolve(parsed.success);
      }
    });
  }

  async submit<T = unknown>(message: ContractMessage): Promise<T> {
    if (this.mockMode) return this.mockResponse<T>(message);
    if (!this.client) throw new Error('Contract client not initialized.');
    const pending = new Promise<T>((resolve, reject) => this.writeQueue.push({ resolve: resolve as (v: any) => void, reject }));
    const input = await this.client.submitContractInput(this.serialize(message));
    const status = await input.submissionStatus;
    if (status?.status !== 'accepted') {
      this.writeQueue.pop();
      throw new Error(`Ledger rejection: ${status?.reason ?? 'Unknown reason'}`);
    }
    return pending;
  }

  async getABI(): Promise<AbiDescriptor | null> {
    try {
      const res = await this.submit<AbiDescriptor>({ Service: 'ABI', Action: 'GetABI' });
      return res ?? null;
    } catch {
      return null;
    }
  }

  private serialize(payload: unknown): string { return JSON.stringify(payload); }
  private deserialize<T>(output: unknown): T {
    if (typeof output === 'string') { try { return JSON.parse(output) as T; } catch { return output as T; } }
    return output as T;
  }

  // Mock mode
  private async mockResponse<T>(message: ContractMessage): Promise<T> {
    await new Promise((r) => setTimeout(r, 120));
    // Minimal fixtures for UI demo
    if (message.Service === 'EMPLOYEE' && message.Action === 'ListEmployees') {
      return { items: [
        { Id: 1, AccountAddress: 'rHb9CJA...', FullName: 'Alice', Email: 'alice@example.com', DepartmentId: 1, Position: 'Engineer', ManagerAddress: 'rHb9CJA...', StartDate: Math.floor(Date.now()/1000)-86400*100, Salary: 100000, Status: 'ACTIVE', Metadata: '{}', DocumentHashes: '[]', CreatedAt: Date.now(), UpdatedAt: Date.now() },
        { Id: 2, AccountAddress: 'rHb9CJB...', FullName: 'Bob', Email: 'bob@example.com', DepartmentId: 1, Position: 'Engineer', ManagerAddress: 'rHb9CJA...', StartDate: Math.floor(Date.now()/1000)-86400*200, Salary: 90000, Status: 'ACTIVE', Metadata: '{}', DocumentHashes: '[]', CreatedAt: Date.now(), UpdatedAt: Date.now() },
      ], offset: 0, limit: 20 } as any;
    }
    if (message.Service === 'PAYROLL' && message.Action === 'ListMyPayrolls') {
      return { items: [], offset: 0, limit: 20 } as any;
    }
    if (message.Service === 'LEAVE' && message.Action === 'ListLeaveRequests') {
      return { items: [], offset: 0, limit: 20 } as any;
    }
    if (message.Service === 'ATTENDANCE' && message.Action === 'ListAttendance') {
      return { items: [], offset: 0, limit: 20 } as any;
    }
    if (message.Service === 'DEPARTMENT' && message.Action === 'ListDepartments') {
      return { items: [ { Id: 1, Name: 'Engineering', Description: 'Core', ManagerAddress: 'rHb9CJA...', Active: 1, CreatedAt: Date.now(), UpdatedAt: Date.now() } ], offset: 0, limit: 20 } as any;
    }
    // Generic OK
    return ({}) as T;
  }
}
