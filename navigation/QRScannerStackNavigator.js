import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../constants/colors';

// Import screens
import QRCodeScannerScreen from '../screens/QRCodeScannerScreen';
import QRReasonScreen from '../screens/QRReasonScreen';
import PaymentConfirmationScreen from '../screens/PaymentConfirmationScreen';

const Stack = createNativeStackNavigator();

export default function QRScannerStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.background.primary,
        },
        headerTintColor: colors.text.primary,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="QRScannerMain"
        component={QRCodeScannerScreen}
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="QRReason"
        component={QRReasonScreen}
        options={{
          title: 'Select Reason',
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="PaymentConfirmation"
        component={PaymentConfirmationScreen}
        options={{
          title: 'Confirm Payment',
          presentation: 'modal',
        }}
      />
    </Stack.Navigator>
  );
}

