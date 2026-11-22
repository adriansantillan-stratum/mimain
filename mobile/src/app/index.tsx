import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { useSavedAccount } from '@/lib/storage';
import { Colors } from '@/lib/theme';

export default function Index() {
  const { data, isPending } = useSavedAccount();
  if (isPending) return <View style={{ flex: 1, backgroundColor: Colors.bg }} />;
  return <Redirect href={data ? '/home' : '/login'} />;
}
