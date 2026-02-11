import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';
import TextField from '../components/TextField';
import { useAuth } from '../context/AuthContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import QRCode from 'react-native-qrcode-svg';

export default function EnterAmountScreen({ navigation }) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('LBP');
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qrCodeData, setQrCodeData] = useState(null);

  useEffect(() => {
    fetchUserData();
  }, [user]);

  useEffect(() => {
    generateQRCode();
  }, [amount, currency, user?.uid]);

  const fetchUserData = async () => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }
    try {
      const userDocRef = doc(db, 'Users', user.uid);
      const userDocSnap = await getDoc(userDocRef);
      if (userDocSnap.exists()) {
        setUserData(userDocSnap.data());
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateQRCode = () => {
    if (!user?.uid || !amount || parseFloat(amount) <= 0) {
      setQrCodeData(null);
      return;
    }

    // Format: "uid-amount-currency" (same format as QR scanner expects)
    const qrString = `${user.uid}-${parseFloat(amount)}-${currency}`;
    setQrCodeData(qrString);
  };

  const formatBalance = (amount) => {
    if (amount === null || amount === undefined) return '0.00';
    return parseFloat(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const handleShare = async () => {
    if (!qrCodeData) return;
    
    try {
      await Share.share({
        message: `Scan this QR code to send me ${formatBalance(amount)} ${currency}\n\nQR Code Data: ${qrCodeData}`,
        title: 'Payment QR Code',
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  const balanceField = currency === 'LBP' ? 'balanceLBP' : 'balanceUSD';
  const currentBalance = userData?.[balanceField] || 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 20 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.content}>
        {/* Amount Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Amount to Receive</Text>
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
            <Text style={styles.balanceLabel}>Current Balance:</Text>
            <Text style={styles.balanceAmount}>
              {formatBalance(currentBalance)} {currency}
            </Text>
          </View>
        </View>

        {/* QR Code Section */}
        {qrCodeData ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>QR Code</Text>
            <View style={styles.qrCodeContainer}>
              <View style={styles.qrCodeWrapper}>
                <QRCode
                  value={qrCodeData}
                  size={250}
                  color={colors.text.primary}
                  backgroundColor={colors.background.card}
                />
              </View>
              <Text style={styles.qrCodeHint}>
                Ask the sender to scan this QR code to send you {formatBalance(amount)} {currency}
              </Text>
              <TouchableOpacity
                style={styles.shareButton}
                onPress={handleShare}
                activeOpacity={0.8}
              >
                <Ionicons name="share-outline" size={20} color={colors.accent.primary} />
                <Text style={styles.shareButtonText}>Share QR Code</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.section}>
            <View style={styles.placeholderContainer}>
              <Ionicons name="qr-code-outline" size={64} color={colors.text.tertiary} />
              <Text style={styles.placeholderText}>
                Enter an amount to generate QR code
              </Text>
            </View>
          </View>
        )}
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
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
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
  qrCodeContainer: {
    alignItems: 'center',
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  qrCodeWrapper: {
    backgroundColor: colors.background.primary,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  qrCodeHint: {
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent.primary + '20',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.accent.primary,
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.accent.primary,
  },
  placeholderContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: 48,
    borderWidth: 1,
    borderColor: colors.border.primary,
    borderStyle: 'dashed',
  },
  placeholderText: {
    fontSize: 16,
    color: colors.text.tertiary,
    textAlign: 'center',
    marginTop: 16,
  },
});
