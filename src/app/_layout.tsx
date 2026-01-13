import "../global.css";
import React, { useEffect } from "react";
import { Stack } from "expo-router";
import { HeroUINativeProvider } from 'heroui-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import * as SystemUI from 'expo-system-ui';
import { useRouter } from 'expo-router';
import config from "../config/hero-ui";
import { StatusBar } from "react-native";

// Configure notifications to show alert even when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const Layout = () => {
  const router = useRouter();

  useEffect(() => {
    // Set root view background clean for edge-to-edge
    SystemUI.setBackgroundColorAsync('#ffffff');
  }, []);

  // Handle notification tap - navigate to video page
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;
      if (data?.openVideo) {
        router.push('/video');
      }
    });

    return () => subscription.remove();
  }, [router]);

  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle="dark-content"
        translucent={true}
      />
      <GestureHandlerRootView style={{ flex: 1 }}>
        <HeroUINativeProvider config={config}>
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: '#f4f4f5' },
              headerTintColor: '#09090b',
              headerTitleStyle: { fontWeight: 'bold' },
              contentStyle: { backgroundColor: '#ffffff' }
            }}
          >
            <Stack.Screen name="index" options={{ title: 'FlowPlay WebView' }} />
            <Stack.Screen name="video" options={{ headerShown: false }} />
          </Stack>
        </HeroUINativeProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

export default Layout;

