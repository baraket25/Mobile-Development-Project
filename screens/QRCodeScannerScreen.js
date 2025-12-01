import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';
import { useAuth } from '../context/AuthContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

export default function QRCodeScannerScreen({ navigation }) {
  const { user } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (permission && !permission.granted) {
      requestPermission();
    }
  }, [permission]);

  // Reset scanner when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      setScanned(false);
      setProcessing(false);
    }, [])
  );

  const parseQRCode = (data) => {
    try {
      // Format: "uid-amount-LBP" or "uid-amount-USD"
      const parts = data.split('-');
      
      if (parts.length < 3) {
        return null;
      }

      const uid = parts[0];
      const amount = parseFloat(parts[1]);
      const currency = parts[2].toUpperCase(); // Get the currency (LBP or USD)

      if (!uid || isNaN(amount) || amount <= 0) {
        return null;
      }

      // Validate currency
      if (currency !== 'LBP' && currency !== 'USD') {
        return null;
      }

      return {
        uid,
        amount,
        currency,
      };
    } catch (error) {
      console.error('Error parsing QR code:', error);
      return null;
    }
  };

  const verifyQRCode = async (parsedData) => {
    try {
      // Verify recipient exists
      const recipientDocRef = doc(db, 'Users', parsedData.uid);
      const recipientDocSnap = await getDoc(recipientDocRef);

      if (!recipientDocSnap.exists()) {
        Alert.alert('Error', 'Invalid QR code. Recipient not found.');
        return false;
      }

      // Check if trying to send to yourself
      if (parsedData.uid === user.uid) {
        Alert.alert('Error', 'You cannot send money to yourself.');
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error verifying QR code:', error);
      Alert.alert('Error', 'Failed to verify QR code. Please try again.');
      return false;
    }
  };

  const handleBarCodeScanned = async ({ type, data }) => {
    if (scanned || processing) return;

    setScanned(true);
    setProcessing(true);

    try {
      // Parse QR code
      const parsedData = parseQRCode(data);

      if (!parsedData) {
        Alert.alert('Invalid QR Code', 'The scanned QR code is not in the correct format.');
        setScanned(false);
        setProcessing(false);
        return;
      }

      // Verify QR code
      const isValid = await verifyQRCode(parsedData);

      if (!isValid) {
        setScanned(false);
        setProcessing(false);
        return;
      }

      // Stop scanning when navigating to confirmation
      // Keep scanned and processing true to prevent further scans
      
      // Navigate to confirmation screen
      navigation.navigate('PaymentConfirmation', {
        recipientUid: parsedData.uid,
        amount: parsedData.amount,
        currency: parsedData.currency,
      });
    } catch (error) {
      console.error('Error handling QR code:', error);
      Alert.alert('Error', 'Failed to process QR code. Please try again.');
      setScanned(false);
      setProcessing(false);
    }
  };

  if (!permission) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Ionicons name="camera-outline" size={64} color={colors.text.tertiary} />
        <Text style={styles.permissionText}>Camera permission is required</Text>
        <Text style={styles.permissionSubtext}>Please grant camera access to scan QR codes</Text>
        <TouchableOpacity
          style={styles.permissionButton}
          onPress={requestPermission}
          activeOpacity={0.8}
        >
          <Text style={styles.permissionButtonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        onBarcodeScanned={(scanned || processing) ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ['qr'],
        }}
      >
        <View style={styles.overlay}>
          <View style={styles.scanArea}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>

          <View style={styles.instructionsContainer}>
            <Text style={styles.instructionsText}>
              Position the QR code within the frame
            </Text>
          </View>

          {processing && (
            <View style={styles.processingContainer}>
              <ActivityIndicator size="large" color={colors.accent.primary} />
              <Text style={styles.processingText}>Processing...</Text>
            </View>
          )}
        </View>
      </CameraView>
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
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanArea: {
    width: 250,
    height: 250,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: colors.accent.primary,
    borderWidth: 3,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  instructionsContainer: {
    marginTop: 40,
    paddingHorizontal: 32,
  },
  instructionsText: {
    fontSize: 16,
    color: colors.text.primary,
    textAlign: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  processingContainer: {
    position: 'absolute',
    top: '50%',
    alignItems: 'center',
    gap: 12,
  },
  processingText: {
    fontSize: 16,
    color: colors.text.primary,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  permissionText: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text.primary,
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  permissionSubtext: {
    fontSize: 14,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: 24,
    paddingHorizontal: 32,
  },
  permissionButton: {
    backgroundColor: colors.button.primary,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 8,
  },
  permissionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.button.primaryText,
  },
});

