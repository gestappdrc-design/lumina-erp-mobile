import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { User } from '../types';
import { colors, spacing, borderRadius, fontSize, commonStyles } from '../styles';
import authService from '../services/authService';

interface ChangePasswordScreenProps {
  user: User;
  onPasswordChanged: () => void;
  onLogout: () => void;
}

// ── Mêmes règles de validation que le backend ────────────────────────
interface PasswordRule {
  label: string;
  test: (pw: string) => boolean;
}

const PASSWORD_RULES: PasswordRule[] = [
  { label: 'Minimum 8 caractères', test: pw => pw.length >= 8 },
  { label: 'Au moins 1 majuscule (A-Z)', test: pw => /[A-Z]/.test(pw) },
  { label: 'Au moins 1 minuscule (a-z)', test: pw => /[a-z]/.test(pw) },
  { label: 'Au moins 1 chiffre (0-9)', test: pw => /[0-9]/.test(pw) },
  { label: 'Au moins 1 caractère spécial (!@#$…)', test: pw => /[!@#$%^&*(),.?":{}|<>]/.test(pw) },
];

const ChangePasswordScreen: React.FC<ChangePasswordScreenProps> = ({
  user,
  onPasswordChanged,
  onLogout,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // ── Validation ──────────────────────────────────────────────────
  const rulesStatus = PASSWORD_RULES.map(r => ({
    ...r,
    passed: r.test(newPassword),
  }));
  const allRulesPassed = rulesStatus.every(r => r.passed);
  const passwordsMatch = newPassword === confirmPassword && confirmPassword.length > 0;
  const canSubmit = currentPassword.length > 0 && allRulesPassed && passwordsMatch && !loading;

  const handleSubmit = async () => {
    if (!canSubmit) return;

    setLoading(true);
    setError('');

    try {
      await authService.changePassword(currentPassword, newPassword);
      // Mot de passe changé avec succès → continuer vers le dashboard
      onPasswordChanged();
    } catch (err: any) {
      const status = err?.response?.status;
      const msg = err?.response?.data?.message || err?.message || '';
      if (status === 401) {
        setError('Mot de passe actuel incorrect.');
      } else if (status === 400) {
        setError(msg || 'Le nouveau mot de passe ne respecte pas les critères.');
      } else if (status === 404) {
        setError('Utilisateur non trouvé. Veuillez vous reconnecter.');
      } else {
        setError(msg || 'Erreur serveur. Veuillez réessayer.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.headerSection}>
            <Image
              source={require('../assets/icon.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={styles.title}>Changement de mot de passe</Text>
            <Text style={styles.subtitle}>
              Pour des raisons de sécurité, vous devez changer votre mot de passe avant de continuer.
            </Text>
          </View>

          {/* User info */}
          <View style={styles.userCard}>
            <View style={styles.userAvatar}>
              <Text style={styles.userAvatarText}>
                {(user.name || '?').charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.userNameText}>{user.name}</Text>
              <Text style={styles.userEmailText}>{user.email}</Text>
            </View>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            {/* Current password */}
            <Text style={styles.inputLabel}>Mot de passe actuel</Text>
            <View style={styles.passwordInputRow}>
              <TextInput
                style={styles.passwordInput}
                value={currentPassword}
                onChangeText={(t) => { setCurrentPassword(t); setError(''); }}
                secureTextEntry={!showCurrentPw}
                placeholder="Entrez votre mot de passe actuel"
                placeholderTextColor={colors.slate400}
                autoCapitalize="none"
                autoComplete="password"
              />
              <TouchableOpacity onPress={() => setShowCurrentPw(!showCurrentPw)} style={styles.eyeBtn}>
                <Text style={styles.eyeIcon}>{showCurrentPw ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>

            {/* New password */}
            <Text style={[styles.inputLabel, { marginTop: spacing.xl }]}>Nouveau mot de passe</Text>
            <View style={styles.passwordInputRow}>
              <TextInput
                style={styles.passwordInput}
                value={newPassword}
                onChangeText={(t) => { setNewPassword(t); setError(''); }}
                secureTextEntry={!showNewPw}
                placeholder="Entrez le nouveau mot de passe"
                placeholderTextColor={colors.slate400}
                autoCapitalize="none"
                autoComplete="password-new"
              />
              <TouchableOpacity onPress={() => setShowNewPw(!showNewPw)} style={styles.eyeBtn}>
                <Text style={styles.eyeIcon}>{showNewPw ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>

            {/* Password rules checklist */}
            {newPassword.length > 0 && (
              <View style={styles.rulesContainer}>
                {rulesStatus.map((rule, idx) => (
                  <View key={idx} style={styles.ruleRow}>
                    <Text style={[styles.ruleIcon, rule.passed && styles.ruleIconPassed]}>
                      {rule.passed ? '✓' : '✗'}
                    </Text>
                    <Text style={[styles.ruleText, rule.passed && styles.ruleTextPassed]}>
                      {rule.label}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {/* Confirm password */}
            <Text style={[styles.inputLabel, { marginTop: spacing.xl }]}>Confirmer le nouveau mot de passe</Text>
            <View style={styles.passwordInputRow}>
              <TextInput
                style={styles.passwordInput}
                value={confirmPassword}
                onChangeText={(t) => { setConfirmPassword(t); setError(''); }}
                secureTextEntry={!showConfirmPw}
                placeholder="Confirmez le nouveau mot de passe"
                placeholderTextColor={colors.slate400}
                autoCapitalize="none"
                autoComplete="password-new"
              />
              <TouchableOpacity onPress={() => setShowConfirmPw(!showConfirmPw)} style={styles.eyeBtn}>
                <Text style={styles.eyeIcon}>{showConfirmPw ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>
            {confirmPassword.length > 0 && !passwordsMatch && (
              <Text style={styles.mismatchText}>Les mots de passe ne correspondent pas</Text>
            )}

            {/* Error */}
            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>⚠️  {error}</Text>
              </View>
            ) : null}

            {/* Submit */}
            <TouchableOpacity
              style={[styles.submitBtn, !canSubmit && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={!canSubmit}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <Text style={styles.submitBtnText}>Confirmer le changement</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Logout option */}
          <TouchableOpacity style={styles.logoutLink} onPress={onLogout} activeOpacity={0.7}>
            <Text style={styles.logoutLinkText}>Se déconnecter</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.white,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  // ── Header ─────────────────────────────────────
  headerSection: {
    alignItems: 'center',
    marginTop: spacing.xxxl,
    marginBottom: spacing.xl,
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: fontSize.xxl,
    fontWeight: '700',
    color: colors.slate900,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: fontSize.sm,
    color: colors.slate500,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: spacing.lg,
  },

  // ── User card ──────────────────────────────────
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.blue50,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.primary,
    borderLeftWidth: 4,
  },
  userAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.lg,
  },
  userAvatarText: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.white,
  },
  userInfo: {
    flex: 1,
  },
  userNameText: {
    fontSize: fontSize.base,
    fontWeight: '700',
    color: colors.slate900,
  },
  userEmailText: {
    fontSize: fontSize.xs,
    color: colors.slate500,
    marginTop: 2,
  },

  // ── Form card ──────────────────────────────────
  formCard: {
    backgroundColor: colors.white,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.slate200,
    ...commonStyles.shadow,
  },
  inputLabel: {
    fontSize: fontSize.sm,
    fontWeight: '600',
    color: colors.slate700,
    marginBottom: spacing.sm,
  },
  passwordInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.slate50,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: fontSize.base,
    color: colors.slate900,
  },
  eyeBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  eyeIcon: {
    fontSize: fontSize.lg,
  },

  // ── Rules checklist ────────────────────────────
  rulesContainer: {
    marginTop: spacing.md,
    backgroundColor: colors.slate50,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  ruleIcon: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    color: colors.danger,
    width: 18,
    textAlign: 'center',
  },
  ruleIconPassed: {
    color: colors.success,
  },
  ruleText: {
    fontSize: fontSize.xs,
    color: colors.slate500,
  },
  ruleTextPassed: {
    color: colors.success,
  },

  // ── Mismatch / Error ──────────────────────────
  mismatchText: {
    fontSize: fontSize.xs,
    color: colors.danger,
    marginTop: spacing.xs,
    marginLeft: spacing.xs,
  },
  errorBanner: {
    backgroundColor: colors.red50,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginTop: spacing.lg,
    borderLeftWidth: 3,
    borderLeftColor: colors.danger,
  },
  errorBannerText: {
    fontSize: fontSize.sm,
    color: colors.red700,
    fontWeight: '600',
  },

  // ── Submit ─────────────────────────────────────
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.xxl,
  },
  submitBtnDisabled: {
    backgroundColor: colors.slate300,
  },
  submitBtnText: {
    fontSize: fontSize.base,
    fontWeight: '700',
    color: colors.white,
  },

  // ── Logout link ────────────────────────────────
  logoutLink: {
    alignItems: 'center',
    marginTop: spacing.xl,
    padding: spacing.md,
  },
  logoutLinkText: {
    fontSize: fontSize.sm,
    color: colors.slate400,
    fontWeight: '600',
  },
});

export default ChangePasswordScreen;
