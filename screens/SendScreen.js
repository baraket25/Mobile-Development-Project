import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';
import TextField from '../components/TextField';
import { useAuth } from '../context/AuthContext';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

// Static list of transaction reasons
const TRANSACTION_REASONS = [
  'Payment for Services',
  'Gift',
  'Family Support',
  'Bill Payment',
  'Shopping',
  'Food & Dining',
  'Transportation',
  'Medical Expenses',
  'Education',
  'Other',
];

export default function SendScreen({ navigation, route }) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const prefillPhoneNumber = route?.params?.prefillPhoneNumber || '';
  const prefillRecipientUid = route?.params?.prefillRecipientUid || null;
  const [phoneNumber, setPhoneNumber] = useState(prefillPhoneNumber);
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('LBP');
  const [reason, setReason] = useState('');
  const [showReasonPicker, setShowReasonPicker] = useState(false);
  const [recipientData, setRecipientData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    fetchUserData();
  }, [user]);

  useEffect(() => {
    // If we have a pre-filled recipient UID, fetch and set recipient data
    if (prefillRecipientUid && prefillPhoneNumber) {
      handleVerifyPhoneWithUid(prefillRecipientUid);
    }
  }, [prefillRecipientUid, prefillPhoneNumber, handleVerifyPhoneWithUid]);

  const fetchUserData = async () => {
    if (!user?.uid) return;
    try {
      const userDocRef = doc(db, 'Users', user.uid);
      const userDocSnap = await getDoc(userDocRef);
      if (userDocSnap.exists()) {
        setUserData(userDocSnap.data());
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  const formatPhoneNumber = (phone) => {
    // Remove all non-digits
    const digits = phone.replace(/\D/g, '').substring(0, 8);
    return digits;
  };

  const handlePhoneNumberChange = (text) => {
    const formatted = formatPhoneNumber(text);
    setPhoneNumber(formatted);
    setRecipientData(null);
  };

  const handleVerifyPhoneWithUid = useCallback(async (uid) => {
    if (!uid) return;

    setLoading(true);
    try {
      const recipientDocRef = doc(db, 'Users', uid);
      const recipientDocSnap = await getDoc(recipientDocRef);

      if (!recipientDocSnap.exists()) {
        setRecipientData(null);
      } else {
        const recipientUserData = recipientDocSnap.data();
        setRecipientData({
          uid: uid,
          ...recipientUserData,
        });
      }
    } catch (error) {
      console.error('Error verifying recipient:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleVerifyPhone = async () => {
    if (!phoneNumber || phoneNumber.length !== 8) {
      Alert.alert('Invalid Phone Number', 'Please enter a valid 8-digit phone number');
      return;
    }

    if (userData?.phoneNumber && parseInt(phoneNumber) === userData.phoneNumber) {
      Alert.alert('Error', 'You cannot send money to yourself');
      return;
    }

    setLoading(true);
    try {
      const usersRef = collection(db, 'Users');
      const q = query(usersRef, where('phoneNumber', '==', parseInt(phoneNumber, 10)));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        Alert.alert('User Not Found', 'No user found with this phone number');
        setRecipientData(null);
      } else {
        const foundUserDoc = querySnapshot.docs[0];
        const foundUserData = foundUserDoc.data();
        setRecipientData({
          uid: foundUserDoc.id,
          ...foundUserData,
        });
      }
    } catch (error) {
      console.error('Error verifying phone number:', error);
      Alert.alert('Error', 'Failed to verify phone number. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = () => {
    if (!recipientData) {
      Alert.alert('Error', 'Please verify the recipient phone number first');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount');
      return;
    }

    if (!reason) {
      Alert.alert('Missing Reason', 'Please select a transaction reason');
      return;
    }

    const amountNum = parseFloat(amount);
    const balanceField = currency === 'LBP' ? 'balanceLBP' : 'balanceUSD';
    const currentBalance = userData?.[balanceField] || 0;

    if (amountNum > currentBalance) {
      Alert.alert(
        'Insufficient Balance',
        `You don't have enough ${currency} to complete this transaction.`
      );
      return;
    }

    navigation.navigate('PaymentConfirmation', {
      recipientUid: recipientData.uid,
      amount: amountNum,
      currency: currency,
      reason: reason,
    });
  };

  const getUserName = (firstName, lastName) => {
    if (firstName && lastName) {
      return `${firstName} ${lastName}`;
    }
    if (firstName) {
      return firstName;
    }
    return 'Unknown User';
  };

  const formatBalance = (amount) => {
    if (amount === null || amount === undefined) return '0.00';
    return parseFloat(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const balanceField = currency === 'LBP' ? 'balanceLBP' : 'balanceUSD';
  const currentBalance = userData?.[balanceField] || 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 20 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.content}>
        {/* Phone Number Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recipient Phone Number</Text>
          <TextField
            label="Phone Number"
            placeholder="Enter 8-digit phone number"
            value={phoneNumber}
            onChangeText={handlePhoneNumberChange}
            keyboardType="phone-pad"
            leftIcon="call-outline"
          />
          <TouchableOpacity
            style={[styles.verifyButton, loading && styles.buttonDisabled]}
            onPress={handleVerifyPhone}
            disabled={loading || !phoneNumber || phoneNumber.length !== 8}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color={colors.button.primaryText} />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color={colors.button.primaryText} />
                <Text style={styles.verifyButtonText}>Verify</Text>
              </>
            )}
          </TouchableOpacity>

          {recipientData && (
            <View style={styles.recipientCard}>
              <View style={styles.recipientInfo}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {getUserName(recipientData.firstName, recipientData.lastName)
                      .split(' ')
                      .map(n => n[0])
                      .join('')
                      .toUpperCase()
                      .substring(0, 2)}
                  </Text>
                </View>
                <View style={styles.recipientDetails}>
                  <Text style={styles.recipientName}>
                    {getUserName(recipientData.firstName, recipientData.lastName)}
                  </Text>
                  {recipientData.email && (
                    <Text style={styles.recipientEmail}>{recipientData.email}</Text>
                  )}
                </View>
              </View>
              <Ionicons name="checkmark-circle" size={24} color={colors.status.success} />
            </View>
          )}
        </View>

        {/* Amount Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Transaction Amount</Text>
          <TextField
            label="Amount"
            placeholder="0.00"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            leftIcon="cash-outline"
          />
        </View>

        {/* Currency Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Currency</Text>
          <View style={styles.currencyContainer}>
            <TouchableOpacity
              style={[
                styles.currencyButton,
                currency === 'LBP' && styles.currencyButtonActive,
              ]}
              onPress={() => setCurrency('LBP')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.currencyButtonText,
                  currency === 'LBP' && styles.currencyButtonTextActive,
                ]}
              >
                LBP
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.currencyButton,
                currency === 'USD' && styles.currencyButtonActive,
              ]}
              onPress={() => setCurrency('USD')}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.currencyButtonText,
                  currency === 'USD' && styles.currencyButtonTextActive,
                ]}
              >
                USD
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.balanceInfo}>
            <Text style={styles.balanceLabel}>Available Balance:</Text>
            <Text style={styles.balanceAmount}>
              {formatBalance(currentBalance)} {currency}
            </Text>
          </View>
        </View>

        {/* Reason Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Transaction Reason</Text>
          <TouchableOpacity
            style={styles.reasonPicker}
            onPress={() => setShowReasonPicker(!showReasonPicker)}
            activeOpacity={0.8}
          >
            <View style={styles.reasonPickerContent}>
              <Ionicons
                name="list-outline"
                size={20}
                color={reason ? colors.text.primary : colors.text.tertiary}
              />
              <Text style={[styles.reasonPickerText, !reason && styles.reasonPickerPlaceholder]}>
                {reason || 'Select a reason'}
              </Text>
            </View>
            <Ionicons
              name={showReasonPicker ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={colors.text.secondary}
            />
          </TouchableOpacity>

          {showReasonPicker && (
            <View style={styles.reasonList}>
              {TRANSACTION_REASONS.map((reasonOption) => (
                <TouchableOpacity
                  key={reasonOption}
                  style={[
                    styles.reasonItem,
                    reason === reasonOption && styles.reasonItemActive,
                  ]}
                  onPress={() => {
                    setReason(reasonOption);
                    setShowReasonPicker(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.reasonItemText,
                      reason === reasonOption && styles.reasonItemTextActive,
                    ]}
                  >
                    {reasonOption}
                  </Text>
                  {reason === reasonOption && (
                    <Ionicons name="checkmark" size={20} color={colors.accent.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Continue Button */}
        <TouchableOpacity
          style={[
            styles.continueButton,
            (!recipientData || !amount || !reason) && styles.buttonDisabled,
          ]}
          onPress={handleContinue}
          disabled={!recipientData || !amount || !reason}
          activeOpacity={0.8}
        >
          <Text style={styles.continueButtonText}>Continue</Text>
          <Ionicons name="arrow-forward" size={20} color={colors.button.primaryText} />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
  },
  content: {
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 12,
  },
  verifyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.button.primary,
    paddingVertical: 14,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  verifyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.button.primaryText,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  recipientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.status.success + '40',
  },
  recipientInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text.inverse,
  },
  recipientDetails: {
    flex: 1,
  },
  recipientName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 4,
  },
  recipientEmail: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  currencyContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  currencyButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: colors.background.card,
    borderWidth: 2,
    borderColor: colors.border.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currencyButtonActive: {
    backgroundColor: colors.accent.primary + '20',
    borderColor: colors.accent.primary,
  },
  currencyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.secondary,
  },
  currencyButtonTextActive: {
    color: colors.accent.primary,
  },
  balanceInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    padding: 12,
    borderRadius: 8,
  },
  balanceLabel: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  balanceAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  reasonPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.input.background,
    borderWidth: 1,
    borderColor: colors.input.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 14,
    minHeight: 50,
  },
  reasonPickerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  reasonPickerText: {
    fontSize: 16,
    color: colors.text.primary,
  },
  reasonPickerPlaceholder: {
    color: colors.input.placeholder,
  },
  reasonList: {
    backgroundColor: colors.background.card,
    borderRadius: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: colors.border.primary,
    maxHeight: 300,
  },
  reasonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  reasonItemActive: {
    backgroundColor: colors.accent.primary + '10',
  },
  reasonItemText: {
    fontSize: 16,
    color: colors.text.primary,
  },
  reasonItemTextActive: {
    color: colors.accent.primary,
    fontWeight: '600',
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.button.primary,
    paddingVertical: 16,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.button.primaryText,
  },
});
