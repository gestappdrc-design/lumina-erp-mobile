import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { User, AppScreen, ROLE_LABELS } from '../types';
import { colors, spacing, borderRadius, fontSize, commonStyles } from '../styles';

interface SettingsScreenProps {
  user: User | null;
  onAction: (screen: AppScreen) => void;
  onLogout: () => void;
}

const SettingsScreen: React.FC<SettingsScreenProps> = ({ user, onAction, onLogout }) => {
  if (!user) {
    return null;
  }

  const roleDisplay = user.roleLabel || ROLE_LABELS[user.role] || user.role || 'Utilisateur';
  const companyDisplay = user.companyName || '';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Paramètres</Text>
          
          {/* User Profile Card */}
          <View style={styles.profileCard}>
            <View style={styles.avatarContainer}>
              {user.avatar ? (
                <Image source={{ uri: user.avatar }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarText}>
                    {user.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.userName}>{user.name}</Text>
              <Text style={styles.userEmail}>{user.email}</Text>
              <View style={styles.badgeRow}>
                <View style={styles.roleBadge}>
                  <Text style={styles.roleText}>{roleDisplay}</Text>
                </View>
                {companyDisplay ? (
                  <View style={styles.companyBadge}>
                    <Text style={styles.companyBadgeText}>🏢 {companyDisplay}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Logout Button */}
          <View style={styles.section}>
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={onLogout}
              activeOpacity={0.8}
            >
              <Text style={styles.logoutButtonText}>Se déconnecter</Text>
            </TouchableOpacity>
            
            {/* App Info */}
            <View style={styles.appInfo}>
              <View style={styles.appLogoContainer}>
                <Image
                  source={require('../assets/icon.png')}
                  style={styles.appLogo}
                  resizeMode="contain"
                />
                <Text style={styles.appName}>Lumina ERP</Text>
              </View>
              <Text style={styles.appVersion}>Version 2.4.1 (Stable)</Text>
            </View>
          </View>
        </ScrollView>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <TouchableOpacity
            style={styles.navButton}
            onPress={() => onAction('DASHBOARD')}
            activeOpacity={0.7}
          >
            <Text style={styles.navIcon}>🏠</Text>
            <Text style={styles.navLabel}>Home</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.navButton}
            onPress={() => onAction('EXPENSES_LIST')}
            activeOpacity={0.7}
          >
            <Text style={styles.navIcon}>💰</Text>
            <Text style={styles.navLabel}>Dépenses</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navButton}
            onPress={() => onAction('HISTORY')}
            activeOpacity={0.7}
          >
            <Text style={styles.navIcon}>🕐</Text>
            <Text style={styles.navLabel}>History</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.navButton}
            onPress={() => onAction('SETTINGS')}
            activeOpacity={0.7}
          >
            <Text style={[styles.navIcon, styles.navIconActive]}>👤</Text>
            <Text style={[styles.navLabel, styles.navLabelActive]}>Settings</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.white,
  },
  container: {
    flex: 1,
    backgroundColor: colors.slate50,
  },
  header: {
    backgroundColor: colors.white,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate100,
  },
  title: {
    fontSize: fontSize.xxxl,
    fontWeight: '700',
    color: colors.slate900,
    marginBottom: spacing.xl,
  },
  profileCard: {
    flexDirection: 'row',
    backgroundColor: colors.slate50,
    padding: spacing.lg,
    borderRadius: borderRadius.xxl,
    borderWidth: 1,
    borderColor: colors.slate100,
  },
  avatarContainer: {
    marginRight: spacing.lg,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.white,
  },
  avatarPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
  avatarText: {
    fontSize: fontSize.xxxl,
    fontWeight: '700',
    color: colors.white,
  },
  profileInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  userName: {
    fontSize: fontSize.lg,
    fontWeight: '700',
    color: colors.slate900,
  },
  userEmail: {
    fontSize: fontSize.xs,
    color: colors.slate500,
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    backgroundColor: colors.blue50,
    borderRadius: borderRadius.xs,
  },
  roleText: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
  },
  companyBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    backgroundColor: colors.slate100,
    borderRadius: borderRadius.xs,
  },
  companyBadgeText: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    color: colors.slate600,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
  },
  section: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  logoutButton: {
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.red50,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    ...commonStyles.shadow,
  },
  logoutButtonText: {
    fontSize: fontSize.base,
    fontWeight: '700',
    color: colors.danger,
  },
  appInfo: {
    alignItems: 'center',
    marginTop: spacing.xxxl,
  },
  appLogoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
    opacity: 0.5,
  },
  appLogo: {
    width: 20,
    height: 20,
    borderRadius: 4,
    marginRight: spacing.xs,
  },
  appName: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.slate900,
  },
  appVersion: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.slate400,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  bottomNav: {
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.slate100,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.md,
    paddingBottom: spacing.lg,
  },
  navButton: {
    alignItems: 'center',
    padding: spacing.sm,
  },
  navIcon: {
    fontSize: fontSize.xxxl,
    marginBottom: spacing.xs,
    opacity: 0.5,
  },
  navIconActive: {
    opacity: 1,
  },
  navLabel: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.slate400,
  },
  navLabelActive: {
    color: colors.primary,
  },
});

export default SettingsScreen;
