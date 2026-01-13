import { useEvent } from "expo";
import { useVideoPlayer, VideoView } from "expo-video";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StatusBar,
  BackHandler,
  FlatList,
  StyleSheet,
  ViewStyle,
} from "react-native";
import {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
  ReactNode,
} from "react";
import * as ScreenOrientation from "expo-screen-orientation";
import Slider from "@react-native-community/slider";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

const VIDEO_STREAMS = [
  {
    id: "1",
    title: "Big Buck Bunny",
    description: "Animated short film",
    url: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    thumbnail: "🐰",
  },
  {
    id: "2",
    title: "Tears of Steel",
    description: "Sci-fi short film",
    url: "https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8",
    thumbnail: "🤖",
  },
  {
    id: "3",
    title: "Apple HLS Test",
    description: "Apple test stream",
    url: "https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8",
    thumbnail: "🍎",
  },
  {
    id: "4",
    title: "Elephant Dream",
    description: "Animated short",
    url: "https://cdn.bitmovin.com/content/assets/art-of-motion-dash-hls-progressive/m3u8s/f08e80da-bf1d-4e3d-8899-f0f6155f6efa.m3u8",
    thumbnail: "🐘",
  },
];

const formatTime = (seconds: number): string => {
  if (isNaN(seconds) || seconds < 0) return "0:00";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  }
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

interface ControlButtonProps {
  onPress: () => void;
  size?: number;
  children: ReactNode;
  style?: ViewStyle;
}

const ControlButton = ({
  onPress,
  size = 48,
  children,
  style = {},
}: ControlButtonProps) => (
  <Pressable
    onPress={onPress}
    style={[
      styles.controlButton,
      {
        width: size,
        height: size,
        borderRadius: size / 2,
      },
      style,
    ]}
  >
    {children}
  </Pressable>
);

const BufferingLoader = () => (
  <View style={styles.loaderContainer}>
    <ActivityIndicator size="large" color="#ffffff" />
  </View>
);

export default function VideoScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const videoViewRef = useRef<VideoView>(null);
  const [currentStreamIndex, setCurrentStreamIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekTime, setSeekTime] = useState(0);

  const currentStream = VIDEO_STREAMS[currentStreamIndex];
  // ReturnType necessary because NodeJS.Timeout vs number conflict in RN vs Web envs
  const hideControlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const videoSource = useMemo(
    () => ({
      uri: currentStream.url,
      useCaching: false,
    }),
    [currentStream.url]
  );

  const player = useVideoPlayer(videoSource, (player) => {
    player.loop = true;
    player.play();
  });

  const switchStream = useCallback(
    (index: number) => {
      if (index !== currentStreamIndex) {
        setCurrentStreamIndex(index);
        setCurrentTime(0);
        setDuration(0);
      }
    },
    [currentStreamIndex]
  );

  // We use useEvent here to subscribe to player updates efficiently without polling
  const { isPlaying } = useEvent(player, "playingChange", {
    isPlaying: player.playing,
  });
  const { muted } = useEvent(player, "mutedChange", { muted: player.muted });
  const { status } = useEvent(player, "statusChange", {
    status: player.status,
  });

  useEffect(() => {
    const subscription = player.addListener("statusChange", (payload) => {
      if (payload.status === "error" && payload.error) {
        console.error("Video Player Error:", payload.error);
      }
    });
    return () => subscription.remove();
  }, [player]);

  useEffect(() => {
    // Important: intercept back button to exit fullscreen first instead of navigating back immediately
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (isFullscreen) {
          exitFullscreen();
          return true;
        }
        return false;
      }
    );
    return () => backHandler.remove();
  }, [isFullscreen]);

  useEffect(() => {
    StatusBar.setBarStyle("light-content", true);
    StatusBar.setHidden(isFullscreen, "fade");
    return () => {
      StatusBar.setBarStyle("dark-content", true);
      StatusBar.setHidden(false, "fade");
    };
  }, [isFullscreen]);

  useEffect(() => {
    if (!showControls) return;

    // While useEvent handles status changes, playback progress (time) needs frequent updates.
    // We use a manual interval here to throttle updates to 500ms, balancing UI responsiveness vs performance.
    const interval = setInterval(() => {
      if (!isSeeking && player) {
        const newTime = player.currentTime || 0;
        const newDuration = player.duration || 0;

        if (Math.abs(currentTime - newTime) > 0.5) setCurrentTime(newTime);
        if (duration !== newDuration) setDuration(newDuration);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [player, isSeeking, showControls, currentTime, duration]);

  useEffect(() => {
    if (showControls && isPlaying) {
      if (hideControlsTimer.current) {
        clearTimeout(hideControlsTimer.current);
      }
      hideControlsTimer.current = setTimeout(() => {
        setShowControls(false);
      }, 4000);
    }
    return () => {
      if (hideControlsTimer.current) {
        clearTimeout(hideControlsTimer.current);
      }
    };
  }, [showControls, isPlaying]);

  const toggleControls = () => setShowControls((prev) => !prev);

  const enterFullscreen = async () => {
    setIsFullscreen(true);
    setShowControls(true);
    try {
      // Force landscape for better viewing experience
      await ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.LANDSCAPE
      );
    } catch (e) {
      console.warn("Orientation lock failed:", e);
    }
  };

  const exitFullscreen = async () => {
    setIsFullscreen(false);
    setShowControls(true);
    try {
      // Restore portrait mode. The timeout is a hacky workaround for some Android devices
      // that don't animate the rotation smoothly if unlocked immediately.
      await ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.PORTRAIT_UP
      );
      setTimeout(async () => {
        await ScreenOrientation.unlockAsync();
      }, 300);
    } catch (e) {
      console.warn("Orientation unlock failed:", e);
    }
  };

  const seekBy = useCallback(
    (seconds: number) => {
      const newTime = Math.max(
        0,
        Math.min(duration, player.currentTime + seconds)
      );
      player.currentTime = newTime;
      setCurrentTime(newTime);
    },
    [duration, player]
  );

  const onSeekStart = useCallback(() => {
    setIsSeeking(true);
    setSeekTime(player.currentTime || 0);
  }, [player]);

  const onSeekChange = useCallback((value: number) => setSeekTime(value), []);

  const onSeekComplete = useCallback(
    (value: number) => {
      player.currentTime = value;
      setCurrentTime(value);
      setIsSeeking(false);
    },
    [player]
  );

  const sliderValue = useMemo(
    () => (isSeeking ? seekTime : currentTime),
    [isSeeking, seekTime, currentTime]
  );

  const renderOverlayControls = () => (
    <View style={styles.overlayContainer} pointerEvents="box-none">
      <Pressable
        onPress={toggleControls}
        style={[
          styles.overlayBackdrop,
          {
            backgroundColor: showControls
              ? "rgba(0, 0, 0, 0.4)"
              : "transparent",
          },
        ]}
      />

      <View
        style={[
          styles.controlsWrapper,
          {
            paddingTop: isFullscreen ? Math.max(insets.top, 8) : 0,
            paddingBottom: isFullscreen ? Math.max(insets.bottom, 8) : 0,
            paddingLeft: isFullscreen ? Math.max(insets.left, 8) : 0,
            paddingRight: isFullscreen ? Math.max(insets.right, 8) : 0,
            opacity: showControls ? 1 : 0,
          },
        ]}
        pointerEvents={showControls ? "box-none" : "none"}
      >
        <View style={[styles.topBar, { paddingTop: isFullscreen ? 16 : 8 }]}>
          <Pressable
            onPress={() => (isFullscreen ? exitFullscreen() : router.back())}
            style={styles.backButton}
          >
            <Text style={styles.backButtonText}>← Back</Text>
          </Pressable>

          <View style={styles.topRightControls}>
            <ControlButton
              onPress={() => {
                player.muted = !muted;
              }}
              size={36}
            >
              <Text style={styles.emojiIcon}>{muted ? "🔇" : "🔊"}</Text>
            </ControlButton>

            {!isFullscreen && (
              <ControlButton onPress={enterFullscreen} size={36}>
                <Text style={styles.iconText}>⛶</Text>
              </ControlButton>
            )}
          </View>
        </View>

        <View style={styles.centerControls}>
          <ControlButton onPress={() => seekBy(-10)} size={52}>
            <View style={styles.skipButtonContent}>
              <Text style={styles.skipIcon}>↺</Text>
              <Text style={styles.skipText}>10</Text>
            </View>
          </ControlButton>

          <ControlButton
            onPress={() => (isPlaying ? player.pause() : player.play())}
            size={72}
            style={styles.playPauseButton}
          >
            <Text
              style={[styles.playPauseIcon, { marginLeft: isPlaying ? 0 : 4 }]}
            >
              {isPlaying ? "⏸" : "▶"}
            </Text>
          </ControlButton>

          <ControlButton onPress={() => seekBy(10)} size={52}>
            <View style={styles.skipButtonContent}>
              <Text style={styles.skipIcon}>↻</Text>
              <Text style={styles.skipText}>10</Text>
            </View>
          </ControlButton>
        </View>

        <View
          style={[styles.bottomBar, { paddingBottom: isFullscreen ? 24 : 12 }]}
        >
          <View style={styles.timeContainer}>
            <Text style={styles.timeText}>
              {formatTime(isSeeking ? seekTime : currentTime)}
            </Text>
            <Text style={styles.timeText}>{formatTime(duration)}</Text>
          </View>

          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={duration > 0 ? duration : 1}
            value={sliderValue}
            onSlidingStart={onSeekStart}
            onValueChange={onSeekChange}
            onSlidingComplete={onSeekComplete}
            minimumTrackTintColor="#e11d48"
            maximumTrackTintColor="rgba(255, 255, 255, 0.3)"
            thumbTintColor="#e11d48"
          />
        </View>
      </View>
    </View>
  );

  const VideoContent = (
    <View style={styles.flexOne}>
      <VideoView
        ref={videoViewRef}
        player={player}
        style={styles.fullSize}
        nativeControls={false}
        contentFit="contain"
        allowsPictureInPicture={true}
      />
      {status === "loading" && <BufferingLoader />}
      {renderOverlayControls()}
    </View>
  );

  if (isFullscreen) {
    return <View style={styles.fullscreenContainer}>{VideoContent}</View>;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.inlinePlayer}>{VideoContent}</View>

      <View style={styles.infoContainer}>
        <View style={styles.metadataContainer}>
          <Text style={styles.titleText}>{currentStream.title}</Text>
          <Text style={styles.descriptionText}>
            {currentStream.description}
          </Text>
        </View>

        <View style={styles.flexOne}>
          <Text style={styles.upNextText}>UP NEXT</Text>
          <FlatList
            data={VIDEO_STREAMS}
            keyExtractor={(item) => item.id}
            renderItem={({ item, index }) => (
              <Pressable
                onPress={() => switchStream(index)}
                style={[
                  styles.playlistItem,
                  {
                    backgroundColor:
                      index === currentStreamIndex
                        ? "rgba(225, 29, 72, 0.2)"
                        : "transparent",
                    borderLeftWidth: index === currentStreamIndex ? 3 : 0,
                    borderLeftColor: "#e11d48",
                  },
                ]}
              >
                <View style={styles.thumbnailContainer}>
                  <Text style={styles.thumbnailEmoji}>{item.thumbnail}</Text>
                </View>
                <View style={styles.flexOne}>
                  <Text
                    style={[
                      styles.itemTitle,
                      {
                        color:
                          index === currentStreamIndex ? "#e11d48" : "#fff",
                        fontWeight:
                          index === currentStreamIndex ? "600" : "400",
                      },
                    ]}
                  >
                    {item.title}
                  </Text>
                  <Text style={styles.itemDesc}>{item.description}</Text>
                </View>
                {index === currentStreamIndex && (
                  <View style={styles.nowPlayingBadge}>
                    <Text style={styles.nowPlayingText}>NOW PLAYING</Text>
                  </View>
                )}
              </Pressable>
            )}
            showsVerticalScrollIndicator={false}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  fullSize: {
    width: "100%",
    height: "100%",
  },
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  loaderContainer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.3)",
  },
  controlButton: {
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  overlayContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  overlayBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  controlsWrapper: {
    flex: 1,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    borderRadius: 20,
  },
  backButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  topRightControls: {
    flexDirection: "row",
    gap: 12,
  },
  emojiIcon: {
    fontSize: 18,
  },
  iconText: {
    color: "#fff",
    fontSize: 16,
  },
  centerControls: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 32,
  },
  skipButtonContent: {
    alignItems: "center",
  },
  skipIcon: {
    color: "#fff",
    fontSize: 20,
  },
  skipText: {
    color: "#fff",
    fontSize: 10,
    marginTop: -4,
  },
  playPauseButton: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  playPauseIcon: {
    color: "#fff",
    fontSize: 32,
  },
  bottomBar: {
    paddingHorizontal: 16,
  },
  timeContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 4,
    marginBottom: 4,
  },
  timeText: {
    color: "#fff",
    fontSize: 12,
  },
  slider: {
    width: "100%",
    height: 20,
  },
  fullscreenContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#000",
    zIndex: 999,
  },
  inlinePlayer: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#000",
  },
  infoContainer: {
    flex: 1,
    backgroundColor: "#121212",
  },
  metadataContainer: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
  },
  titleText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  descriptionText: {
    color: "#888",
    fontSize: 14,
  },
  upNextText: {
    color: "#888",
    fontSize: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  playlistItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  thumbnailContainer: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: "#333",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  thumbnailEmoji: {
    fontSize: 24,
  },
  itemTitle: {
    fontSize: 14,
  },
  itemDesc: {
    color: "#888",
    fontSize: 12,
    marginTop: 2,
  },
  nowPlayingBadge: {
    backgroundColor: "#e11d48",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  nowPlayingText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "600",
  },
});
