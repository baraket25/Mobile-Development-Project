import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
  Platform,
} from 'react-native';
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

  const [isScanning, setIsScanning] = useState(false);
  const [isShowingError, setIsShowingError] = useState(false);
  const [isFocused, setIsFocused] = useState(true);

  // This ref is the *real* gate that avoids multiple scans firing at once
  const scanLockRef = useRef(false);

  const openAppSettings = () => {
    if (Platform.OS === 'ios') {
      Linking.openURL('app-settings:');
    } else {
      Linking.openSettings();
    }
  };

  const handlePermissionRequest = async () => {
    if (permission && !permission.granted) {
      const result = await requestPermission();
      // If permission is still denied after request, open settings
      if (!result.granted) {
        Alert.alert(
          'Camera Permission Required',
          'Please enable camera access in your device settings to scan QR codes.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: openAppSettings },
          ]
        );
      }
    }
  };

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission();
    }
  }, [permission]);

  // Reset scanner when screen comes into focus / when leaving
  useFocusEffect(
    useCallback(() => {
      // Screen is focused - enable scanning
      setIsFocused(true);
      setIsScanning(false);
      setIsShowingError(false);
      scanLockRef.current = false;

      return () => {
        // Cleanup when leaving the screen - stop scanning
        setIsFocused(false);
        setIsScanning(false);
        setIsShowingError(false);
        scanLockRef.current = false;
      };
    }, [])
  );

  const parseQRCode = useCallback((data) => {
    try {
      // Format: "uid-amount-LBP" or "uid-amount-USD"
      const parts = data.split('-');

      if (parts.length < 3) {
        return null;
      }

      const uid = parts[0];
      const amount = parseFloat(parts[1]);
      const currency = parts[2].toUpperCase(); // LBP or USD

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
  }, []);

  const showError = useCallback((message) => {
    setIsShowingError(true);

    Alert.alert(
      'Error',
      message,
      [
        {
          text: 'OK',
          onPress: () => {
            setIsShowingError(false);
            setIsScanning(false);
            // Re-enable scanning after user closes the alert
            scanLockRef.current = false;
          },
        },
      ],
      {
        cancelable: false,
      }
    );
  }, []);

  const handleBarCodeScanned = useCallback(
    async ({ type, data }) => {
      // Don't scan if screen is not focused
      if (!isFocused) {
        return;
      }

      // Hard gate: if we already handled a scan, ignore everything else
      if (scanLockRef.current) {
        return;
      }

      // Lock immediately – this is synchronous and works on iOS
      scanLockRef.current = true;
      setIsScanning(true);

      try {
        // Parse QR code
        const parsedData = parseQRCode(data);
        if (!parsedData) {
          showError('The scanned QR code is not in the correct format.');
          return;
        }

        // Check if trying to send to yourself
        if (parsedData.uid === user?.uid) {
          showError('You cannot send money to yourself.');
          return;
        }

        // Verify recipient exists
        const recipientDocRef = doc(db, 'Users', parsedData.uid);
        const recipientDocSnap = await getDoc(recipientDocRef);

        if (!recipientDocSnap.exists()) {
          showError('Invalid QR code. Recipient not found.');
          return;
        }

        // All checks passed - navigate to reason selection screen
        setIsScanning(false);
        // Keep the lock true while we navigate; when the user comes back,
        // useFocusEffect will reset the lock.
        navigation.navigate('QRReason', {
          recipientUid: parsedData.uid,
          amount: parsedData.amount,
          currency: parsedData.currency,
        });
      } catch (error) {
        console.error('Error handling QR code:', error);
        showError('Failed to process QR code. Please try again.');
      }
    },
    [parseQRCode, showError, user?.uid, navigation, isFocused]
  );

  if (!permission) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color={colors.accent.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    const canAskAgain = permission.canAskAgain !== false;
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Ionicons name="camera-outline" size={64} color={colors.text.tertiary} />
        <Text style={styles.permissionText}>Camera permission is required</Text>
        <Text style={styles.permissionSubtext}>
          {canAskAgain 
            ? 'Please grant camera access to scan QR codes'
            : 'Camera access is denied. Please enable it in your device settings.'}
        </Text>
        <TouchableOpacity
          style={styles.permissionButton}
          onPress={canAskAgain ? handlePermissionRequest : openAppSettings}
          activeOpacity={0.8}
        >
          <Text style={styles.permissionButtonText}>
            {canAskAgain ? 'Grant Permission' : 'Open Settings'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {isFocused ? (
        <CameraView
          style={styles.camera}
          facing="back"
          onBarcodeScanned={handleBarCodeScanned}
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

            {isScanning && (
              <View style={styles.processingContainer}>
                <ActivityIndicator size="large" color={colors.accent.primary} />
                <Text style={styles.processingText}>Processing...</Text>
              </View>
            )}
          </View>
        </CameraView>
      ) : (
        <View style={[styles.container, styles.centerContent]}>
          <Ionicons name="camera-outline" size={64} color={colors.text.tertiary} />
          <Text style={styles.permissionText}>Camera paused</Text>
          <Text style={styles.permissionSubtext}>
            Return to this screen to resume scanning
          </Text>
        </View>
      )}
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