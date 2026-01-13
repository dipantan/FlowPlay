import React, { useState, useRef } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { Button } from 'heroui-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function WebViewPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [isLoading, setIsLoading] = useState(true);
  const hasLoaded = useRef(false); // Track if the webview has loaded

  const scheduleNotification = async (title: string, body: string, delaySeconds: number) => {
    const { status } = await Notifications.getPermissionsAsync();
    let finalStatus = status;
    if (status !== "granted") {
      const { status: newStatus } = await Notifications.requestPermissionsAsync();
      finalStatus = newStatus;
    }

    if (finalStatus !== "granted") {
      alert("Failed to get push token for push notification!");
      return;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: delaySeconds,
        repeats: false,
      },
    });
  };

  const handleWebViewLoad = () => {
    if (hasLoaded.current) return;
    hasLoaded.current = true; // Set loaded state

    setIsLoading(false);
    console.log("WebView loaded");
    scheduleNotification("WebView Ready", "The content is ready for you!", 1);
  };

  return (
    <View style={{ flex: 1, backgroundColor: 'white' }}>
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <WebView
          source={{ uri: 'https://docs.expo.dev/' }}
          pullToRefreshEnabled={true}
          onLoadStart={() => {
            setIsLoading(true);
            hasLoaded.current = false; // Reset loaded state
          }}
          onLoadEnd={handleWebViewLoad}
          style={{ flex: 1 }}
        />
        {isLoading && (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'white' }}>
            <ActivityIndicator size="large" />
          </View>
        )}
      </View>

      {/* Control Panel - do not show if webview is loading */}
      {!isLoading && (
        <View
          style={{
            padding: 24,
            paddingBottom: Math.max(insets.bottom, 24),
            gap: 12,
            borderTopWidth: 1,
            borderTopColor: '#e4e4e7',
            backgroundColor: '#fafafa'
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#18181b', marginBottom: 4 }}>
            Control Panel
          </Text>
          <Text style={{ fontSize: 14, color: '#71717a', marginBottom: 12 }}>
            Trigger local notifications or navigate to video.
          </Text>

          <Button
            onPress={() =>
              scheduleNotification(
                "Delayed Info",
                "This notification arrived after 2 seconds.",
                2
              )
            }
            className="w-full"
            variant="primary"
          >
            Notify in 2s
          </Button>

          <Button
            onPress={() =>
              scheduleNotification(
                "Reminder",
                "Don't forget to check the video player!",
                5
              )
            }
            className="w-full bg-emerald-600"
            variant="primary"
          >
            Notify in 5s
          </Button>

          <View style={{ height: 1, backgroundColor: '#e4e4e7', marginVertical: 8 }} />

          <Button
            onPress={async () => {
              const { status } = await Notifications.getPermissionsAsync();
              let finalStatus = status;
              if (status !== "granted") {
                const { status: newStatus } = await Notifications.requestPermissionsAsync();
                finalStatus = newStatus;
              }

              if (finalStatus !== "granted") {
                alert("Failed to get notification permission!");
                return;
              }

              await Notifications.scheduleNotificationAsync({
                content: {
                  title: "🎬 Video Player Ready",
                  body: "Tap to open the video player!",
                  sound: true,
                  data: { openVideo: true },
                },
                trigger: {
                  type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                  seconds: 2,
                  repeats: false,
                },
              });
            }}
            className="w-full bg-rose-600"
            variant="primary"
          >
            🔔 Send Video Notification
          </Button>

          <Button
            onPress={() => router.push('/video')}
            className="w-full"
            variant="secondary"
          >
            Open Video Player →
          </Button>
        </View>
      )}
    </View>
  );
}
