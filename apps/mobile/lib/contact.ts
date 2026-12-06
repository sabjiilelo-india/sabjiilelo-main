import { Linking } from 'react-native';
import { SUPPORT } from '@sabjiilelo/shared';
import { toast } from '../components/toast';

/** Opens the device's mail app with the support address and a subject already filled in. */
export async function emailSupport(subject = 'Sabjii Le Lo – Support') {
  const url = `mailto:${SUPPORT.email}?subject=${encodeURIComponent(subject)}`;
  try {
    await Linking.openURL(url);
  } catch {
    toast(`No email app found. Write to us at ${SUPPORT.email}`);
  }
}
