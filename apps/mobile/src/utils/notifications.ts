import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestAndScheduleDailyHoroscope(): Promise<boolean> {
  try {
    if (Platform.OS === 'web') return false;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'DevSutra Daily Horoscope',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#8B2635',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return false;

    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const hasDaily = scheduled.some(
      (n) => n.content?.data?.type === 'DAILY_HOROSCOPE_MORNING',
    );
    if (!hasDaily) {
      // Cancel older preview/interval triggers so there are no stale duplicates
      for (const item of scheduled) {
        if (
          item.content?.data?.type === 'DAILY_HOROSCOPE' ||
          item.content?.data?.type === 'DAILY_HOROSCOPE_PREVIEW'
        ) {
          await Notifications.cancelScheduledNotificationAsync(item.identifier).catch(() => {});
        }
      }

      // Reliable Daily Morning Horoscope notification (08:00 AM every day)
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🌅 आजचे तुमचे राशीभविष्य (Daily Horoscope)',
          body: "Check your today's horoscope, lucky Muhurat & Kundali guidance on DevSutra!",
          data: { type: 'DAILY_HOROSCOPE_MORNING' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: 8,
          minute: 0,
        },
      });
    }
    return true;
  } catch {
    return false;
  }
}

export async function sendBookingConfirmedNotification(pujaTitle: string): Promise<void> {
  try {
    if (Platform.OS === 'web') return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🙏 Pandit Booking Confirmed!',
        body: `Your ${pujaTitle} booking is confirmed. Check My Bookings for details.`,
        data: { type: 'BOOKING_CONFIRMED' },
      },
      trigger: null,
    });
  } catch {
    // Non-blocking
  }
}
