import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TouchableWithoutFeedback,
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

export default function ReasonPickerModal({ visible, onClose, selectedReason, onSelectReason }) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20 }]}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Transaction Reason</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Ionicons name="close" size={24} color={colors.text.primary} />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={styles.reasonList}
                showsVerticalScrollIndicator={false}
              >
                {TRANSACTION_REASONS.map((reasonOption) => (
                  <TouchableOpacity
                    key={reasonOption}
                    style={[
                      styles.reasonItem,
                      selectedReason === reasonOption && styles.reasonItemActive,
                    ]}
                    onPress={() => {
                      onSelectReason(reasonOption);
                      onClose();
                    }}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.reasonItemText,
                        selectedReason === reasonOption && styles.reasonItemTextActive,
                      ]}
                    >
                      {reasonOption}
                    </Text>
                    {selectedReason === reasonOption && (
                      <Ionicons name="checkmark" size={20} color={colors.accent.primary} />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.background.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
    paddingTop: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text.primary,
  },
  closeButton: {
    padding: 4,
  },
  reasonList: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  reasonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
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
    flex: 1,
  },
  reasonItemTextActive: {
    color: colors.accent.primary,
    fontWeight: '600',
  },
});

