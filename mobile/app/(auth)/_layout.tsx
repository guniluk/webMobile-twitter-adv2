import { Stack, Redirect, Href } from 'expo-router';
import { useAuth } from '@clerk/expo';

export default function AuthRoutesLayout() {
  const { isSignedIn } = useAuth();

  if (isSignedIn) return <Redirect href={"/(tabs)/home" as Href} />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
