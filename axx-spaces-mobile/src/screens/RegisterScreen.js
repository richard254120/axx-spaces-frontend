/**
 * AxxSpace – Register Screen
 * Simple one-step user account creation: name, email, phone, password.
 * No role selection — everyone signs up as a standard member.
 */
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
  Pressable,
  StatusBar,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { COLORS, RADIUS } from '../constants/appTheme';

const LOGO = require('../../assets/images/icon.png');

// ── Password field with show/hide ─────────────────────────────────────────────
const PasswordInput = ({ forwardRef, value, onChangeText, placeholder, returnKeyType = 'next', onSubmit }) => {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.inputRow}>
      <Ionicons name="lock-closed-outline" size={18} color={COLORS.textMuted} style={styles.inputIcon} />
      <TextInput
        ref={forwardRef}
        style={styles.inputField}
        placeholder={placeholder ?? 'Password'}
        placeholderTextColor={COLORS.textDim}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={!visible}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmit}
        autoCorrect={false}
      />
      <Pressable onPress={() => setVisible(v => !v)} hitSlop={10}>
        <Ionicons name={visible ? 'eye-outline' : 'eye-off-outline'} size={20} color={COLORS.textMuted} />
      </Pressable>
    </View>
  );
};

// ── Password strength bar ─────────────────────────────────────────────────────
const StrengthBar = ({ password }) => {
  if (!password) return null;
  let score = 0;
  if (password.length >= 6)        score++;
  if (password.length >= 10)       score++;
  if (/[A-Z]/.test(password))      score++;
  if (/[0-9]/.test(password))      score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const level = score <= 1 ? 1 : score <= 3 ? 2 : 3;
  const color = ['#ef4444', '#f59e0b', '#22c55e'][level - 1];
  const label = ['Weak', 'Fair', 'Strong'][level - 1];

  return (
    <View style={styles.strengthRow}>
      {[1, 2, 3].map(i => (
        <View key={i} style={[styles.strengthBar, { backgroundColor: i <= level ? color : 'rgba(255,255,255,0.1)' }]} />
      ))}
      <Text style={[styles.strengthLabel, { color }]}>{label}</Text>
    </View>
  );
};

// ── Main screen ───────────────────────────────────────────────────────────────
export default function RegisterScreen({ navigation }) {
  const { registerMember } = useAuth();

  const [name, setName]         = useState('');
  const [email, setEmail]       = useState('');
  const [phone, setPhone]       = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [loading, setLoading]   = useState(false);

  const emailRef   = useRef(null);
  const phoneRef   = useRef(null);
  const passRef    = useRef(null);
  const confirmRef = useRef(null);
  const shake      = useRef(new Animated.Value(0)).current;

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shake, { toValue: 10,  duration: 55, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -10, duration: 55, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 7,   duration: 55, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -7,  duration: 55, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0,   duration: 55, useNativeDriver: true }),
    ]).start();
  };

  const handleRegister = async () => {
    // ── Validation ────────────────────────────────────────────────────────────
    if (!name.trim()) {
      triggerShake(); Alert.alert('Required', 'Please enter your full name.'); return;
    }
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!emailOk) {
      triggerShake(); Alert.alert('Invalid email', 'Please enter a valid email address.'); return;
    }
    if (!phone.trim() || phone.trim().replace(/\D/g, '').length < 7) {
      triggerShake(); Alert.alert('Invalid phone', 'Please enter a valid phone number.'); return;
    }
    if (password.length < 6) {
      triggerShake(); Alert.alert('Weak password', 'Password must be at least 6 characters.'); return;
    }
    if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
      triggerShake(); Alert.alert('Weak password', 'Password must contain both letters and numbers.'); return;
    }
    if (password !== confirm) {
      triggerShake(); Alert.alert('No match', 'Passwords do not match.'); return;
    }

    setLoading(true);
    const result = await registerMember({
      name:  name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password,
    });
    setLoading(false);

    if (result.success) {
      // registerMember auto-logs the user in when the server returns a token,
      // so the navigator automatically switches to the app stack.
      // If for some reason auto-login didn't happen, send them to Login.
      if (!result.autoLogin) {
        Alert.alert('Account created!', 'You can now sign in.', [
          { text: 'Sign In', onPress: () => navigation.navigate('Login') },
        ]);
      }
    } else {
      triggerShake();
      Alert.alert('Registration Failed', result.error ?? 'Something went wrong. Please try again.');
    }
  };

  const passwordsMatch = confirm.length > 0 && password === confirm;
  const passwordsMismatch = confirm.length > 0 && password !== confirm;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── Back button ── */}
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={18} color={COLORS.primary} style={{ marginRight: 6 }} />
            <Text style={styles.backLabel}>Sign In</Text>
          </TouchableOpacity>

          {/* ── Brand ── */}
          <View style={styles.hero}>
            <View style={styles.logoWrap}>
              <Image source={LOGO} style={styles.logoImage} resizeMode="contain" />
            </View>
            <Text style={styles.appName}>AxxSpace</Text>
            <Text style={styles.tagline}>Create your free account</Text>
          </View>

          {/* ── Form card ── */}
          <Animated.View style={[styles.card, { transform: [{ translateX: shake }] }]}>
            <Text style={styles.cardTitle}>Let's get you set up</Text>
            <Text style={styles.cardSub}>Fill in the details below — it only takes a minute.</Text>

            {/* Full name */}
            <Text style={styles.label}>Full name</Text>
            <View style={styles.inputRow}>
              <Ionicons name="person-outline" size={18} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                style={styles.inputField}
                placeholder="Jane Doe"
                placeholderTextColor={COLORS.textDim}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
              />
            </View>

            {/* Email */}
            <Text style={styles.label}>Email address</Text>
            <View style={styles.inputRow}>
              <Ionicons name="mail-outline" size={18} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                ref={emailRef}
                style={styles.inputField}
                placeholder="you@example.com"
                placeholderTextColor={COLORS.textDim}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                onSubmitEditing={() => phoneRef.current?.focus()}
              />
            </View>

            {/* Phone */}
            <Text style={styles.label}>Phone number</Text>
            <View style={styles.inputRow}>
              <Ionicons name="call-outline" size={18} color={COLORS.textMuted} style={styles.inputIcon} />
              <TextInput
                ref={phoneRef}
                style={styles.inputField}
                placeholder="+254 700 000 000"
                placeholderTextColor={COLORS.textDim}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                returnKeyType="next"
                onSubmitEditing={() => passRef.current?.focus()}
              />
            </View>

            {/* Password */}
            <Text style={styles.label}>Password</Text>
            <PasswordInput
              forwardRef={passRef}
              value={password}
              onChangeText={setPassword}
              placeholder="Min. 6 chars — letters & numbers"
              returnKeyType="next"
              onSubmit={() => confirmRef.current?.focus()}
            />
            <StrengthBar password={password} />

            {/* Confirm password */}
            <Text style={[styles.label, { marginTop: 14 }]}>Confirm password</Text>
            <PasswordInput
              forwardRef={confirmRef}
              value={confirm}
              onChangeText={setConfirm}
              placeholder="Re-enter your password"
              returnKeyType="done"
              onSubmit={handleRegister}
            />

            {/* Match hint */}
            {passwordsMatch   && <Text style={styles.matchOk}>Passwords match</Text>}
            {passwordsMismatch && <Text style={styles.matchBad}>Passwords do not match</Text>}

            {/* Create Account button */}
            <TouchableOpacity
              style={[styles.btn, { marginTop: 22 }, loading && { opacity: 0.65 }]}
              onPress={handleRegister}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.background} />
              ) : (
                <Text style={styles.btnText}>Create Account</Text>
              )}
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.line} />
              <Text style={styles.dividerText}>already have an account?</Text>
              <View style={styles.line} />
            </View>

            <TouchableOpacity
              style={styles.outlineBtn}
              onPress={() => navigation.navigate('Login')}
              activeOpacity={0.8}
            >
              <Text style={styles.outlineBtnText}>Sign In</Text>
            </TouchableOpacity>
          </Animated.View>

          <Text style={styles.footer}>
            By creating an account you agree to our{' '}
            <Text style={styles.footerLink}>Terms of Service</Text>
            {' '}&amp;{' '}
            <Text style={styles.footerLink}>Privacy Policy</Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 10,
    justifyContent: 'center',
  },

  /* Back */
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  backLabel: {
    fontSize: 15,
    color: COLORS.primary,
    fontWeight: '500',
  },

  /* Hero */
  hero: {
    alignItems: 'center',
    marginBottom: 16,
  },
  logoWrap: {
    width: 56,
    height: 56,
    borderRadius: 15,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  logoImage: {
    width: 46,
    height: 46,
  },
  appName: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: 0.5,
  },
  tagline: {
    marginTop: 2,
    fontSize: 12,
    color: COLORS.textMuted,
  },

  /* Card */
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 2,
  },
  cardSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: 14,
    lineHeight: 17,
  },

  /* Label */
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 5,
  },

  /* Input row */
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  inputIcon: {
    marginRight: 9,
  },
  inputField: {
    flex: 1,
    paddingVertical: 11,
    color: COLORS.text,
    fontSize: 14,
  },

  /* Strength */
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: -10,
    marginBottom: 4,
  },
  strengthBar: {
    flex: 1,
    height: 3,
    borderRadius: 2,
  },
  strengthLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 6,
    minWidth: 44,
  },

  /* Match hints */
  matchOk:  { fontSize: 12, color: '#22c55e', marginTop: -10, marginBottom: 4 },
  matchBad: { fontSize: 12, color: '#ef4444', marginTop: -10, marginBottom: 4 },

  /* Primary button */
  btn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 15,
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  btnText: {
    color: COLORS.background,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },

  /* Divider */
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 14,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  dividerText: {
    marginHorizontal: 10,
    color: COLORS.textDim,
    fontSize: 11,
  },

  /* Outline button */
  outlineBtn: {
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  outlineBtnText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600',
  },

  /* Footer */
  footer: {
    marginTop: 14,
    textAlign: 'center',
    color: COLORS.textDim,
    fontSize: 11,
    lineHeight: 16,
  },
  footerLink: {
    color: COLORS.primary,
  },
});
