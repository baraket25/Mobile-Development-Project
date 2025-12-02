import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { CommonActions } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { doc, getDoc, updateDoc, increment, Timestamp, collection, addDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../config/firebase';

export default function PaymentConfirmationScreen({ route, navigation }) {
  const { user } = useAuth();
  const { recipientUid, amount, currency, reason, fromQRCode } = route.params;
  const [recipientData, setRecipientData] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Fetch recipient data
      const recipientDocRef = doc(db, 'Users', recipientUid);
      const recipientDocSnap = await getDoc(recipientDocRef);
      
      if (!recipientDocSnap.exists()) {
        Alert.alert('Error', 'Recipient not found', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
        return;
      }

      // Fetch current user data
      const userDocRef = doc(db, 'Users', user.uid);
      const userDocSnap = await getDoc(userDocRef);
      
      if (!userDocSnap.exists()) {
        Alert.alert('Error', 'User data not found', [
          { text: 'OK', onPress: () => navigation.goBack() }
        ]);
        return;
      }

      setRecipientData(recipientDocSnap.data());
      setUserData(userDocSnap.data());
    } catch (error) {
      console.error('Error fetching data:', error);
      Alert.alert('Error', 'Failed to load data', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount, currency = 'LBP') => {
    if (!amount && amount !== 0) return '0';
    if (currency === 'LBP') {
      return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(amount) + ' LBP';
    }
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
    }).format(amount);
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

  const handleConfirm = async () => {
    if (!userData || !recipientData) return;

    const balanceField = currency === 'LBP' ? 'balanceLBP' : 'balanceUSD';
    const currentBalance = userData[balanceField] || 0;

    if (currentBalance < amount) {
      Alert.alert(
        'Insufficient Balance',
        `You don't have enough ${currency} to complete this transaction.`,
        [{ text: 'OK' }]
      );
      return;
    }

    setProcessing(true);

    try {
      const userDocRef = doc(db, 'Users', user.uid);
      const recipientDocRef = doc(db, 'Users', recipientUid);

      // Update balances atomically
      await updateDoc(userDocRef, {
        [balanceField]: increment(-amount),
      });

      await updateDoc(recipientDocRef, {
        [balanceField]: increment(amount),
      });

      // Create transaction record
      const transactionRef = await addDoc(collection(db, 'Transactions'), {
        fromUid: user.uid,
        toUid: recipientUid,
        amount: amount,
        currency: currency,
        reason: reason || 'Other',
        timestamp: Timestamp.now(),
        status: 'completed',
      });

      // Add notification to recipient (only if not from QR code flow)
      if (!fromQRCode) {
        try {
          const notificationsDocRef = doc(db, 'Notifications', recipientUid);
          const notificationItem = {
            senderId: user.uid,
            amount: amount,
            currency: currency,
            sentAt: Timestamp.now(),
            transactionId: transactionRef.id, // Include transaction ID for navigation
          };
          await updateDoc(notificationsDocRef, {
            items: arrayUnion(notificationItem),
          });
        } catch (error) {
          console.error('Error adding notification:', error);
          // Don't fail the transaction if notification fails
        }
      }

      Alert.alert(
        'Success',
        `Payment of ${formatCurrency(amount, currency)} sent successfully!`,
        [
          {
            text: 'OK',
            onPress: () => {
              // Navigate to root view (Home tab)
              // Get the tab navigator (parent of QRScannerStackNavigator)
              const tabNavigator = navigation.getParent()?.getParent();
              if (tabNavigator) {
                // Reset the QRScanner stack to its initial state first
                const qrStackNavigator = navigation.getParent();
                if (qrStackNavigator) {
                  qrStackNavigator.dispatch(
                    CommonActions.reset({
                      index: 0,
                      routes: [{ name: 'QRScannerMain' }],
                    })
                  );
                }
                // Then navigate to Home tab
                tabNavigator.navigate('Home');
              } else {
                // Fallback: just pop to top
                navigation.popToTop();
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error processing payment:', error);
      Alert.alert('Error', 'Failed to process payment. Please try again.');
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  if (!userData || !recipientData) {
    return null;
  }

  const balanceField = currency === 'LBP' ? 'balanceLBP' : 'balanceUSD';
  const currentBalance = userData[balanceField] || 0;
  const hasEnoughBalance = currentBalance >= amount;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="checkmark-circle" size={64} color={colors.accent.primary} />
        </View>

        <Text style={styles.title}>Confirm Payment</Text>
        <Text style={styles.subtitle}>Review the details before confirming</Text>

        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Recipient</Text>
            <Text style={styles.detailValue}>
              {getUserName(recipientData.firstName, recipientData.lastName)}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Amount</Text>
            <Text style={[styles.detailValue, styles.amountValue]}>
              {formatCurrency(amount, currency)}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Currency</Text>
            <Text style={styles.detailValue}>{currency}</Text>
          </View>

          {reason && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Reason</Text>
              <Text style={styles.detailValue}>{reason}</Text>
            </View>
          )}

          <View style={styles.separator} />

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Your Current Balance</Text>
            <Text style={styles.detailValue}>
              {formatCurrency(currentBalance, currency)}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Balance After Payment</Text>
            <Text style={[
              styles.detailValue,
              !hasEnoughBalance && styles.insufficientBalance
            ]}>
              {formatCurrency(currentBalance - amount, currency)}
            </Text>
          </View>
        </View>

        {!hasEnoughBalance && (
          <View style={styles.warningContainer}>
            <Ionicons name="warning-outline" size={20} color={colors.status.warning} />
            <Text style={styles.warningText}>
              Insufficient balance to complete this transaction
            </Text>
          </View>
        )}

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.cancelButton, processing && styles.buttonDisabled]}
            onPress={() => navigation.goBack()}
            disabled={processing}
            activeOpacity={0.8}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.confirmButton,
              (!hasEnoughBalance || processing) && styles.buttonDisabled
            ]}
            onPress={handleConfirm}
            disabled={!hasEnoughBalance || processing}
            activeOpacity={0.8}
          >
            {processing ? (
              <ActivityIndicator color={colors.button.primaryText} />
            ) : (
              <Text style={styles.confirmButtonText}>Confirm Payment</Text>
            )}
          </TouchableOpacity>
        </View>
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
    padding: 24,
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: 32,
  },
  detailsCard: {
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  detailLabel: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    textAlign: 'right',
  },
  amountValue: {
    fontSize: 20,
    color: colors.accent.primary,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border.primary,
    marginVertical: 16,
  },
  insufficientBalance: {
    color: colors.status.error,
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.status.warning + '20',
    padding: 12,
    borderRadius: 8,
    marginBottom: 24,
    gap: 8,
  },
  warningText: {
    fontSize: 14,
    color: colors.status.warning,
    flex: 1,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 'auto',
    paddingBottom: 32,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: colors.background.secondary,
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  confirmButton: {
    flex: 1,
    backgroundColor: colors.button.primary,
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.button.primaryText,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});

