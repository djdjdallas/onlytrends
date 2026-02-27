import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { StripeProvider } from '@stripe/stripe-react-native';

import { useAuth } from './src/hooks/useAuth';
import { COLORS } from './src/constants/theme';

import OnboardingScreen from './src/screens/OnboardingScreen';
import AuthScreen from './src/screens/AuthScreen';
import UploadScreen from './src/screens/UploadScreen';
import StylePickerScreen from './src/screens/StylePickerScreen';
import PlatformPickerScreen from './src/screens/PlatformPickerScreen';
import ProcessingScreen from './src/screens/ProcessingScreen';
import ResultsScreen from './src/screens/ResultsScreen';
import PaymentScreen from './src/screens/PaymentScreen';
import DownloadScreen from './src/screens/DownloadScreen';
import ErrorScreen from './src/screens/ErrorScreen';

const Stack = createNativeStackNavigator();

// Replace with your Stripe publishable key
const STRIPE_PUBLISHABLE_KEY = 'pk_test_your_stripe_publishable_key';

const screenOptions = {
  headerStyle: {
    backgroundColor: COLORS.dark,
  },
  headerTintColor: COLORS.accent,
  headerTitleStyle: {
    fontWeight: '600',
    color: COLORS.white,
  },
  headerShadowVisible: false,
  contentStyle: {
    backgroundColor: COLORS.dark,
  },
  animation: 'slide_from_right',
};

function AuthenticatedStack() {
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Upload"
        component={UploadScreen}
        options={{ title: 'FanShot', headerLeft: () => null }}
      />
      <Stack.Screen
        name="StylePicker"
        component={StylePickerScreen}
        options={{ title: 'Choose Style' }}
      />
      <Stack.Screen
        name="PlatformPicker"
        component={PlatformPickerScreen}
        options={{ title: 'Choose Platform' }}
      />
      <Stack.Screen
        name="Processing"
        component={ProcessingScreen}
        options={{
          title: 'Generating',
          headerBackVisible: false,
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="Results"
        component={ResultsScreen}
        options={{
          title: 'Your Content',
          headerBackVisible: false,
        }}
      />
      <Stack.Screen
        name="Payment"
        component={PaymentScreen}
        options={{
          title: 'Get Credits',
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="Download"
        component={DownloadScreen}
        options={{ title: 'Save Content' }}
      />
      <Stack.Screen
        name="Error"
        component={ErrorScreen}
        options={{
          title: 'Error',
          headerBackVisible: false,
        }}
      />
    </Stack.Navigator>
  );
}

function UnauthenticatedStack() {
  return (
    <Stack.Navigator screenOptions={{ ...screenOptions, headerShown: false }}>
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen
        name="Auth"
        component={AuthScreen}
        options={{
          headerShown: true,
          title: '',
          ...screenOptions,
        }}
      />
    </Stack.Navigator>
  );
}

export default function App() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return null;
  }

  return (
    <StripeProvider publishableKey={STRIPE_PUBLISHABLE_KEY}>
      <NavigationContainer
        theme={{
          dark: true,
          colors: {
            primary: COLORS.accent,
            background: COLORS.dark,
            card: COLORS.dark,
            text: COLORS.white,
            border: COLORS.cardBorder,
            notification: COLORS.accent,
          },
        }}
      >
        <StatusBar style="light" />
        {isAuthenticated ? <AuthenticatedStack /> : <UnauthenticatedStack />}
      </NavigationContainer>
    </StripeProvider>
  );
}
