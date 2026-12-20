import { useEffect, useRef } from 'react';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useQueryClient } from '@tanstack/react-query';
import { qk } from '@sabjiilelo/api-client';
import { appPathFor, notificationTarget } from '@sabjiilelo/shared';
import { useAuth } from '../lib/auth';

/**
 * Opens the right screen when a push notification is tapped (from the background, or when it launched the app).
 * A tap made while logged out is remembered and opened right after login.
 */
export function NotificationRouter() {
  const { user } = useAuth();
  const last = Notifications.useLastNotificationResponse();
  const id = last?.notification.request.identifier;
  const handled = useRef<string | null>(null);
  const qc = useQueryClient();

  // A push that arrives while the app is open updates the unread badge straight away.
  useEffect(() => {
    const sub = Notifications.addNotificationReceivedListener(() => qc.invalidateQueries({ queryKey: qk.notifications }));
    return () => sub.remove();
  }, [qc]);

  useEffect(() => {
    if (!user || !last || !id || handled.current === id) return;
    handled.current = id;
    const href = appPathFor(user.role, notificationTarget(last.notification.request.content.data));
    // Let the navigator finish mounting on a cold start before pushing.
    if (href) setTimeout(() => router.push(href as never), 400);
  }, [id, user?.id]);

  return null;
}
