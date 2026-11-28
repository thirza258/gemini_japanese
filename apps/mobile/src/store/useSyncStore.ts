import { create } from "zustand";
import type { SyncQueueItem } from "@gemini-japanese/types";
import { mobileStorage } from "../storage/localStorage";
import { authManager } from "./useAuthStore";

interface SyncStoreState {
  isSyncing: boolean;
  lastSyncedAt: number | null;
  pendingQueue: SyncQueueItem[];
  error: string | null;

  loadQueue: () => Promise<void>;
  enqueueAction: (item: Omit<SyncQueueItem, "id" | "timestamp" | "retries">) => Promise<void>;
  synchronize: () => Promise<boolean>;
}

export const useSyncStore = create<SyncStoreState>((set, get) => ({
  isSyncing: false,
  lastSyncedAt: null,
  pendingQueue: [],
  error: null,

  loadQueue: async () => {
    const queue = await mobileStorage.getSyncQueue();
    set({ pendingQueue: queue });
  },

  enqueueAction: async (action) => {
    await mobileStorage.enqueueSync(action);
    const queue = await mobileStorage.getSyncQueue();
    set({ pendingQueue: queue });
  },

  synchronize: async () => {
    const user = authManager.getUser();
    if (!user) {
      // Guest mode - changes stay local without sync error
      return true;
    }

    set({ isSyncing: true, error: null });

    try {
      const queue = await mobileStorage.getSyncQueue();
      const client = authManager.getClient();

      // Retrieve existing remote progress to merge safely
      const remoteRes = await client.progress.get(user.id).catch(() => ({ data: null }));
      const currentRemote = remoteRes?.data || {
        progress: {
          version: 1,
          level: "N5",
          goal: 20,
          events: [],
          learned: [],
        },
        history: [],
      };

      // Apply queued items non-destructively
      const learnedSet = new Set(currentRemote.progress?.learned || []);
      const events = [...(currentRemote.progress?.events || [])];

      for (const item of queue) {
        if (item.entity === "srs" || item.entity === "vocabulary" || item.entity === "kanji") {
          const conceptId = (item.data as any)?.conceptId || (item.data as any)?.id;
          if (conceptId) learnedSet.add(conceptId);
          events.push({
            id: conceptId || `event_${item.timestamp}`,
            module: item.entity === "kanji" ? "kanji" : "courses",
            level: (item.data as any)?.level || "N5",
            correct: true,
            date: new Date(item.timestamp).toISOString().split("T")[0],
          });
        }
      }

      const mergedPayload = {
        ...currentRemote,
        progress: {
          ...currentRemote.progress,
          learned: Array.from(learnedSet),
          events: events.slice(-500), // keep latest 500 events
        },
      };

      await client.progress.save(user.id, mergedPayload);

      // Clear synced items
      await mobileStorage.clearSyncQueue();

      set({
        isSyncing: false,
        lastSyncedAt: Date.now(),
        pendingQueue: [],
      });
      return true;
    } catch (err: any) {
      set({
        isSyncing: false,
        error: err.message || "Sync failed. Will retry when connected.",
      });
      return false;
    }
  },
}));
