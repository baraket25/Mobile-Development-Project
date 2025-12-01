import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, Modal } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors } from '../constants/colors';
import TextField from '../components/TextField';
import { useAuth } from '../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    identityNumber: '',
    dob: new Date(),
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);

  const updateField = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
    setGeneralError('');
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }
    
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }
    
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }
    
    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = 'Phone number is required';
    } else if (!/^\d{8}$/.test(formData.phoneNumber.replace(/\s/g, ''))) {
      newErrors.phoneNumber = 'Phone number must be 8 digits';
    }
    
    if (!formData.identityNumber.trim()) {
      newErrors.identityNumber = 'Identity number is required';
    } else if (!/^\d{8}$/.test(formData.identityNumber)) {
      newErrors.identityNumber = 'Identity number must be exactly 8 digits';
    }
    
    // Validate date of birth (must be in the past and reasonable age)
    const today = new Date();
    const age = today.getFullYear() - formData.dob.getFullYear();
    if (formData.dob >= today) {
      newErrors.dob = 'Date of birth must be in the past';
    } else if (age < 18) {
      newErrors.dob = 'You must be at least 18 years old';
    } else if (age > 120) {
      newErrors.dob = 'Please enter a valid date of birth';
    }
    
    if (!formData.password.trim()) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    
    if (!formData.confirmPassword.trim()) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getFirebaseErrorMessage = (errorCode) => {
    switch (errorCode) {
      case 'auth/email-already-in-use':
        return 'An account with this email already exists';
      case 'auth/invalid-email':
        return 'Invalid email address';
      case 'auth/operation-not-allowed':
        return 'Email/password accounts are not enabled';
      case 'auth/weak-password':
        return 'Password is too weak';
      default:
        return 'Registration failed. Please try again';
    }
  };

  const handleRegister = async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setGeneralError('');

    const result = await register({
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      email: formData.email.trim(),
      phoneNumber: parseInt(formData.phoneNumber.replace(/\s/g, ''), 10),
      identityNumber: formData.identityNumber,
      dob: formData.dob,
      password: formData.password,
    });

    if (!result.success) {
      setGeneralError(getFirebaseErrorMessage(result.error?.code || result.error));
      setLoading(false);
    }
    // If successful, the auth state change will automatically navigate to main app
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const onDateChange = (event, selectedDate) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
      if (event.type === 'set' && selectedDate) {
        updateField('dob', selectedDate);
      }
    } else {
      // iOS - update date but keep modal open until Done is pressed
      if (selectedDate) {
        updateField('dob', selectedDate);
      }
    }
  };

  const handleDatePickerDone = () => {
    setShowDatePicker(false);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      // behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.content}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Sign up to get started</Text>

          <View style={styles.form}>
            {generalError ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{generalError}</Text>
              </View>
            ) : null}

            <TextField
              label="First Name"
              placeholder="Enter your first name"
              value={formData.firstName}
              onChangeText={(value) => updateField('firstName', value)}
              leftIcon="person-outline"
              error={errors.firstName}
              editable={!loading}
              autoCapitalize="words"
            />

            <TextField
              label="Last Name"
              placeholder="Enter your last name"
              value={formData.lastName}
              onChangeText={(value) => updateField('lastName', value)}
              leftIcon="person-outline"
              error={errors.lastName}
              editable={!loading}
              autoCapitalize="words"
            />

            <TextField
              label="Email"
              placeholder="Enter your email"
              value={formData.email}
              onChangeText={(value) => updateField('email', value)}
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon="mail-outline"
              error={errors.email}
              editable={!loading}
            />

            <TextField
              label="Phone Number"
              placeholder="Enter 8-digit phone number"
              value={formData.phoneNumber}
              onChangeText={(value) => {
                // Only allow digits and limit to 8
                const digits = value.replace(/\D/g, '').substring(0, 8);
                updateField('phoneNumber', digits);
              }}
              keyboardType="phone-pad"
              leftIcon="call-outline"
              error={errors.phoneNumber}
              editable={!loading}
            />

            <TextField
              label="Identity Number"
              placeholder="Enter 8-digit identity number"
              value={formData.identityNumber}
              onChangeText={(value) => {
                // Only allow digits and limit to 8
                const digits = value.replace(/\D/g, '').substring(0, 8);
                updateField('identityNumber', digits);
              }}
              keyboardType="number-pad"
              leftIcon="card-outline"
              error={errors.identityNumber}
              editable={!loading}
            />

            <View style={styles.datePickerContainer}>
              <Text style={[styles.datePickerLabel, errors.dob && styles.datePickerLabelError]}>
                Date of Birth
              </Text>
              <TouchableOpacity
                style={[
                  styles.datePickerButton,
                  errors.dob && styles.datePickerButtonError
                ]}
                onPress={() => setShowDatePicker(true)}
                disabled={loading}
              >
                <View style={styles.datePickerContent}>
                  <Ionicons name="calendar-outline" size={20} color={colors.accent.primary} style={styles.datePickerIcon} />
                  <Text style={[styles.datePickerValue, errors.dob && styles.datePickerValueError]}>
                    {formatDate(formData.dob)}
                  </Text>
                </View>
              </TouchableOpacity>
              {errors.dob && <Text style={styles.errorTextSmall}>{errors.dob}</Text>}
            </View>

            {Platform.OS === 'ios' ? (
              <Modal
                visible={showDatePicker}
                transparent={true}
                animationType="slide"
                onRequestClose={handleDatePickerDone}
              >
                <View style={styles.modalOverlay}>
                  <View style={styles.modalContent}>
                    <View style={styles.modalHeader}>
                      <TouchableOpacity onPress={handleDatePickerDone}>
                        <Text style={styles.modalDoneText}>Done</Text>
                      </TouchableOpacity>
                    </View>
                    <DateTimePicker
                      value={formData.dob}
                      mode="date"
                      display="spinner"
                      onChange={onDateChange}
                      maximumDate={new Date()}
                      minimumDate={new Date(1900, 0, 1)}
                      textColor={colors.text.primary}
                    />
                  </View>
                </View>
              </Modal>
            ) : (
              showDatePicker && (
                <DateTimePicker
                  value={formData.dob}
                  mode="date"
                  display="default"
                  onChange={onDateChange}
                  maximumDate={new Date()}
                  minimumDate={new Date(1900, 0, 1)}
                />
              )
            )}

            <TextField
              label="Password"
              placeholder="Enter your password"
              value={formData.password}
              onChangeText={(value) => updateField('password', value)}
              secureTextEntry
              error={errors.password}
              editable={!loading}
            />

            <TextField
              label="Confirm Password"
              placeholder="Confirm your password"
              value={formData.confirmPassword}
              onChangeText={(value) => updateField('confirmPassword', value)}
              secureTextEntry
              error={errors.confirmPassword}
              editable={!loading}
            />

            <TouchableOpacity
              style={[styles.registerButton, loading && styles.registerButtonDisabled]}
              onPress={handleRegister}
              activeOpacity={0.8}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.button.primaryText} />
              ) : (
                <Text style={styles.registerButtonText}>Create Account</Text>
              )}
            </TouchableOpacity>

            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.loginLink}>Login</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.text.primary,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: 32,
  },
  form: {
    width: '100%',
  },
  registerButton: {
    backgroundColor: colors.button.primary,
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  registerButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.button.primaryText,
  },
  registerButtonDisabled: {
    opacity: 0.6,
  },
  errorContainer: {
    backgroundColor: colors.status.error + '20',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorText: {
    color: colors.status.error,
    fontSize: 14,
    textAlign: 'center',
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginText: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  loginLink: {
    fontSize: 14,
    color: colors.accent.primary,
    fontWeight: '600',
  },
  datePickerContainer: {
    marginBottom: 16,
  },
  datePickerLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text.secondary,
    marginBottom: 8,
  },
  datePickerLabelError: {
    color: colors.status.error,
  },
  datePickerButton: {
    backgroundColor: colors.input.background,
    borderWidth: 1,
    borderColor: colors.input.border,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 12,
    minHeight: 50,
  },
  datePickerButtonError: {
    borderColor: colors.status.error,
  },
  datePickerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  datePickerIcon: {
    marginRight: 12,
  },
  datePickerValue: {
    fontSize: 16,
    color: colors.text.primary,
    flex: 1,
  },
  datePickerValueError: {
    color: colors.status.error,
  },
  errorTextSmall: {
    fontSize: 12,
    color: colors.status.error,
    marginTop: 4,
    marginLeft: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.background.primary,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  modalDoneText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.accent.primary,
  },
});

