import type { Status, Config } from './types';

const API_BASE = window.location.origin;

export const api = {
  async getStatus(): Promise<Status> {
    const res = await fetch(`${API_BASE}/api/status`);
    if (!res.ok) throw new Error('Failed to fetch status');
    return res.json();
  },

  async getConfig(): Promise<Config> {
    const res = await fetch(`${API_BASE}/api/config`);
    if (!res.ok) throw new Error('Failed to fetch config');
    return res.json();
  },

  async saveConfig(config: Partial<Config>): Promise<Config> {
    const res = await fetch(`${API_BASE}/api/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });
    if (!res.ok) throw new Error('Failed to save config');
    return res.json();
  },

  async resetConfig(): Promise<Config> {
    const res = await fetch(`${API_BASE}/api/config/reset`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to reset config');
    return res.json();
  },

  async executeAction(action: string): Promise<{ ok: boolean }> {
    const res = await fetch(`${API_BASE}/api/action/${action}`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error(`Failed to execute action: ${action}`);
    return res.json();
  },

  async setTimer(minutes: number): Promise<any> {
    const res = await fetch(`${API_BASE}/api/timer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ minutes }),
    });
    if (!res.ok) throw new Error('Failed to set timer');
    return res.json();
  },

  async cancelTimer(): Promise<any> {
    const res = await fetch(`${API_BASE}/api/timer`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to cancel timer');
    return res.json();
  },

  async discoverTVs(base?: string): Promise<{ found: string[] }> {
    const res = await fetch(`${API_BASE}/api/discover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(base ? { base } : {}),
    });
    if (!res.ok) throw new Error('Failed to discover TVs');
    return res.json();
  },
};
