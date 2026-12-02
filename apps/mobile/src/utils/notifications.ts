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

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return false;

    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const alreadyScheduled = scheduled.some(
      (n) => n.content?.data?.type === 'DAILY_HOROSCOPE',
    );
    if (!alreadyScheduled) {
      // Immediate preview notification (3s) so user can verify it right now
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🌅 आजचे तुमचे राशीभविष्य (Daily Horoscope)',
          body: "Check your today's horoscope, lucky Muhurat & Kundali guidance on DevSutra!",
          data: { type: 'DAILY_HOROSCOPE_PREVIEW' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 3,
        },
      });

      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🌅 आजचे तुमचे राशीभविष्य (Daily Horoscope)',
          body: "Check your today's horoscope, lucky Muhurat & Kundali guidance on DevSutra!",
          data: { type: 'DAILY_HOROSCOPE' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: 7,
          minute: 30,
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
