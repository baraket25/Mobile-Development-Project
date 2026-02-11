import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';

export default function NotificationsScreen({ navigation }) {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [senderDataMap, setSenderDataMap] = useState({});

  useEffect(() => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    // Listen to notifications document
    const notificationsDocRef = doc(db, 'Notifications', user.uid);
    const unsubscribe = onSnapshot(notificationsDocRef, async (docSnapshot) => {
      if (!docSnapshot.exists()) {
        setNotifications([]);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      const data = docSnapshot.data();
      const items = data.items || [];
      
      // Sort by sentAt (newest first)
      const sortedItems = [...items].sort((a, b) => {
        const aTime = a.sentAt?.seconds || 0;
        const bTime = b.sentAt?.seconds || 0;
        return bTime - aTime;
      });

      setNotifications(sortedItems);

      // Fetch sender data for all unique sender IDs
      const uniqueSenderIds = [...new Set(sortedItems.map(item => item.senderId))];
      const senderData = {};
      
      for (const senderId of uniqueSenderIds) {
        if (!senderDataMap[senderId]) {
          try {
            const senderDocRef = doc(db, 'Users', senderId);
            const senderDocSnap = await getDoc(senderDocRef);
            if (senderDocSnap.exists()) {
              senderData[senderId] = senderDocSnap.data();
            }
          } catch (error) {
            console.error(`Error fetching sender ${senderId}:`, error);
          }
        } else {
          senderData[senderId] = senderDataMap[senderId];
        }
      }

      setSenderDataMap(prev => ({ ...prev, ...senderData }));
      setLoading(false);
      setRefreshing(false);
    });

    return () => unsubscribe();
  }, [user?.uid]);

  useFocusEffect(
    React.useCallback(() => {
      // Refresh when screen comes into focus
      if (user?.uid) {
        const notificationsDocRef = doc(db, 'Notifications', user.uid);
        getDoc(notificationsDocRef).then((docSnapshot) => {
          if (docSnapshot.exists()) {
            const data = docSnapshot.data();
            const items = data.items || [];
            const sortedItems = [...items].sort((a, b) => {
              const aTime = a.sentAt?.seconds || 0;
              const bTime = b.sentAt?.seconds || 0;
              return bTime - aTime;
            });
            setNotifications(sortedItems);
          }
        });
      }
    }, [user?.uid])
  );

  const onRefresh = () => {
    setRefreshing(true);
    // The listener will update the data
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
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp.seconds * 1000);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
    const diffMinutes = Math.floor(diffTime / (1000 * 60));

    if (diffMinutes < 1) {
      return 'Just now';
    } else if (diffMinutes < 60) {
      return `${diffMinutes} ${diffMinutes === 1 ? 'minute' : 'minutes'} ago`;
    } else if (diffHours < 24) {
      return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    }
  };

  const getUserName = (senderId) => {
    const senderData = senderDataMap[senderId];
    if (!senderData) return 'Unknown User';
    if (senderData.firstName && senderData.lastName) {
      return `${senderData.firstName} ${senderData.lastName}`;
    }
    if (senderData.firstName) {
      return senderData.firstName;
    }
    return 'Unknown User';
  };

  const getUserInitials = (senderId) => {
    const senderData = senderDataMap[senderId];
    if (!senderData) return 'U';
    if (senderData.firstName && senderData.lastName) {
      return `${senderData.firstName[0]}${senderData.lastName[0]}`.toUpperCase();
    }
    if (senderData.firstName) {
      return senderData.firstName[0].toUpperCase();
    }
    return 'U';
  };

  const handleNotificationPress = (notification) => {
    if (notification.transactionId) {
      navigation.navigate('TransactionDetails', {
        transactionId: notification.transactionId,
      });
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 20 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {notifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="notifications-outline" size={64} color={colors.text.tertiary} />
            <Text style={styles.emptyText}>No notifications yet</Text>
            <Text style={styles.emptySubtext}>
              You'll receive notifications when someone sends you money
            </Text>
          </View>
        ) : (
          notifications.map((notification, index) => (
            <TouchableOpacity
              key={index}
              style={styles.notificationCard}
              onPress={() => handleNotificationPress(notification)}
              activeOpacity={0.7}
            >
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {getUserInitials(notification.senderId)}
                </Text>
              </View>
              <View style={styles.notificationContent}>
                <Text style={styles.notificationTitle}>
                  Money Received
                </Text>
                <Text style={styles.notificationMessage}>
                  {getUserName(notification.senderId)} sent you{' '}
                  {formatBalance(notification.amount)} {notification.currency}
                </Text>
                <Text style={styles.notificationTime}>
                  {formatDate(notification.sentAt)}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={colors.text.tertiary}
              />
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
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 16,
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
  notificationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.accent.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text.inverse,
  },
  notificationContent: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 4,
  },
  notificationMessage: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: 4,
  },
  notificationTime: {
    fontSize: 12,
    color: colors.text.tertiary,
  },
});

