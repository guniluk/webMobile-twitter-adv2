import React from "react";
import {
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import Ionicons from "@expo/vector-icons/Ionicons";
import { SafeAreaView } from "react-native-safe-area-context";

import { useSocialAuth } from "../../hooks/useSocialAuth";

WebBrowser.maybeCompleteAuthSession();

export default function SignupIndex() {
  const { handleSignUp, isPending } = useSocialAuth();

  // for Android, Warm-up for opening browser
  React.useEffect(() => {
    if (Platform.OS !== "android") return;
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#1e293b" }}>
      <ScrollView
        contentContainerClassName="flex-grow"
        className="bg-slate-800"
      >
        {/* twitter logo and image */}
        <View className="w-full h-[320px] relative items-center justify-center">
          <Image
            source={require("../../assets/images/auth1.png")}
            style={{
              width: "80%",
              height: "80%",
            }}
            contentFit="cover"
          />
          <View className="absolute top-6 left-6 bg-purple-200/90 p-2.5 rounded-full">
            <Ionicons name="logo-twitter" size={38} color="#1DA1F2" />
          </View>
        </View>

        {/* signup message */}
        <View className="justify-between flex-1 px-6 py-8">
          <View>
            <Text className="text-5xl font-black leading-tight tracking-tight text-white">
              Joining now!!
            </Text>
            <Text className="mt-3 text-xl leading-relaxed text-slate-200">
              Discover the latest trends and thoughts from all over the world
              live on Twitter-Adv. Start quickly with your social account.
            </Text>
          </View>

          {/* social signup buttons */}
          <View className="w-full mt-8">
            {/* google signup button */}
            <TouchableOpacity
              onPress={() => handleSignUp("oauth_google")}
              disabled={isPending}
              activeOpacity={0.85}
              className={`flex-row items-center justify-center bg-yellow-100 border-gray-400 rounded-full py-3 px-6 ${isPending ? "opacity-60" : ""}`}
              style={{
                shadowColor: "#000",
                shadowOffset: {
                  width: 0,
                  height: 2,
                },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
                elevation: 5,
              }}
            >
              <View className="flex-row items-center justify-center">
                {isPending ? (
                  <ActivityIndicator
                    size="small"
                    color="#0f172a"
                    style={{ marginRight: 12 }}
                  />
                ) : (
                  <Image
                    source={require("../../assets/images/google.png")}
                    style={{ width: 35, height: 35, marginRight: 12 }}
                    contentFit="contain"
                  />
                )}
                <Text className="text-base font-extrabold text-slate-900">
                  {isPending ? "Signing up..." : "Sign up with Google"}
                </Text>
              </View>
            </TouchableOpacity>

            {/* apple signup button */}
            <TouchableOpacity
              onPress={() => handleSignUp("oauth_apple")}
              activeOpacity={0.85}
              disabled={isPending}
              className={`flex-row items-center justify-center bg-yellow-100 border-gray-400 rounded-full py-4 px-6 mt-5 ${isPending ? "opacity-60" : ""}`}
              style={{
                shadowColor: "#000",
                shadowOffset: {
                  width: 0,
                  height: 2,
                },
                shadowOpacity: 0.25,
                shadowRadius: 3.84,
                elevation: 5,
              }}
            >
              <View className="flex-row items-center justify-center">
                {isPending ? (
                  <ActivityIndicator
                    size="small"
                    color="#0f172a"
                    style={{ marginRight: 12 }}
                  />
                ) : (
                  <Image
                    source={require("../../assets/images/apple.png")}
                    style={{ width: 24, height: 24, marginRight: 12 }}
                    contentFit="contain"
                  />
                )}
                <Text className="text-base font-extrabold text-slate-900">
                  {isPending ? "Signing up..." : "Sign up with Apple"}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* terms and policies */}
          <View className="mt-8">
            <Text className="text-lg leading-relaxed text-center text-blue-300">
              By joining, you agree to the Twitter-Adv Terms, Privacy Policy,
              and Cookie Use.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
