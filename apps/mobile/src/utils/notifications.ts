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
    const hasHourlyDaily = scheduled.some(
      (n) => n.content?.data?.type === 'HOURLY_HOROSCOPE_V2',
    );
    if (!hasHourlyDaily) {
      for (const item of scheduled) {
        const t = item.content?.data?.type;
        if (
          t === 'DAILY_HOROSCOPE' ||
          t === 'DAILY_HOROSCOPE_PREVIEW' ||
          t === 'DAILY_HOROSCOPE_MORNING'
        ) {
          await Notifications.cancelScheduledNotificationAsync(item.identifier).catch(() => {});
        }
      }

      // Schedule exact top-of-the-hour DAILY triggers (7 AM to 10 PM: 7:00, 8:00, 9:00, ..., 22:00)
      const hours = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
      for (const h of hours) {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: '🌅 आजचे तुमचे राशीभविष्य (Daily Horoscope)',
            body: "Check your today's horoscope, lucky Muhurat & Kundali guidance on DevSutra!",
            data: { type: 'HOURLY_HOROSCOPE_V2', hour: h },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: h,
            minute: 0,
          },
        });
      }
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
