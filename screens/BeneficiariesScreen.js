import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, Alert } from 'react-native';
import { useFocusEffect, CommonActions } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { doc, getDoc, updateDoc, arrayRemove } from 'firebase/firestore';
import { db } from '../config/firebase';

export default function BeneficiariesScreen({ navigation }) {
  const { user } = useAuth();
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchBeneficiaries();
  }, [user]);

  // Refresh when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      fetchBeneficiaries();
    }, [user])
  );

  const fetchBeneficiaries = async () => {
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    try {
      const userDocRef = doc(db, 'Users', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (!userDocSnap.exists()) {
        setBeneficiaries([]);
        setLoading(false);
        return;
      }

      const userData = userDocSnap.data();
      const beneficiaryUids = userData.beneficiaries || [];

      if (beneficiaryUids.length === 0) {
        setBeneficiaries([]);
        setLoading(false);
        return;
      }

      // Fetch each beneficiary's data
      const beneficiariesData = [];
      for (const uid of beneficiaryUids) {
        try {
          const beneficiaryDocRef = doc(db, 'Users', uid);
          const beneficiaryDocSnap = await getDoc(beneficiaryDocRef);
          
          if (beneficiaryDocSnap.exists()) {
            beneficiariesData.push({
              uid: uid,
              ...beneficiaryDocSnap.data(),
            });
          }
        } catch (error) {
          console.error(`Error fetching beneficiary ${uid}:`, error);
        }
      }

      setBeneficiaries(beneficiariesData);
    } catch (error) {
      console.error('Error fetching beneficiaries:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchBeneficiaries();
  };

  const formatPhoneNumber = (phone) => {
    if (!phone) return 'N/A';
    const phoneStr = phone.toString();
    if (phoneStr.length === 8) {
      return `${phoneStr.substring(0, 2)} ${phoneStr.substring(2, 5)} ${phoneStr.substring(5)}`;
    }
    return phoneStr;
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

  const getUserName = (firstName, lastName) => {
    if (firstName && lastName) {
      return `${firstName} ${lastName}`;
    }
    if (firstName) {
      return firstName;
    }
    return 'Unknown User';
  };

  const handleDeleteBeneficiary = (beneficiary) => {
    const beneficiaryName = getUserName(beneficiary.firstName, beneficiary.lastName);
    
    Alert.alert(
      'Delete Beneficiary',
      `Are you sure you want to remove ${beneficiaryName} from your beneficiaries?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const userDocRef = doc(db, 'Users', user.uid);
              await updateDoc(userDocRef, {
                beneficiaries: arrayRemove(beneficiary.uid),
              });
              
              // Update local state
              setBeneficiaries(beneficiaries.filter(b => b.uid !== beneficiary.uid));
            } catch (error) {
              console.error('Error deleting beneficiary:', error);
              Alert.alert('Error', 'Failed to delete beneficiary. Please try again.');
            }
          },
        },
      ]
    );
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
          beneficiaries.length === 0 && styles.scrollContentEmpty
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent.primary}
          />
        }
        showsVerticalScrollIndicator={true}
      >
        {beneficiaries.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={64} color={colors.text.tertiary} />
            <Text style={styles.emptyText}>No beneficiaries yet</Text>
            <Text style={styles.emptySubtext}>Add a beneficiary to get started</Text>
          </View>
        ) : (
          beneficiaries.map((beneficiary) => (
            <View key={beneficiary.uid} style={styles.beneficiaryCard}>
              <TouchableOpacity
                style={styles.beneficiaryCardContent}
                onPress={() => {
                  // Navigate directly to Send screen in Home stack without showing Home first
                  const parent = navigation.getParent();
                  if (parent) {
                    // Reset the Home stack to show Send directly
                    parent.dispatch(
                      CommonActions.reset({
                        index: 0,
                        routes: [
                          {
                            name: 'Home',
                            state: {
                              routes: [
                                { name: 'HomeMain' },
                                {
                                  name: 'Send',
                                  params: {
                                    prefillPhoneNumber: beneficiary.phoneNumber?.toString() || '',
                                    prefillRecipientUid: beneficiary.uid,
                                  },
                                },
                              ],
                              index: 1, // Show Send screen (index 1)
                            },
                          },
                        ],
                      })
                    );
                  } else {
                    // Fallback - simple navigate
                    navigation.navigate('Home', {
                      screen: 'Send',
                      params: {
                        prefillPhoneNumber: beneficiary.phoneNumber?.toString() || '',
                        prefillRecipientUid: beneficiary.uid,
                      },
                    });
                  }
                }}
                activeOpacity={0.7}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {getUserInitials(beneficiary.firstName, beneficiary.lastName)}
                  </Text>
                </View>
                <View style={styles.beneficiaryInfo}>
                  <Text style={styles.beneficiaryName}>
                    {getUserName(beneficiary.firstName, beneficiary.lastName)}
                  </Text>
                  <Text style={styles.beneficiaryPhone}>
                    {formatPhoneNumber(beneficiary.phoneNumber)}
                  </Text>
                  {beneficiary.email && (
                    <Text style={styles.beneficiaryEmail}>{beneficiary.email}</Text>
                  )}
                </View>
                <View style={styles.sendButton}>
                  <Ionicons name="arrow-forward-circle" size={24} color={colors.accent.primary} />
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDeleteBeneficiary(beneficiary)}
                activeOpacity={0.7}
              >
                <Ionicons name="trash-outline" size={20} color={colors.status.error} />
              </TouchableOpacity>
            </View>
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
    paddingBottom: 32,
  },
  scrollContentEmpty: {
    flexGrow: 1,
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
  },
  beneficiaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    justifyContent: 'space-between',
  },
  beneficiaryCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  sendButton: {
    marginLeft: 8,
    padding: 4,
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
    color: colors.background.primary,
  },
  beneficiaryInfo: {
    flex: 1,
  },
  beneficiaryName: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 4,
  },
  beneficiaryPhone: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: 2,
  },
  beneficiaryEmail: {
    fontSize: 12,
    color: colors.text.tertiary,
  },
  deleteButton: {
    padding: 8,
    marginLeft: 12,
  },
});

