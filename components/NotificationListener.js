import React, { useEffect, useRef } from 'react';
import { doc, onSnapshot, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import * as Notifications from 'expo-notifications';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export default function NotificationListener() {
  const { user } = useAuth();
  const previousItemsRef = useRef([]);
  const notificationIdsRef = useRef(new Set());

  useEffect(() => {
    if (!user?.uid) return;

    // Request notification permissions
    const requestPermissions = async () => {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        console.log('Notification permissions not granted');
      }
    };
    requestPermissions();

    // Listen to notifications document
    const notificationsDocRef = doc(db, 'Notifications', user.uid);
    const unsubscribe = onSnapshot(notificationsDocRef, async (docSnapshot) => {
      if (!docSnapshot.exists()) {
        return;
      }

      const data = docSnapshot.data();
      const currentItems = data.items || [];
      const previousItems = previousItemsRef.current;

      // Find new notifications (items that weren't in previousItems)
      if (previousItems.length > 0) {
        const newItems = currentItems.filter((currentItem) => {
          // Check if this item is new by comparing sentAt timestamp
          return !previousItems.some(
            (prevItem) =>
              prevItem.senderId === currentItem.senderId &&
              prevItem.amount === currentItem.amount &&
              prevItem.currency === currentItem.currency &&
              prevItem.sentAt?.seconds === currentItem.sentAt?.seconds
          );
        });

        // Schedule local notifications for new items
        for (const notificationItem of newItems) {
          // Avoid duplicate notifications
          const notificationKey = `${notificationItem.senderId}-${notificationItem.amount}-${notificationItem.currency}-${notificationItem.sentAt?.seconds}`;
          if (notificationIdsRef.current.has(notificationKey)) {
            continue;
          }
          notificationIdsRef.current.add(notificationKey);

          // Fetch sender information
          try {
            const senderDocRef = doc(db, 'Users', notificationItem.senderId);
            const senderDocSnap = await getDoc(senderDocRef);
            let senderName = 'Someone';
            if (senderDocSnap.exists()) {
              const senderData = senderDocSnap.data();
              if (senderData.firstName && senderData.lastName) {
                senderName = `${senderData.firstName} ${senderData.lastName}`;
              } else if (senderData.firstName) {
                senderName = senderData.firstName;
              }
            }

            // Format amount
            const formattedAmount = parseFloat(notificationItem.amount).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            });

            // Schedule notification after 1 second
            setTimeout(async () => {
              await Notifications.scheduleNotificationAsync({
                content: {
                  title: 'Money Received! 💰',
                  body: `${senderName} sent you ${formattedAmount} ${notificationItem.currency}`,
                  data: {
                    senderId: notificationItem.senderId,
                    amount: notificationItem.amount,
                    currency: notificationItem.currency,
                    sentAt: notificationItem.sentAt,
                    transactionId: notificationItem.transactionId,
                  },
                },
                trigger: null, // Show immediately
              });
            }, 1000);
          } catch (error) {
            console.error('Error scheduling notification:', error);
          }
        }
      }

      // Update previous items
      previousItemsRef.current = currentItems;
    });

    return () => {
      unsubscribe();
    };
  }, [user?.uid]);

  return null; // This component doesn't render anything
}

