import React from 'react';
import { TouchableOpacity } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';

// Import screens
import BeneficiariesScreen from '../screens/BeneficiariesScreen';
import AddBeneficiaryScreen from '../screens/AddBeneficiaryScreen';

const Stack = createNativeStackNavigator();

export default function BeneficiariesStackNavigator() {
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
        name="BeneficiariesMain"
        component={BeneficiariesScreen}
        options={({ navigation }) => ({
          title: 'Beneficiaries',
          headerRight: () => (
            <TouchableOpacity
              onPress={() => navigation.navigate('AddBeneficiary')}
              style={{ 
                marginHorizontal: 2,
                width: 32,
                height: 32,
                justifyContent: 'center',
                alignItems: 'center',
              }}
              activeOpacity={0.7}
            >
              <Ionicons name="add" size={24} color={colors.accent.primary} />
            </TouchableOpacity>
          ),
        })}
      />
      <Stack.Screen
        name="AddBeneficiary"
        component={AddBeneficiaryScreen}
        options={{
          title: 'Add Beneficiary',
        }}
      />
    </Stack.Navigator>
  );
}

