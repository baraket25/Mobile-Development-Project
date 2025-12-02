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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransaction();
  }, [transactionId, user]);

  const fetchTransaction = async () => {
    try {
      const transactionDocRef = doc(db, 'transactions', transactionId);
      const transactionDocSnap = await getDoc(transactionDocRef);
      
      if (transactionDocSnap.exists()) {
        const transactionData = {
          id: transactionDocSnap.id,
          ...transactionDocSnap.data(),
        };
        
        // Determine transaction type if not already set
        if (!transactionData.type && user?.uid) {
          if (transactionData.fromUserId === user.uid) {
            transactionData.type = 'sent';
          } else if (transactionData.toUserId === user.uid) {
            transactionData.type = 'received';
          }
        }
        
        setTransaction(transactionData);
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

        {/* Details Card */}
        <View style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Date</Text>
            <Text style={styles.detailValue}>{formatDate(transaction.timestamp)}</Text>
          </View>
          
          {transaction.status && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Status</Text>
              <Text style={styles.detailValue}>{transaction.status}</Text>
            </View>
          )}

          {transaction.transactionId && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Transaction ID</Text>
              <Text style={styles.detailValue}>{transaction.transactionId}</Text>
            </View>
          )}

          {transaction.description && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Description</Text>
              <Text style={styles.detailValue}>{transaction.description}</Text>
            </View>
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
    borderRadius: 12,
    padding: 20,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  detailLabel: {
    fontSize: 14,
    color: colors.text.tertiary,
  },
  detailValue: {
    fontSize: 14,
    color: colors.text.primary,
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
    marginLeft: 16,
  },
  errorText: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    marginTop: 64,
  },
});

