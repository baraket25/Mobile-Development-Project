import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../config/firebase';

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [userData, setUserData] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lbpVisible, setLbpVisible] = useState(false);
  const [usdVisible, setUsdVisible] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);

  useEffect(() => { //innitial data fetch
    fetchData();
  }, [user]);

  useFocusEffect( //refetch on screen focus
    React.useCallback(() => {
      fetchData();
    }, [user])
  );

  const fetchData = async (isRefreshing = false) => { //fetch user data + transactions
    if (!user?.uid) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      if (isRefreshing) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      // Fetch user data
      const userDocRef = doc(db, 'Users', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        setUserData(userDocSnap.data());
      }

      // ===============================
      // Fetch latest sent + received
      // ===============================
      const transactionsRef = collection(db, 'Transactions');

      // Fetch more transactions to ensure we get the latest 5 overall
      // We'll fetch 10 of each, then sort and take top 5
      const sentQueryRef = query(
        transactionsRef,
        where('fromUid', '==', user.uid)
        // Removed orderBy to avoid composite index requirement
      );

      const receivedQueryRef = query(
        transactionsRef,
        where('toUid', '==', user.uid)
        // Removed orderBy to avoid composite index requirement
      );

      const [sentSnapshot, receivedSnapshot] = await Promise.all([
        getDocs(sentQueryRef),
        getDocs(receivedQueryRef),
      ]);

      const transactionsData = [];

      // Sent
      sentSnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        transactionsData.push({
          id: docSnap.id,
          ...data,
          type: 'sent',
        });
      });

      // Received
      receivedSnapshot.forEach((docSnap) => {
        const data = docSnap.data();
        transactionsData.push({
          id: docSnap.id,
          ...data,
          type: 'received',
        });
      });

      // Sort all by timestamp (newest first)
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

        return bTime - aTime; // newest first
      });

      // Take the TRUE latest 5 and enrich with other user info
      const transactionsWithRecipients = await Promise.all(
        transactionsData.slice(0, 5).map(async (transaction) => {
          try {
            const otherUid =
              transaction.type === 'sent'
                ? transaction.toUid
                : transaction.fromUid;

            if (otherUid) {
              const otherUserDocRef = doc(db, 'Users', otherUid);
              const otherUserDocSnap = await getDoc(otherUserDocRef);

              if (otherUserDocSnap.exists()) {
                const otherUserData = otherUserDocSnap.data();
                return {
                  ...transaction,
                  recipientName: getUserName(
                    otherUserData.firstName,
                    otherUserData.lastName
                  ),
                  // You can add initials if you want:
                  // recipientInitials: getInitialsFromNames(
                  //   otherUserData.firstName,
                  //   otherUserData.lastName
                  // ),
                  recipientEmail: otherUserData.email || null,
                  recipientPhone: otherUserData.phoneNumber || null,
                };
              }
            }
          } catch (err) {
            console.error(
              `Error fetching recipient for transaction ${transaction.id}:`,
              err
            );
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
      console.error('Error fetching data:', error?.message || error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    fetchData(true);
  };

  const getUserInitials = () => {
    if (userData?.firstName && userData?.lastName) {
      return `${userData.firstName[0]}${userData.lastName[0]}`.toUpperCase();
    }
    if (userData?.firstName) {
      return userData.firstName[0].toUpperCase();
    }
    if (user?.email) {
      return user.email[0].toUpperCase();
    }
    return 'U';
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
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  return (
    <View style={styles.safeArea}>
      {/* Fixed Header */}
      <View
        style={[styles.header, { paddingTop: insets.top + 20 }]}
        onLayout={(event) => {
          const { height } = event.nativeEvent.layout;
          setHeaderHeight(height);
        }}
      >
        {/* Top Row */}
        <View style={styles.topRow}>
          <View style={styles.initialsContainer}>
            <Text style={styles.initialsText}>{getUserInitials()}</Text>
          </View>

          <View style={styles.logo}>
            <Ionicons name="flash-outline" size={32} color={colors.accent.primary} />
          </View>

          <TouchableOpacity
            style={styles.initialsContainer}
            onPress={() => navigation.navigate('Notifications')}
            activeOpacity={0.7}
          >
            <Ionicons name="notifications-outline" size={24} color={colors.text.inverse} />
          </TouchableOpacity>
        </View>

        {/* Balance Views */}
        <View style={styles.balanceContainer}>
          <View style={styles.balanceView}>
            <Text style={styles.balanceLabel}>LBP Balance</Text>
            <View style={styles.balanceRow}>
              <Text style={styles.lbpBalanceAmount}>
                {lbpVisible ? `${formatBalance(userData?.balanceLBP || 0)}` : '••••••'}
              </Text>
              <TouchableOpacity
                onPress={() => setLbpVisible(!lbpVisible)}
                style={styles.eyeButton}
              >
                <Ionicons
                  name={lbpVisible ? 'eye-outline' : 'eye-off-outline'}
                  size={20}
                  color={colors.text.secondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.balanceView}>
            <Text style={styles.balanceLabel}>USD Balance</Text>
            <View style={styles.balanceRow}>
              <Text style={styles.balanceAmount}>
                {usdVisible ? `${formatBalance(userData?.balanceUSD || 0)}` : '••••••'}
              </Text>
              <TouchableOpacity
                onPress={() => setUsdVisible(!usdVisible)}
                style={styles.eyeButton}
              >
                <Ionicons
                  name={usdVisible ? 'eye-outline' : 'eye-off-outline'}
                  size={20}
                  color={colors.text.secondary}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      {/* Scrollable Content */}
      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: headerHeight || insets.top + 200 }
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent.primary}
            colors={[colors.accent.primary]}
          />
        }
      >
        {/* Send/Receive Section */}
        <View style={styles.actionSection}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('Send')}
          >
            <View style={styles.actionCircle}>
              <Ionicons name="arrow-up" size={32} color={colors.accent.primary} />
            </View>
            <Text style={styles.actionText}>Send</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('EnterAmount')}
          >
            <View style={styles.actionCircle}>
              <Ionicons name="qr-code" size={32} color={colors.accent.primary} />
            </View>
            <Text style={styles.actionText}>Receive</Text>
          </TouchableOpacity>
        </View>

        {/* Transactions Section */}
        <View style={styles.transactionsSection}>
          <View style={styles.transactionsHeader}>
            <Text style={styles.sectionTitle}>Recent Transactions</Text>
            <TouchableOpacity onPress={() => navigation.navigate('TransactionHistory')}>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>

          {transactions.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No transactions yet</Text>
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
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  scrollContent: {
    flexGrow: 1,
    minHeight: '100%',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background.primary,
  },
  header: {
    backgroundColor: colors.background.secondary,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    paddingBottom: 24,
    paddingHorizontal: 20,
    zIndex: 10,
    overflow: 'hidden',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.accent.muted,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  initialsContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initialsText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text.inverse,
  },
  appIconContainer: {
    flex: 1,
    alignItems: 'center',
  },
  appIcon: {
    width: 40,
    height: 40,
  },
  bellContainer: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  balanceView: {
    flex: 1,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    padding: 16,
  },
  balanceLabel: {
    fontSize: 12,
    color: colors.text.tertiary,
    marginBottom: 8,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  balanceAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text.primary,
    flex: 1,
  },
  lbpBalanceAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text.primary,
    flex: 1,
  },
  eyeButton: {
    padding: 4,
  },
  actionSection: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 32,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
  },
  actionCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.background.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionText: {
    fontSize: 14,
    color: colors.text.primary,
    fontWeight: '500',
  },
  transactionsSection: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
  },
  transactionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text.primary,
  },
  viewAllText: {
    fontSize: 14,
    color: colors.accent.primary,
    fontWeight: '500',
  },
  emptyContainer: {
    paddingVertical: 32,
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
