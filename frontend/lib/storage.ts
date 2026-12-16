import { z } from "zod";

export const CURRENT_SCHEMA_VERSION = 1;
const SCHEMA_VERSION_KEY = "sh_schema_version";
const QUARANTINE_PREFIX = "sh_quarantine_";

export interface StorageUsage {
  usedBytes: number;
  quotaBytes: number;
  percent: number;
}

export interface StorageAdapter {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  keys(): string[];
  estimateUsage(): StorageUsage;
}

class LocalStorageAdapter implements StorageAdapter {
  get(key: string): string | null {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  set(key: string, value: string): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore quota or private-mode errors
    }
  }

  remove(key: string): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  }

  keys(): string[] {
    if (typeof window === "undefined") return [];
    try {
      const out: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i);
        if (k) out.push(k);
      }
      return out;
    } catch {
      return [];
    }
  }

  estimateUsage(): StorageUsage {
    const quotaBytes = 5 * 1024 * 1024; // ~5 MB standard browser localStorage quota
    if (typeof window === "undefined") {
      return { usedBytes: 0, quotaBytes, percent: 0 };
    }
    try {
      let totalChars = 0;
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i);
        if (!k) continue;
        const v = window.localStorage.getItem(k) ?? "";
        totalChars += k.length + v.length;
      }
      const usedBytes = totalChars * 2; // UTF-16
      return {
        usedBytes,
        quotaBytes,
        percent: Math.min(100, Math.round((usedBytes / quotaBytes) * 100)),
      };
    } catch {
      return { usedBytes: 0, quotaBytes, percent: 0 };
    }
  }
}

export const storageAdapter: StorageAdapter = new LocalStorageAdapter();

export function runStorageMigrations(): void {
  const rawVer = storageAdapter.get(SCHEMA_VERSION_KEY);
  const current = rawVer ? Number(rawVer) : 0;
  if (!Number.isFinite(current) || current < CURRENT_SCHEMA_VERSION) {
    storageAdapter.set(SCHEMA_VERSION_KEY, String(CURRENT_SCHEMA_VERSION));
  }
}

export function readValidated<T>(
  key: string,
  schema: z.ZodType<T>,
  fallback: T
): T {
  const raw = storageAdapter.get(key);
  if (!raw) return fallback;
  try {
    const parsed: unknown = JSON.parse(raw);
    const res = schema.safeParse(parsed);
    if (res.success) return res.data;
    // Quarantine corrupted payload without crashing
    storageAdapter.set(`${QUARANTINE_PREFIX}${key}_${Date.now()}`, raw);
    storageAdapter.remove(key);
    return fallback;
  } catch {
    storageAdapter.set(`${QUARANTINE_PREFIX}${key}_${Date.now()}`, raw);
    storageAdapter.remove(key);
    return fallback;
  }
}

export const BackupPayloadSchema = z.object({
  schemaVersion: z.number().int().default(1),
  exportedAt: z.string(),
  state: z.record(z.string(), z.unknown()),
});

export type BackupPayload = z.infer<typeof BackupPayloadSchema>;
