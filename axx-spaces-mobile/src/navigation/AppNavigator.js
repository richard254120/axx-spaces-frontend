/**
 * AxxSpace – Root Navigator
 *
 * Auth-aware routing:
 *   • Unauthenticated → AuthStack  (Login ↔ Register)
 *   • Authenticated   → AppStack   (WebHome + any native screens)
 *
 * A full-screen loading spinner is shown while the persisted session
 * is being restored from SecureStore / AsyncStorage.
 */
import React from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider, useAuth } from '../context/AuthContext';
import LoginScreen    from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import WebViewScreen  from '../screens/WebViewScreen';

const Stack = createStackNavigator();

// ── Shared screen options ────────────────────────────────────────────────────
const baseScreenOptions = {
  headerShown: false,
  cardStyle: { backgroundColor: '#0f1729' },
  // Smooth slide transition between auth screens
  cardStyleInterpolator: ({ current, layouts }) => ({
    cardStyle: {
      opacity: current.progress,
      transform: [
        {
          translateX: current.progress.interpolate({
            inputRange:  [0, 1],
            outputRange: [layouts.screen.width * 0.08, 0],
          }),
        },
      ],
    },
  }),
};

// ── Auth stack (Login / Register) ────────────────────────────────────────────
const AuthStack = () => (
  <Stack.Navigator screenOptions={baseScreenOptions} initialRouteName="Login">
    <Stack.Screen name="Login"    component={LoginScreen}    />
    <Stack.Screen name="Register" component={RegisterScreen} />
  </Stack.Navigator>
);

// ── App stack (main experience) ──────────────────────────────────────────────
const AppStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="WebHome" component={WebViewScreen} />
  </Stack.Navigator>
);

// ── Loading splash ───────────────────────────────────────────────────────────
const LoadingScreen = () => (
  <View style={styles.loading}>
    <ActivityIndicator size="large" color="#fbbf24" />
  </View>
);

// ── Inner router (reads auth state) ─────────────────────────────────────────
const Router = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  return (
    <NavigationContainer>
      <StatusBar style="light" />
      {isAuthenticated ? <AppStack /> : <AuthStack />}
    </NavigationContainer>
  );
};

// ── Root navigator (wraps everything in AuthProvider) ───────────────────────
export default function RootNavigator() {
  return (
    <AuthProvider>
      <Router />
    </AuthProvider>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: '#0f1729',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
