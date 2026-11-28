import type { NotificationFrequency } from "@gemini-japanese/config";

export interface ScheduledNotification {
  id: string;
  title: string;
  body: string;
  frequency: NotificationFrequency;
  scheduledTime: string;
}

export class NotificationManager {
  private notificationsModule: any = null;

  constructor() {
    try {
      this.notificationsModule = require("expo-notifications");
    } catch {
      // In web or test environment, module is unavailable
    }
  }

  /**
   * Generates localized reminder messages based on PRD Section 31.
   */
  getReminderContent(
    dueCount: number,
    language: "English" | "Indonesian" | "Japanese" = "Japanese"
  ): { title: string; body: string } {
    switch (language) {
      case "Indonesian":
        return {
          title: "Waktunya Mengulang! (復習の時間です)",
          body: `Ada ${dueCount} kata yang siap untuk diulang hari ini. Selesaikan target harian Anda!`,
        };
      case "English":
        return {
          title: "Time for Japanese Review! (復習の時間です)",
          body: `You have ${dueCount} items due for spaced repetition today. Complete today's JLPT goal!`,
        };
      case "Japanese":
      default:
        return {
          title: "復習の時間です！",
          body: `${dueCount}個の単語が復習できます。今日のJLPTチャレンジを完了しましょう。`,
        };
    }
  }

  /**
   * Configures push notification reminders based on user frequency setting.
   */
  async configureSchedule(
    frequency: NotificationFrequency,
    dueCount: number = 10,
    language: "English" | "Indonesian" | "Japanese" = "Japanese"
  ): Promise<boolean> {
    if (frequency === "off") {
      if (this.notificationsModule?.cancelAllScheduledNotificationsAsync) {
        await this.notificationsModule.cancelAllScheduledNotificationsAsync();
      }
      return true;
    }

    const content = this.getReminderContent(dueCount, language);

    if (this.notificationsModule?.scheduleNotificationAsync) {
      try {
        await this.notificationsModule.cancelAllScheduledNotificationsAsync();

        // Daily trigger: every day at 19:00 (7 PM)
        await this.notificationsModule.scheduleNotificationAsync({
          content: {
            title: content.title,
            body: content.body,
            sound: true,
          },
          trigger: {
            hour: 19,
            minute: 0,
            repeats: frequency === "daily" || frequency === "3x_week",
          },
        });
      } catch {
        // Fallback or permission rejected
        return false;
      }
    }

    return true;
  }
}

export const notificationManager = new NotificationManager();
