import "../global.css";
import { Href, Stack, useRouter, useSegments } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ClerkProvider, ClerkLoaded, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import React, { useEffect } from "react";
import { ActivityIndicator, View, AppState, AppStateStatus } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "nativewind";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useCurrentUser } from "../hooks/useUserProfile";
import { connectSocket, disconnectSocket } from "../utils/socket";
import { ChatProvider } from "../context/ChatContext";


const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!;

if (!publishableKey) {
  throw new Error(
    "Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY. Please set it in your .env file.",
  );
}

function InitialLayout() {
  const { isSignedIn, isLoaded } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const { data: currentUser } = useCurrentUser();

  // 로그인 완료 시 유저 정보 쿼리 강제 갱신 (소켓 즉시 연결 유도)
  useEffect(() => {
    if (isSignedIn) {
      console.log("[Auth] User signed in, refetching current user data...");
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    }
  }, [isSignedIn]);

  // 로그인 상태 및 유저 정보 로드 완료 시 전역 소켓 연결 관리
  useEffect(() => {
    if (isSignedIn && currentUser?._id) {
      connectSocket(currentUser._id);

      // AppState 감지 리스너 (백그라운드에서 복귀 시 유실된 소켓 자동 재연결)
      const handleAppStateChange = (nextAppState: AppStateStatus) => {
        if (nextAppState === "active") {
          console.log("[Socket] App returned from background, verifying connection...");
          connectSocket(currentUser._id);
        }
      };

      const subscription = AppState.addEventListener("change", handleAppStateChange);
      return () => {
        subscription.remove();
        disconnectSocket();
      };
    } else {
      disconnectSocket();
    }
  }, [isSignedIn, currentUser?._id]);

  useEffect(() => {
    if (!isLoaded) return;

    const inAuthGroup = (segments[0] as string) === "(auth)";

    if (!isSignedIn && !inAuthGroup) {
      router.replace("/(auth)" as Href);
    } else if (isSignedIn && inAuthGroup) {
      router.replace("/(tabs)/home" as Href);
    }
  }, [isSignedIn, isLoaded, segments, router]);

  if (!isLoaded) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#090d16",
        }}
      >
        <ActivityIndicator size="large" color="#1DA1F2" />
      </View>
    );
  }

  const inAuth = (segments[0] as string) === "(auth)";
  const backgroundColor = inAuth ? "#1e293b" : isDark ? "#020617" : "#ffffff";
  const statusBarStyle = inAuth ? "light" : isDark ? "light" : "dark";

  return (
    <View style={{ flex: 1, backgroundColor }}>
      <StatusBar style={statusBarStyle} />
      <Stack>
        <Stack.Screen
          name="(auth)"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="user/[username]"
          options={{
            headerShown: false,
          }}
        />
      </Stack>
    </View>
  );
}

export const queryClient = new QueryClient();

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
        <ClerkLoaded>
          <SafeAreaProvider>
            <ChatProvider>
              <InitialLayout />
            </ChatProvider>
          </SafeAreaProvider>
        </ClerkLoaded>
      </ClerkProvider>
    </QueryClientProvider>
  );
}
