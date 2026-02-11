import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { colors } from '../constants/colors';
import TextField from '../components/TextField';
import { useAuth } from '../context/AuthContext';
import { doc, getDoc, updateDoc, arrayUnion, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../config/firebase';

export default function AddBeneficiaryScreen({ navigation }) {
  const { user } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const formatPhoneNumber = (phone) => {
    if (!phone) return '';
    const digits = phone.replace(/\D/g, '').substring(0, 8);
    return digits;
  };

  const handleAddBeneficiary = async () => {
    if (!phoneNumber.trim()) {
      setError('Phone number is required');
      return;
    }

    const phoneDigits = formatPhoneNumber(phoneNumber);
    if (phoneDigits.length !== 8) {
      setError('Phone number must be 8 digits');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Find user by phone number
      const usersRef = collection(db, 'Users');
      const q = query(usersRef, where('phoneNumber', '==', parseInt(phoneDigits, 10)));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        setError('No user found with this phone number');
        setLoading(false);
        return;
      }

      // Get the found user
      const foundUserDoc = querySnapshot.docs[0];
      const foundUserId = foundUserDoc.id;

      // Check if trying to add themselves
      if (foundUserId === user.uid) {
        setError('You cannot add yourself as a beneficiary');
        setLoading(false);
        return;
      }

      // Get current user's document
      const currentUserRef = doc(db, 'Users', user.uid);
      const currentUserDoc = await getDoc(currentUserRef);

      if (!currentUserDoc.exists()) {
        setError('User data not found');
        setLoading(false);
        return;
      }

      const currentUserData = currentUserDoc.data();
      const beneficiaries = currentUserData.beneficiaries || [];

      // Check if already a beneficiary
      if (beneficiaries.includes(foundUserId)) {
        setError('This user is already in your beneficiaries list');
        setLoading(false);
        return;
      }

      // Add beneficiary to array
      await updateDoc(currentUserRef, {
        beneficiaries: arrayUnion(foundUserId),
      });

      Alert.alert('Success', 'Beneficiary added successfully!', [
        {
          text: 'OK',
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (err) {
      console.error('Error adding beneficiary:', err);
      setError('Failed to add beneficiary. Please try again.');
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
      >
        <View style={styles.content}>
          <Text style={styles.title}>Add Beneficiary</Text>
          <Text style={styles.subtitle}>Enter the phone number of the user you want to add</Text>

          <View style={styles.form}>
            {error ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <TextField
              label="Phone Number"
              placeholder="Enter 8-digit phone number"
              value={phoneNumber}
              onChangeText={(value) => {
                const formatted = formatPhoneNumber(value);
                setPhoneNumber(formatted);
                setError('');
              }}
              keyboardType="phone-pad"
              leftIcon="call-outline"
              editable={!loading}
            />

            <TouchableOpacity
              style={[styles.addButton, loading && styles.addButtonDisabled]}
              onPress={handleAddBeneficiary}
              activeOpacity={0.8}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.button.primaryText} />
              ) : (
                <Text style={styles.addButtonText}>Add Beneficiary</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    paddingBottom: 100,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    minHeight: '100%',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.text.primary,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: 32,
  },
  form: {
    width: '100%',
  },
  errorContainer: {
    backgroundColor: colors.status.error + '20',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorText: {
    color: colors.status.error,
    fontSize: 14,
    textAlign: 'center',
  },
  addButton: {
    backgroundColor: colors.button.primary,
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.button.primaryText,
  },
  addButtonDisabled: {
    opacity: 0.6,
  },
});

