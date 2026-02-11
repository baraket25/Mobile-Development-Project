import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

// Import screens
import HomeStackNavigator from './HomeStackNavigator';
import BeneficiariesStackNavigator from './BeneficiariesStackNavigator';
import QRScannerStackNavigator from './QRScannerStackNavigator';
import StatisticsScreen from '../screens/StatisticsScreen';
import ProfileStackNavigator from './ProfileStackNavigator';

// Import colors
import { colors } from '../constants/colors';

const Tab = createBottomTabNavigator();

export default function MainTabNavigator() {
  return (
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
        component={HomeStackNavigator}
        options={{
          tabBarLabel: 'Home',
          headerShown: false,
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
        component={BeneficiariesStackNavigator}
        options={{
          tabBarLabel: 'Beneficiaries',
          headerShown: false,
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
        component={QRScannerStackNavigator}
        options={{
          tabBarLabel: '',
          headerShown: false,
          tabBarIcon: ({ focused, color }) => (
            <View style={styles.qrButton}>
              <View style={[
                styles.qrButtonContainer,
                focused && styles.qrButtonContainerSelected
              ]}>
                <Ionicons 
                  name={focused ? 'qr-code' : 'qr-code-outline'} 
                  size={32} 
                  color={focused ? colors.tabBar.active : colors.tabBar.inactive} 
                />
              </View>
            </View>
          ),
          tabBarButton: (props) => (
            <TouchableOpacity
              {...props}
              style={[
                props.style,
                styles.qrButton,
              ]}
            />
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
        component={ProfileStackNavigator}
        options={{
          tabBarLabel: 'Profile',
          headerShown: false,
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
  );
}

const styles = StyleSheet.create({
  qrButton: {
    top: -10,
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
  qrButtonContainerSelected: {
    backgroundColor: colors.accent.muted,
    borderColor: colors.accent.primary,
    borderWidth: 3,
  },
});

