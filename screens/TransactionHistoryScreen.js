import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { collection, query, where, orderBy, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

export default function TransactionHistoryScreen({ navigation }) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all', 'sent', 'received'

  useEffect(() => {
    fetchTransactions();
  }, [user, filter]);

  useFocusEffect(
    React.useCallback(() => {
      fetchTransactions();
    }, [filter])
  );

  const fetchTransactions = async () => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }
  
    try {
      setLoading(true);
  
      const transactionsRef = collection(db, 'Transactions');
  
      let sentQueryRef = null;
      let receivedQueryRef = null;
  
      if (filter === 'all') {
        // both sent and received
        sentQueryRef = query(
          transactionsRef,
          where('fromUid', '==', user.uid)
          // removed orderBy here, we sort on client 
        );
        receivedQueryRef = query(
          transactionsRef,
          where('toUid', '==', user.uid)
          // removed orderBy here, we sort on client
        );
      } else if (filter === 'sent') {
        sentQueryRef = query(
          transactionsRef,
          where('fromUid', '==', user.uid)
        );
      } else if (filter === 'received') {
        receivedQueryRef = query(
          transactionsRef,
          where('toUid', '==', user.uid)
        );
      }
  
      const queries = [];
      if (sentQueryRef) queries.push(getDocs(sentQueryRef));   // ❌ no .catch(...)
      if (receivedQueryRef) queries.push(getDocs(receivedQueryRef));
  
      const snapshots = await Promise.all(queries);
  
      const transactionsData = [];
  
      // Process sent transactions
      if (sentQueryRef && snapshots[0]) {
        snapshots[0].forEach((docSnap) => {
          const data = docSnap.data();
          transactionsData.push({
            id: docSnap.id,
            ...data,
            type: 'sent',
          });
        });
      }
  
      // Process received transactions
      const receivedIndex = sentQueryRef ? 1 : 0;
      if (receivedQueryRef && snapshots[receivedIndex]) {
        snapshots[receivedIndex].forEach((docSnap) => {
          const data = docSnap.data();
          transactionsData.push({
            id: docSnap.id,
            ...data,
            type: 'received',
          });
        });
      }
  
      // Sort by timestamp (newest first)
      transactionsData.sort((a, b) => {
        const aTime = a?.timestamp?.toDate
          ? a.timestamp.toDate()
          : a.timestamp
          ? new Date(a.timestamp)
          : new Date(0);

        const bTime = b?.timestamp?.toDate
          ? b.timestamp.toDate()
          : b.timestamp
          ? new Date(b.timestamp)
          : new Date(0);

        return bTime - aTime;
      });

      // Fetch recipient/sender information for each transaction
      const transactionsWithRecipients = await Promise.all(
        transactionsData.map(async (transaction) => {
          try {
            const otherUid = transaction.type === 'sent' ? transaction.toUid : transaction.fromUid;
            if (otherUid) {
              const otherUserDocRef = doc(db, 'Users', otherUid);
              const otherUserDocSnap = await getDoc(otherUserDocRef);
              if (otherUserDocSnap.exists()) {
                const otherUserData = otherUserDocSnap.data();
                return {
                  ...transaction,
                  recipientName: getUserName(otherUserData.firstName, otherUserData.lastName),
                  recipientInitials: getUserInitials(otherUserData.firstName, otherUserData.lastName),
                  recipientEmail: otherUserData.email || null,
                  recipientPhone: otherUserData.phoneNumber || null,
                };
              }
            }
          } catch (error) {
            console.error(`Error fetching recipient for transaction ${transaction.id}:`, error);
          }
          return {
            ...transaction,
            recipientName: 'Unknown User',
            recipientInitials: 'U',
            recipientEmail: null,
            recipientPhone: null,
          };
        })
      );

      setTransactions(transactionsWithRecipients);
    } catch (error) {
      console.error('Error fetching transactions:', error);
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
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return `Today, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    } else if (diffDays === 1) {
      return `Yesterday, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    } else if (diffDays < 7) {
      return `${date.toLocaleDateString('en-US', { weekday: 'short' })}, ${date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`;
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
        hour: '2-digit',
        minute: '2-digit',
      });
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

  return (
    <View style={styles.container}>
      {/* Segment Control */}
      <View style={styles.segmentControl}>
        <TouchableOpacity
          style={[styles.segmentButton, filter === 'all' && styles.segmentButtonActive]}
          onPress={() => setFilter('all')}
        >
          <Text
            style={[
              styles.segmentText,
              filter === 'all' && styles.segmentTextActive,
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segmentButton, filter === 'sent' && styles.segmentButtonActive]}
          onPress={() => setFilter('sent')}
        >
          <Text
            style={[
              styles.segmentText,
              filter === 'sent' && styles.segmentTextActive,
            ]}
          >
            Sent
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.segmentButton, filter === 'received' && styles.segmentButtonActive]}
          onPress={() => setFilter('received')}
        >
          <Text
            style={[
              styles.segmentText,
              filter === 'received' && styles.segmentTextActive,
            ]}
          >
            Received
          </Text>
        </TouchableOpacity>
      </View>

      {/* Transactions List */}
      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        showsVerticalScrollIndicator={false}
      >
        {transactions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No transactions found</Text>
          </View>
        ) : (
          transactions.map((transaction) => (
            <TouchableOpacity
              key={transaction.id}
              style={styles.transactionItem}
              onPress={() => navigation.navigate('TransactionDetails', { transactionId: transaction.id })}
              activeOpacity={0.7}
            >
              <View style={[
                styles.transactionIconContainer,
                { backgroundColor: getTransactionColor(transaction.type) + '20' }
              ]}>
                <Ionicons
                  name={getTransactionIcon(transaction.type)}
                  size={24}
                  color={getTransactionColor(transaction.type)}
                />
              </View>
              <View style={styles.transactionDetails}>
                <View style={styles.transactionHeader}>
                  <Text style={styles.transactionType}>
                    {transaction.type === 'sent' ? 'Sent to' : transaction.type === 'received' ? 'Received from' : 'Transaction'}
                  </Text>
                  <Text
                    style={[
                      styles.transactionAmount,
                      { color: getTransactionColor(transaction.type || 'unknown') },
                    ]}
                  >
                    {transaction.type === 'sent' ? '-' : transaction.type === 'received' ? '+' : ''}
                    {formatBalance(transaction.amount)} {transaction.currency || ''}
                  </Text>
                </View>
                <Text style={styles.recipientName}>
                  {transaction.recipientName || 'Unknown User'}
                </Text>
                <View style={styles.transactionMeta}>
                  <View style={styles.dateContainer}>
                    <Ionicons name="time-outline" size={12} color={colors.text.tertiary} />
                    <Text style={styles.transactionDate}>{formatDate(transaction.timestamp)}</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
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
  segmentControl: {
    flexDirection: 'row',
    backgroundColor: colors.background.card,
    margin: 20,
    borderRadius: 12,
    padding: 4,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  segmentButtonActive: {
    backgroundColor: colors.accent.primary,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.secondary,
  },
  segmentTextActive: {
    color: colors.text.inverse,
    fontWeight: 'bold',
  },
  scrollView: {
    flex: 1,
  },
  emptyContainer: {
    paddingVertical: 64,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: colors.text.tertiary,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 20,
    marginBottom: 12,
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
  transactionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  transactionType: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  recipientName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 8,
  },
  transactionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  transactionDate: {
    fontSize: 12,
    color: colors.text.tertiary,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});

