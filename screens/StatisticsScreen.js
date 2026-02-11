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
import { PieChart } from 'react-native-chart-kit';  
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../config/firebase';

// Color palette for pie chart
const CHART_COLORS = [
  '#C9FF27', // accent.primary
  '#4CAF50', // status.success
  '#2196F3', // status.info
  '#FF9800', // status.warning
  '#F44336', // status.error
  '#9C27B0', // purple
  '#00BCD4', // cyan
  '#E91E63', // pink
  '#795548', // brown
  '#607D8B', // blue grey
];

export default function StatisticsScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState('sent'); // 'sent' or 'received'
  const [currencyFilter, setCurrencyFilter] = useState('LBP'); // 'LBP' or 'USD'
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statistics, setStatistics] = useState({
    totalAmount: 0,
    totalCount: 0,
    byReason: {},
  });

  useEffect(() => {
    fetchTransactions();
  }, [user, filter, currencyFilter]);

  useFocusEffect(
    React.useCallback(() => {
      fetchTransactions();
    }, [filter, currencyFilter])
  );

  const fetchTransactions = async () => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const transactionsRef = collection(db, 'Transactions');

      let queryRef = null;
      if (filter === 'sent') {
        queryRef = query(transactionsRef, where('fromUid', '==', user.uid));
      } else {
        queryRef = query(transactionsRef, where('toUid', '==', user.uid));
      }

      const snapshot = await getDocs(queryRef);
      const transactionsData = [];

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        // Filter by currency
        if (data.currency === currencyFilter) {
          transactionsData.push({
            id: docSnap.id,
            ...data,
          });
        }
      });

      setTransactions(transactionsData);
      calculateStatistics(transactionsData);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStatistics = (transactionsData) => {
    const byReason = {};
    let totalAmount = 0;
    const totalCount = transactionsData.length;

    transactionsData.forEach((transaction) => {
      const reason = transaction.reason || 'Other';
      const amount = parseFloat(transaction.amount) || 0;

      if (!byReason[reason]) {
        byReason[reason] = {
          reason,
          amount: 0,
          count: 0,
        };
      }

      byReason[reason].amount += amount;
      byReason[reason].count += 1;
      totalAmount += amount;
    });

    // Convert to array and sort by amount (descending)
    const reasonArray = Object.values(byReason).sort((a, b) => b.amount - a.amount);

    setStatistics({
      totalAmount,
      totalCount,
      byReason: reasonArray,
    });
  };

  const formatBalance = (amount) => {
    if (amount === null || amount === undefined) return '0.00';
    return parseFloat(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const formatCurrency = (amount) => {
    return `${formatBalance(amount)} ${currencyFilter}`;
  };

  const getPieChartData = () => {
    if (statistics.byReason.length === 0) {
      return [];
    }

    return statistics.byReason.map((item, index) => ({
      name: item.reason.length > 15 ? item.reason.substring(0, 15) + '...' : item.reason,
      population: item.amount,
      amount: item.amount,
      count: item.count,
      color: CHART_COLORS[index % CHART_COLORS.length],
      legendFontColor: colors.text.primary,
      legendFontSize: 12,
    }));
  };

  const getPercentage = (amount) => {
    if (statistics.totalAmount === 0) return 0;
    return ((amount / statistics.totalAmount) * 100).toFixed(1);
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  const pieChartData = getPieChartData();
  const hasData = statistics.totalCount > 0;

  return (
    <View style={styles.container}>
      {/* Segment Controls */}
      <View style={styles.controlsContainer}>
        {/* Sent/Received Filter */}
        <View style={[styles.segmentControl, { marginTop: 10 }]}>
          <TouchableOpacity
            style={[styles.segmentButton, filter === 'sent' && styles.segmentButtonActive]}
            onPress={() => setFilter('sent')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="arrow-up-circle"
              size={18}
              color={filter === 'sent' ? colors.text.inverse : colors.text.secondary}
            />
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
            activeOpacity={0.8}
          >
            <Ionicons
              name="arrow-down-circle"
              size={18}
              color={filter === 'received' ? colors.text.inverse : colors.text.secondary}
            />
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

        {/* Currency Filter */}
        <View style={[styles.segmentControl, { marginTop: 8, marginBottom: 16 }]}>
          <TouchableOpacity
            style={[styles.segmentButton, currencyFilter === 'LBP' && styles.segmentButtonActive]}
            onPress={() => setCurrencyFilter('LBP')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.segmentText,
                currencyFilter === 'LBP' && styles.segmentTextActive,
              ]}
            >
              LBP
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segmentButton, currencyFilter === 'USD' && styles.segmentButtonActive]}
            onPress={() => setCurrencyFilter('USD')}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.segmentText,
                currencyFilter === 'USD' && styles.segmentTextActive,
              ]}
            >
              USD
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {!hasData ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="stats-chart-outline" size={64} color={colors.text.tertiary} />
            <Text style={styles.emptyText}>No {filter} transactions in {currencyFilter} yet</Text>
            <Text style={styles.emptySubtext}>
              Your statistics will appear here once you have transactions
            </Text>
          </View>
        ) : (
          <>
            {/* Summary Cards */}
            <View style={styles.summaryContainer}>
              <View style={styles.summaryCard}>
                <Ionicons name="cash-outline" size={24} color={colors.accent.primary} />
                <Text style={styles.summaryLabel}>Total Amount ({currencyFilter})</Text>
                <Text style={styles.summaryValue}>
                  {formatCurrency(statistics.totalAmount)}
                </Text>
              </View>
              <View style={styles.summaryCard}>
                <Ionicons name="list-outline" size={24} color={colors.accent.primary} />
                <Text style={styles.summaryLabel}>Total Transactions</Text>
                <Text style={styles.summaryValue}>{statistics.totalCount}</Text>
              </View>
            </View>

            {/* Pie Chart */}
            {pieChartData.length > 0 && (
              <View style={styles.chartContainer}>
                <Text style={styles.chartTitle}>Distribution by Reason</Text>
                <View style={styles.pieChartWrapper}>
                  <PieChart
                    data={pieChartData}
                    width={360}
                    height={220}
                    chartConfig={{
                      color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                    }}
                    accessor="population"
                    backgroundColor="transparent"
                    paddingLeft="15"
                    absolute
                  />
                </View>
              </View>
            )}

            {/* Details Rows */}
            <View style={styles.detailsContainer}>
              <Text style={styles.detailsTitle}>Breakdown by Reason</Text>
              {pieChartData.map((item, index) => (
                <View
                  key={index}
                  style={[
                    styles.detailRow,
                    index === pieChartData.length - 1 && styles.detailRowLast,
                  ]}
                >
                  <View style={styles.detailRowLeft}>
                    <View
                      style={[
                        styles.colorIndicator,
                        { backgroundColor: item.color },
                      ]}
                    />
                    <View style={styles.detailRowInfo}>
                      <Text style={styles.detailReason}>
                        {statistics.byReason[index]?.reason || item.name}
                      </Text>
                      <Text style={styles.detailCount}>
                        {item.count} {item.count === 1 ? 'transaction' : 'transactions'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.detailRowRight}>
                    <Text style={styles.detailAmount}>
                      {formatCurrency(item.amount)}
                    </Text>
                    <Text style={styles.detailPercentage}>
                      {getPercentage(item.amount)}%
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </>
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
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlsContainer: {
    paddingHorizontal: 20,
  },
  segmentControl: {
    flexDirection: 'row',
    backgroundColor: colors.background.card,
    marginBottom: 0,
    borderRadius: 12,
    padding: 4,
  },
  segmentButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 6,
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text.primary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  summaryContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 8,
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text.primary,
  },
  chartContainer: {
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 16,
  },
  pieChartWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsContainer: {
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  detailsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  detailRowLast: {
    borderBottomWidth: 0,
  },
  detailRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  colorIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
    flexShrink: 0,
  },
  detailRowInfo: {
    flex: 1,
    minWidth: 0,
  },
  detailReason: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 4,
    flexWrap: 'wrap',
  },
  detailCount: {
    fontSize: 12,
    color: colors.text.tertiary,
  },
  detailRowRight: {
    alignItems: 'flex-end',
    marginLeft: 12,
    flexShrink: 0,
  },
  detailAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text.primary,
    marginBottom: 2,
  },
  detailPercentage: {
    fontSize: 12,
    color: colors.text.secondary,
  },
});
