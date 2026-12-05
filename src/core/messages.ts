
import { browser } from 'wxt/browser';

export type Message =
  | { type: 'bp:sync' }
  | { type: 'bp:import-history' }
  | { type: 'bp:refresh-badge' };

export interface ImportHistoryReply {
  ok: boolean;
  days?: number;
  seconds?: number;
  error?: string;
}

export function send<T = unknown>(message: Message): Promise<T> {
  return browser.runtime.sendMessage(message) as Promise<T>;
}

export function isMessage(value: unknown): value is Message {
  return typeof value === 'object' && value !== null && 'type' in value &&
    typeof (value as { type: unknown }).type === 'string' && (value as { type: string }).type.startsWith('bp:');
}

export const POPUP_PORT = 'bp:popup';
