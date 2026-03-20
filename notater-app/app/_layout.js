import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { supabase } from '../lib/supabase';
import AuthGate from './auth';

// Konfigurer hvordan varsler vises når appen er åpen
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true, 
    shouldShowBanner: true, 
    shouldShowList: true,   
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function Layout() {
  const [session, setSession] = useState(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    // Sjekk auth-status
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setInitialized(true);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    // Be om notifikasjons tilgang
    requestNotificationPermissions();

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  async function requestNotificationPermissions() {
    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== 'granted') return;
    }
  }

  if (!initialized) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!session) return <AuthGate />;

  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: 'Jobb Notater', headerShown: true }} />
      <Stack.Screen name="new-note" options={{ title: 'Nytt Notat', presentation: 'modal' }} />
      <Stack.Screen name="note-details" options={{ title: 'Notat Detaljer' }} />
    </Stack>
  );
}