import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

export default function TransactionDetailsScreen({ route }) {
  const { transactionId } = route.params;
  const { user } = useAuth();
  const [transaction, setTransaction] = useState(null);
  const [otherUserData, setOtherUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransaction();
  }, [transactionId, user]);

  const fetchTransaction = async () => {
    try {
      const transactionDocRef = doc(db, 'Transactions', transactionId);
      const transactionDocSnap = await getDoc(transactionDocRef);
      
      if (transactionDocSnap.exists()) {
        const transactionData = {
          id: transactionDocSnap.id,
          ...transactionDocSnap.data(),
        };
        
        // Determine transaction type if not already set
        if (!transactionData.type && user?.uid) {
          if (transactionData.fromUid === user.uid) {
            transactionData.type = 'sent';
          } else if (transactionData.toUid === user.uid) {
            transactionData.type = 'received';
          }
        }
        
        setTransaction(transactionData);

        // Fetch recipient/sender information
        const otherUid = transactionData.type === 'sent' ? transactionData.toUid : transactionData.fromUid;
        if (otherUid) {
          try {
            const otherUserDocRef = doc(db, 'Users', otherUid);
            const otherUserDocSnap = await getDoc(otherUserDocRef);
            if (otherUserDocSnap.exists()) {
              setOtherUserData(otherUserDocSnap.data());
            }
          } catch (error) {
            console.error('Error fetching other user data:', error);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching transaction:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatBalance = (amount) => {
    if (amount === null || amount === undefined) return '0.00';
    return parseFloat(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDateShort = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return `Today at ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    } else if (diffDays === 1) {
      return `Yesterday at ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    } else {
      return formatDate(timestamp);
    }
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

  const getUserInitials = (firstName, lastName) => {
    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`.toUpperCase();
    }
    if (firstName) {
      return firstName[0].toUpperCase();
    }
    return 'U';
  };

  const formatPhoneNumber = (phone) => {
    if (!phone) return 'N/A';
    const phoneStr = phone.toString();
    if (phoneStr.length === 8) {
      return `${phoneStr.substring(0, 2)} ${phoneStr.substring(2, 5)} ${phoneStr.substring(5)}`;
    }
    return phoneStr;
  };

  const getTransactionIcon = (type) => {
    if (type === 'sent') {
      return 'arrow-up-circle';
    } else if (type === 'received') {
      return 'arrow-down-circle';
    }
    return 'swap-horizontal';
  };

  const getTransactionColor = (type) => {
    if (type === 'sent') {
      return colors.status.error;
    } else if (type === 'received') {
      return colors.status.success;
    }
    return colors.text.secondary;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  if (!transaction) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Transaction not found</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        {/* Transaction Icon */}
        <View style={styles.iconContainer}>
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: getTransactionColor(transaction.type) + '20' },
            ]}
          >
            <Ionicons
              name={getTransactionIcon(transaction.type)}
              size={48}
              color={getTransactionColor(transaction.type)}
            />
          </View>
        </View>

        {/* Amount */}
        <Text
          style={[
            styles.amount,
            { color: getTransactionColor(transaction.type) },
          ]}
        >
          {transaction.type === 'sent' ? '-' : '+'}
          {formatBalance(transaction.amount)} {transaction.currency}
        </Text>

        {/* Transaction Type */}
        <Text style={styles.type}>
          {transaction.type === 'sent' ? 'Sent' : 'Received'}
        </Text>

        {/* Recipient/Sender Information Card */}
        {otherUserData && (
          <View style={styles.detailsCard}>
            <View style={styles.cardHeader}>
              <Ionicons 
                name={transaction.type === 'sent' ? 'person-outline' : 'person-add-outline'} 
                size={20} 
                color={colors.accent.primary} 
              />
              <Text style={styles.cardTitle}>
                {transaction.type === 'sent' ? 'Recipient' : 'Sender'}
              </Text>
            </View>
            
            <View style={styles.userInfoSection}>
              <View style={styles.avatarContainer}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {getUserInitials(otherUserData.firstName, otherUserData.lastName)}
                  </Text>
                </View>
              </View>
              
              <View style={styles.userInfo}>
                <Text style={styles.userName}>
                  {getUserName(otherUserData.firstName, otherUserData.lastName)}
                </Text>
                
                {otherUserData.email && (
                  <View style={styles.infoRow}>
                    <Ionicons name="mail-outline" size={16} color={colors.text.tertiary} />
                    <Text style={styles.infoText}>{otherUserData.email}</Text>
                  </View>
                )}
                
                {otherUserData.phoneNumber && (
                  <View style={styles.infoRow}>
                    <Ionicons name="call-outline" size={16} color={colors.text.tertiary} />
                    <Text style={styles.infoText}>{formatPhoneNumber(otherUserData.phoneNumber)}</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        )}

        {/* Transaction Details Card */}
        <View style={styles.detailsCard}>
          <View style={styles.cardHeader}>
            <Ionicons name="information-circle-outline" size={20} color={colors.accent.primary} />
            <Text style={styles.cardTitle}>Transaction Details</Text>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailLabelContainer}>
              <Ionicons name="calendar-outline" size={16} color={colors.text.tertiary} />
              <Text style={styles.detailLabel}>Date & Time</Text>
            </View>
            <Text style={styles.detailValue}>{formatDateShort(transaction.timestamp)}</Text>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailLabelContainer}>
              <Ionicons name="cash-outline" size={16} color={colors.text.tertiary} />
              <Text style={styles.detailLabel}>Amount</Text>
            </View>
            <Text style={[styles.detailValue, { color: getTransactionColor(transaction.type) }]}>
              {formatBalance(transaction.amount)} {transaction.currency}
            </Text>
          </View>
          
          {transaction.status && (
            <View style={styles.detailRow}>
              <View style={styles.detailLabelContainer}>
                <Ionicons name="checkmark-circle-outline" size={16} color={colors.text.tertiary} />
                <Text style={styles.detailLabel}>Status</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: colors.status.success + '20' }]}>
                <Text style={[styles.statusText, { color: colors.status.success }]}>
                  {transaction.status}
                </Text>
              </View>
            </View>
          )}

          {transaction.transactionId && (
            <View style={styles.detailRow}>
              <View style={styles.detailLabelContainer}>
                <Ionicons name="fingerprint-outline" size={16} color={colors.text.tertiary} />
                <Text style={styles.detailLabel}>Transaction ID</Text>
              </View>
              <Text style={[styles.detailValue, styles.transactionId]}>{transaction.transactionId}</Text>
            </View>
          )}

          {transaction.description && (
            <View style={[styles.detailRow, styles.lastDetailRow]}>
              <View style={styles.detailLabelContainer}>
                <Ionicons name="document-text-outline" size={16} color={colors.text.tertiary} />
                <Text style={styles.detailLabel}>Description</Text>
              </View>
              <Text style={styles.detailValue}>{transaction.description}</Text>
            </View>
          )}

          {!transaction.description && (
            <View style={[styles.detailRow, styles.lastDetailRow]} />
          )}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
  },
  content: {
    padding: 20,
  },
  iconContainer: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 24,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  amount: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  type: {
    fontSize: 18,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: 32,
  },
  detailsCard: {
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
  },
  userInfoSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  avatarContainer: {
    marginRight: 16,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text.inverse,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  infoText: {
    fontSize: 14,
    color: colors.text.secondary,
    flex: 1,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  lastDetailRow: {
    borderBottomWidth: 0,
  },
  detailLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  detailLabel: {
    fontSize: 14,
    color: colors.text.tertiary,
  },
  detailValue: {
    fontSize: 14,
    color: colors.text.primary,
    fontWeight: '500',
    textAlign: 'right',
    flexShrink: 1,
    marginLeft: 16,
  },
  transactionId: {
    fontSize: 12,
    fontFamily: 'monospace',
    maxWidth: 200,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  errorText: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 64,
  },
});

