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
import ReasonPickerModal from '../components/ReasonPickerModal';

export default function QRReasonScreen({ route, navigation }) {
  const { recipientUid, amount, currency } = route.params;
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState('');
  const [showReasonPicker, setShowReasonPicker] = useState(false);

  const handleContinue = () => {
    if (!reason) {
      return;
    }

    navigation.navigate('PaymentConfirmation', {
      recipientUid,
      amount,
      currency,
      reason,
      fromQRCode: true, // Flag to indicate this is from QR code flow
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
              onPress={() => setShowReasonPicker(true)}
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
                name="chevron-down"
                size={20}
                color={colors.text.secondary}
              />
            </TouchableOpacity>
          </View>

          {/* Reason Picker Modal */}
          <ReasonPickerModal
            visible={showReasonPicker}
            onClose={() => setShowReasonPicker(false)}
            selectedReason={reason}
            onSelectReason={setReason}
          />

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


