import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

// Import screens
import HomeScreen from './screens/HomeScreen';
import BeneficiariesScreen from './screens/BeneficiariesScreen';
import QRCodeScannerScreen from './screens/QRCodeScannerScreen';
import StatisticsScreen from './screens/StatisticsScreen';
import ProfileScreen from './screens/ProfileScreen';

// Import colors
import { colors } from './constants/colors';

const Tab = createBottomTabNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style='light'/>
      <Tab.Navigator
        screenOptions={{
          headerShown: true,
          headerStyle: {
            backgroundColor: colors.background.primary,
          },
          headerTintColor: colors.text.primary,
          tabBarActiveTintColor: colors.tabBar.active,
          tabBarInactiveTintColor: colors.tabBar.inactive,
          tabBarStyle: {
            backgroundColor: colors.tabBar.background,
            borderTopColor: colors.border.primary,
          },
        }}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{
            tabBarLabel: 'Home',
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons 
                name={focused ? 'home' : 'home-outline'} 
                size={size} 
                color={color} 
              />
            ),
          }}
        />
        <Tab.Screen
          name="Beneficiaries"
          component={BeneficiariesScreen}
          options={{
            tabBarLabel: 'Beneficiaries',
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons 
                name={focused ? 'people' : 'people-outline'} 
                size={size} 
                color={color} 
              />
            ),
          }}
        />
        <Tab.Screen
          name="QRCodeScanner"
          component={QRCodeScannerScreen}
          options={{
            tabBarLabel: '',
            tabBarButton: (props) => (
              <TouchableOpacity
                {...props}
                style={[
                  props.style,
                  styles.qrButton,
                ]}
              >
                <View style={styles.qrButtonContainer}>
                  <Ionicons 
                    name={props.accessibilityState?.selected ? 'qr-code' : 'qr-code-outline'} 
                    size={32} 
                    color={props.accessibilityState?.selected ? colors.tabBar.active : colors.tabBar.inactive} 
                  />
                </View>
              </TouchableOpacity>
            ),
          }}
        />
        <Tab.Screen
          name="Statistics"
          component={StatisticsScreen}
          options={{
            tabBarLabel: 'Statistics',
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons 
                name={focused ? 'stats-chart' : 'stats-chart-outline'} 
                size={size} 
                color={color} 
              />
            ),
          }}
        />
        <Tab.Screen
          name="Profile"
          component={ProfileScreen}
          options={{
            tabBarLabel: 'Profile',
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons 
                name={focused ? 'person' : 'person-outline'} 
                size={size} 
                color={color} 
              />
            ),
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  qrButton: {
    top: -20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrButtonContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.background.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.border.primary,
  },
});
