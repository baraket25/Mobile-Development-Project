import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';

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

export default function QRReasonScreen({ route, navigation }) {
  const { recipientUid, amount, currency } = route.params;
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState('');
  const [showReasonPicker, setShowReasonPicker] = useState(true);

  const handleContinue = () => {
    if (!reason) {
      return;
    }

    navigation.navigate('PaymentConfirmation', {
      recipientUid,
      amount,
      currency,
      reason,
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Ionicons name="qr-code-outline" size={64} color={colors.accent.primary} />
          </View>

          <Text style={styles.title}>Select Transaction Reason</Text>
          <Text style={styles.subtitle}>
            Please select a reason for this transaction
          </Text>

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
            style={[styles.continueButton, !reason && styles.buttonDisabled]}
            onPress={handleContinue}
            disabled={!reason}
            activeOpacity={0.8}
          >
            <Text style={styles.continueButtonText}>Continue</Text>
            <Ionicons name="arrow-forward" size={20} color={colors.button.primaryText} />
          </TouchableOpacity>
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
    padding: 20,
  },
  content: {
    flex: 1,
  },
  iconContainer: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 12,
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
    marginTop: 24,
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.button.primaryText,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});


