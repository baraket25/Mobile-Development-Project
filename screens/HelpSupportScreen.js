import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';

export default function HelpSupportScreen() {
  const phoneNumber = '+961 1 234 567';
  const email = 'support@swiftpay.com';

  const handlePhoneCall = () => {
    Linking.openURL(`tel:${phoneNumber.replace(/\s/g, '')}`);
  };

  const handleEmail = () => {
    Linking.openURL(`mailto:${email}`);
  };

  const faqs = [
    {
      question: 'What is SwiftPay?',
      answer: 'SwiftPay is a modern payment solution that allows you to send money quickly and securely to beneficiaries using QR codes and digital transactions.',
    },
    {
      question: 'How do I add a beneficiary?',
      answer: 'You can add a beneficiary by going to the Beneficiaries tab and tapping the "+" button. You can also scan a QR code to quickly add someone.',
    },
    {
      question: 'How do I send money?',
      answer: 'To send money, go to the QR Scanner tab, scan the recipient\'s QR code, enter the amount, and confirm the transaction.',
    },
    {
      question: 'Is my money safe?',
      answer: 'Yes, SwiftPay uses bank-level encryption and security measures to protect your financial information and transactions.',
    },
    {
      question: 'What currencies are supported?',
      answer: 'SwiftPay currently supports Lebanese Pounds (LBP) and US Dollars (USD).',
    },
    {
      question: 'How do I view my transaction history?',
      answer: 'You can view all your transactions and statistics in the Statistics tab of the app.',
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Contact Support</Text>
        
        <TouchableOpacity style={styles.contactCard} onPress={handlePhoneCall}>
          <View style={styles.contactIconContainer}>
            <Ionicons name="call-outline" size={24} color={colors.accent.primary} />
          </View>
          <View style={styles.contactInfo}>
            <Text style={styles.contactLabel}>Phone</Text>
            <Text style={styles.contactValue}>{phoneNumber}</Text>
          </View>
          <Ionicons name="chevron-forward-outline" size={20} color={colors.text.tertiary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.contactCard} onPress={handleEmail}>
          <View style={styles.contactIconContainer}>
            <Ionicons name="mail-outline" size={24} color={colors.accent.primary} />
          </View>
          <View style={styles.contactInfo}>
            <Text style={styles.contactLabel}>Email</Text>
            <Text style={styles.contactValue}>{email}</Text>
          </View>
          <Ionicons name="chevron-forward-outline" size={20} color={colors.text.tertiary} />
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About SwiftPay</Text>
        <View style={styles.infoCard}>
          <Text style={styles.infoText}>
            SwiftPay is a revolutionary payment platform designed to make money transfers fast, 
            secure, and convenient. Our mission is to simplify financial transactions and bring 
            banking services to your fingertips.
          </Text>
          <Text style={[styles.infoText, styles.infoTextMargin]}>
            With SwiftPay, you can easily manage your beneficiaries, send money via QR codes, 
            and track all your transactions in one place.
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
        {faqs.map((faq, index) => (
          <View key={index} style={styles.faqCard}>
            <Text style={styles.faqQuestion}>{faq.question}</Text>
            <Text style={styles.faqAnswer}>{faq.answer}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 32,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text.primary,
    marginBottom: 16,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  contactIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accent.muted,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  contactInfo: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 12,
    color: colors.text.tertiary,
    marginBottom: 4,
  },
  contactValue: {
    fontSize: 16,
    color: colors.text.primary,
    fontWeight: '500',
  },
  infoCard: {
    backgroundColor: colors.background.card,
    padding: 16,
    borderRadius: 12,
  },
  infoText: {
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 20,
  },
  infoTextMargin: {
    marginTop: 12,
  },
  faqCard: {
    backgroundColor: colors.background.card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  faqQuestion: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 8,
  },
  faqAnswer: {
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 20,
  },
});


