import type {
  KanjiItem,
  Level,
  SrsCard,
  SyncQueueItem,
  VocabularyItem,
} from "@gemini-japanese/types";

/**
 * Structured local storage engine for mobile.
 * Manages separate tables/collections for Vocabulary, Kanji, Grammar,
 * SRS cards, and SyncQueue items.
 */
export class MobileLocalStorage {
  private inMemoryDb: Map<string, Map<string, any>> = new Map();

  constructor() {
    this.inMemoryDb.set("vocabulary", new Map());
    this.inMemoryDb.set("kanji", new Map());
    this.inMemoryDb.set("srs", new Map());
    this.inMemoryDb.set("sync_queue", new Map());
    this.inMemoryDb.set("settings", new Map());
  }

  private getTable(table: string): Map<string, any> {
    if (!this.inMemoryDb.has(table)) {
      this.inMemoryDb.set(table, new Map());
    }
    return this.inMemoryDb.get(table)!;
  }

  // --- Vocabulary Operations ---
  async getVocabulary(id: string): Promise<VocabularyItem | null> {
    return this.getTable("vocabulary").get(id) || null;
  }

  async getAllVocabulary(level?: Level): Promise<VocabularyItem[]> {
    const all = Array.from(this.getTable("vocabulary").values());
    if (level) {
      return all.filter((item) => item.level === level);
    }
    return all;
  }

  async saveVocabulary(item: VocabularyItem): Promise<void> {
    this.getTable("vocabulary").set(item.id, item);
  }

  // --- Kanji Operations ---
  async getKanji(id: string): Promise<KanjiItem | null> {
    return this.getTable("kanji").get(id) || null;
  }

  async getAllKanji(level?: Level): Promise<KanjiItem[]> {
    const all = Array.from(this.getTable("kanji").values());
    if (level) {
      return all.filter((item) => item.level === level);
    }
    return all;
  }

  async saveKanji(item: KanjiItem): Promise<void> {
    this.getTable("kanji").set(item.id, item);
  }

  // --- SRS Operations ---
  async getSrsCard(id: string): Promise<SrsCard | null> {
    return this.getTable("srs").get(id) || null;
  }

  async getAllSrsCards(): Promise<SrsCard[]> {
    return Array.from(this.getTable("srs").values());
  }

  async saveSrsCard(card: SrsCard): Promise<void> {
    this.getTable("srs").set(card.id, card);
  }

  // --- Sync Queue Operations ---
  async enqueueSync(item: Omit<SyncQueueItem, "id" | "timestamp" | "retries">): Promise<void> {
    const queueItem: SyncQueueItem = {
      ...item,
      id: `sync_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: Date.now(),
      retries: 0,
    };
    this.getTable("sync_queue").set(queueItem.id, queueItem);
  }

  async getSyncQueue(): Promise<SyncQueueItem[]> {
    return Array.from(this.getTable("sync_queue").values()).sort(
      (a, b) => a.timestamp - b.timestamp
    );
  }

  async removeSyncItem(id: string): Promise<void> {
    this.getTable("sync_queue").delete(id);
  }

  async clearSyncQueue(): Promise<void> {
    this.getTable("sync_queue").clear();
  }
}

export const mobileStorage = new MobileLocalStorage();
