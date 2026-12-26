/**
 * Unified Design System for Farmer App
 * Clean, Modern, Production-Ready UI Components
 */

import React, { type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextStyle,
  View,
} from "react-native";

// ============================================================================
// COLOR PALETTE
// ============================================================================
export const colors = {
  // Primary
  primary: "#10B981", // Emerald Green
  primaryLight: "#D1FAE5",
  primaryDark: "#047857",
  
  // Secondary
  secondary: "#3B82F6", // Blue
  secondaryLight: "#DBEAFE",
  
  // Status
  success: "#10B981",
  warning: "#F59E0B",
  danger: "#EF4444",
  info: "#3B82F6",
  
  // Neutral
  white: "#FFFFFF",
  surface: "#F8FAFC",
  surfaceLight: "#F1F5F9",
  border: "#E2E8F0",
  
  // Text
  textPrimary: "#1F2937",
  textSecondary: "#6B7280",
  textMuted: "#9CA3AF",
  textInverse: "#FFFFFF",
  
  // Background
  background: "#F8FAFC",
};

// ============================================================================
// TYPOGRAPHY
// ============================================================================
export const typography: Record<string, TextStyle> = {
  heading1: {
    fontSize: 32,
    fontWeight: "800",
    lineHeight: 40,
    color: colors.textPrimary,
  },
  heading2: {
    fontSize: 28,
    fontWeight: "800",
    lineHeight: 36,
    color: colors.textPrimary,
  },
  heading3: {
    fontSize: 24,
    fontWeight: "700",
    lineHeight: 32,
    color: colors.textPrimary,
  },
  heading4: {
    fontSize: 20,
    fontWeight: "700",
    lineHeight: 28,
    color: colors.textPrimary,
  },
  bodyLarge: {
    fontSize: 16,
    fontWeight: "500",
    lineHeight: 24,
    color: colors.textPrimary,
  },
  body: {
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
    color: colors.textPrimary,
  },
  bodySmall: {
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 16,
    color: colors.textSecondary,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
    color: colors.textSecondary,
  },
  caption: {
    fontSize: 11,
    fontWeight: "600",
    lineHeight: 14,
    color: colors.textMuted,
  },
};

// ============================================================================
// SPACING
// ============================================================================
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

// ============================================================================
// SCREEN CONTAINER
// ============================================================================
export function ScreenContainer({ children }: { children: ReactNode }): React.ReactElement {
  return (
    <ScrollView
      style={styles.screenContainer}
      contentContainerStyle={styles.screenContent}
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
    >
      {children}
    </ScrollView>
  );
}

// ============================================================================
// HERO SECTION
// ============================================================================
interface HeroSectionProps {
  greeting: string;
  subtitle?: string;
  userName?: string;
}

export function HeroSection({ greeting, subtitle, userName }: HeroSectionProps): React.ReactElement {
  return (
    <View style={styles.heroSection}>
      <View style={styles.heroContent}>
        <Text style={styles.greeting}>{greeting}</Text>
        {subtitle && <Text style={styles.heroSubtitle}>{subtitle}</Text>}
      </View>
      {userName && (
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{userName.charAt(0).toUpperCase()}</Text>
        </View>
      )}
    </View>
  );
}

// ============================================================================
// STAT CARD
// ============================================================================
export interface StatCardProps {
  title: string;
  value: string;
  icon: string;
  color?: string;
  onPress?: () => void;
}

export function StatCard({
  title,
  value,
  icon,
  color = colors.primary,
  onPress,
}: StatCardProps): React.ReactElement {
  const content = (
    <View style={styles.statCard}>
      <View style={[styles.iconBox, { backgroundColor: `${color}15` }]}>
        <Text style={styles.iconText}>{icon}</Text>
      </View>
      <Text style={styles.statTitle}>{title}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );

  if (onPress) {
    return <Pressable onPress={onPress}>{content}</Pressable>;
  }

  return content;
}

// ============================================================================
// STAT CARDS GRID
// ============================================================================
export function StatCardsGrid({
  cards,
}: {
  cards: StatCardProps[];
}): React.ReactElement {
  return (
    <View style={styles.statsGrid}>
      {cards.map((card, index) => (
        <StatCard key={index} {...card} />
      ))}
    </View>
  );
}

// ============================================================================
// FEATURE BANNER
// ============================================================================
interface FeatureBannerProps {
  smallText: string;
  title: string;
  subtitle?: string;
  badge?: string;
  illustration?: string;
  onPress: () => void;
  actionText?: string;
  color?: string;
}

export function FeatureBanner({
  smallText,
  title,
  subtitle,
  badge,
  illustration,
  onPress,
  actionText = "Learn More →",
  color = colors.primary,
}: FeatureBannerProps): React.ReactElement {
  return (
    <Pressable onPress={onPress} style={[styles.featureBanner, { backgroundColor: color }]}>
      <View style={styles.bannerContent}>
        <Text style={styles.bannerSmallText}>{smallText}</Text>
        <Text style={styles.bannerTitle}>{title}</Text>
        {subtitle && <Text style={styles.bannerSubtitle}>{subtitle}</Text>}
        {badge && <Text style={styles.bannerBadge}>{badge}</Text>}
        <View style={styles.bannerButton}>
          <Text style={styles.bannerButtonText}>{actionText}</Text>
        </View>
      </View>
      {illustration && (
        <View style={styles.bannerIllustration}>
          <Text style={styles.illustrationEmoji}>{illustration}</Text>
        </View>
      )}
    </Pressable>
  );
}

// ============================================================================
// BUTTON VARIANTS
// ============================================================================
interface ButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: string;
}

export function PrimaryButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  icon,
}: ButtonProps): React.ReactElement {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.primaryButton, disabled && styles.buttonDisabled]}
    >
      {loading ? (
        <ActivityIndicator color={colors.white} />
      ) : (
        <View style={styles.buttonContent}>
          {icon && <Text style={styles.buttonIcon}>{icon}</Text>}
          <Text style={styles.primaryButtonText}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  icon,
}: ButtonProps): React.ReactElement {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.secondaryButton, disabled && styles.buttonDisabled]}
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <View style={styles.buttonContent}>
          {icon && <Text style={styles.buttonIcon}>{icon}</Text>}
          <Text style={styles.secondaryButtonText}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function DangerButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  icon,
}: ButtonProps): React.ReactElement {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.dangerButton, disabled && styles.buttonDisabled]}
    >
      {loading ? (
        <ActivityIndicator color={colors.white} />
      ) : (
        <View style={styles.buttonContent}>
          {icon && <Text style={styles.buttonIcon}>{icon}</Text>}
          <Text style={styles.dangerButtonText}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function GhostButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  icon,
}: ButtonProps): React.ReactElement {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.ghostButton, disabled && styles.buttonDisabled]}
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <View style={styles.buttonContent}>
          {icon && <Text style={styles.buttonIcon}>{icon}</Text>}
          <Text style={styles.ghostButtonText}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

// ============================================================================
// MENU ITEM / CARD
// ============================================================================
interface MenuItemProps {
  label: string;
  icon: string;
  onPress: () => void;
  badge?: string;
  subtitle?: string;
}

export function MenuItem({
  label,
  icon,
  onPress,
  badge,
  subtitle,
}: MenuItemProps): React.ReactElement {
  return (
    <Pressable onPress={onPress} style={styles.menuItem}>
      <View style={styles.menuHeader}>
        <Text style={styles.menuIcon}>{icon}</Text>
        {badge && <Text style={styles.menuBadge}>{badge}</Text>}
      </View>
      <Text style={styles.menuLabel}>{label}</Text>
      {subtitle && <Text style={styles.menuSubtitle}>{subtitle}</Text>}
    </Pressable>
  );
}

// ============================================================================
// MENU GRID
// ============================================================================
export function MenuGrid({
  title,
  items,
}: {
  title?: string;
  items: MenuItemProps[];
}): React.ReactElement {
  return (
    <View style={styles.menuSection}>
      {title && <Text style={styles.menuTitle}>{title}</Text>}
      <View style={styles.menuGrid}>
        {items.map((item, index) => (
          <MenuItem key={index} {...item} />
        ))}
      </View>
    </View>
  );
}

// ============================================================================
// CARD
// ============================================================================
interface CardProps {
  children: ReactNode;
  onPress?: () => void;
  padding?: number;
}

export function Card({ children, onPress, padding = spacing.lg }: CardProps): React.ReactElement {
  const content = <View style={[styles.card, { padding }]}>{children}</View>;

  if (onPress) {
    return <Pressable onPress={onPress}>{content}</Pressable>;
  }

  return content;
}

// ============================================================================
// INPUT FIELD
// ============================================================================
interface InputFieldProps {
  label: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  keyboardType?: "default" | "email-address" | "numeric" | "phone-pad";
  secureTextEntry?: boolean;
  icon?: string;
  error?: string;
}

export function InputField({
  label,
  placeholder,
  value,
  onChangeText,
  keyboardType = "default",
  secureTextEntry = false,
  icon,
  error,
}: InputFieldProps): React.ReactElement {
  return (
    <View style={styles.inputWrapper}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={[styles.inputContainer, Boolean(error) && styles.inputError]}>
        {icon && <Text style={styles.inputIcon}>{icon}</Text>}
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry}
        />
      </View>
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

// ============================================================================
// DIVIDER
// ============================================================================
export function Divider({ margin = spacing.lg }: { margin?: number }): React.ReactElement {
  return <View style={[styles.divider, { marginVertical: margin }]} />;
}

// ============================================================================
// SECTION HEADER
// ============================================================================
export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: () => void;
}): React.ReactElement {
  return (
    <Pressable onPress={action} disabled={!action} style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
      </View>
      {action && <Text style={styles.sectionAction}>→</Text>}
    </Pressable>
  );
}

// ============================================================================
// EMPTY STATE
// ============================================================================
export function EmptyState({
  icon,
  title,
  message,
  action,
  actionLabel,
}: {
  icon: string;
  title: string;
  message: string;
  action?: () => void;
  actionLabel?: string;
}): React.ReactElement {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyStateIcon}>{icon}</Text>
      <Text style={styles.emptyStateTitle}>{title}</Text>
      <Text style={styles.emptyStateMessage}>{message}</Text>
      {action && actionLabel && <PrimaryButton label={actionLabel} onPress={action} />}
    </View>
  );
}

// ============================================================================
// STYLES
// ============================================================================
const styles = StyleSheet.create({
  // Screen
  screenContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screenContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
  },

  // Hero
  heroSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xxl,
    paddingRight: spacing.sm,
  },
  heroContent: {
    flex: 1,
  },
  greeting: {
    ...typography.heading1,
    marginBottom: spacing.xs,
  },
  heroSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: colors.primaryLight,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.white,
  },

  // Stats
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  statCard: {
    width: "48%",
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: spacing.lg,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  iconText: {
    fontSize: 24,
  },
  statTitle: {
    ...typography.bodySmall,
    marginBottom: spacing.xs,
  },
  statValue: {
    ...typography.heading4,
  },

  // Feature Banner
  featureBanner: {
    borderRadius: 16,
    padding: spacing.xl,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.xxl,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  bannerContent: {
    flex: 1,
  },
  bannerSmallText: {
    ...typography.label,
    color: "rgba(255, 255, 255, 0.7)",
    marginBottom: spacing.xs,
  },
  bannerTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.white,
    lineHeight: 28,
    marginBottom: spacing.md,
  },
  bannerSubtitle: {
    ...typography.body,
    color: "rgba(255, 255, 255, 0.8)",
    marginBottom: spacing.md,
  },
  bannerBadge: {
    fontSize: 18,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.6)",
    marginBottom: spacing.lg,
  },
  bannerButton: {
    backgroundColor: colors.white,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  bannerButtonText: {
    ...typography.body,
    fontWeight: "700",
    color: colors.primary,
  },
  bannerIllustration: {
    marginLeft: spacing.lg,
  },
  illustrationEmoji: {
    fontSize: 48,
  },

  // Menu
  menuSection: {
    marginBottom: spacing.xxl,
  },
  menuTitle: {
    ...typography.heading4,
    marginBottom: spacing.lg,
  },
  menuGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  menuItem: {
    width: "31%",
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: spacing.md,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  menuHeader: {
    position: "relative",
    marginBottom: spacing.sm,
  },
  menuIcon: {
    fontSize: 28,
    textAlign: "center",
  },
  menuBadge: {
    position: "absolute",
    top: -8,
    right: -8,
    backgroundColor: colors.danger,
    color: colors.white,
    borderRadius: 12,
    width: 24,
    height: 24,
    textAlign: "center",
    lineHeight: 24,
    fontSize: 12,
    fontWeight: "700",
  },
  menuLabel: {
    ...typography.caption,
    textAlign: "center",
    lineHeight: 14,
    marginBottom: spacing.xs,
  },
  menuSubtitle: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: "center",
  },

  // Card
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    marginBottom: spacing.lg,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },

  // Buttons
  primaryButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    alignItems: "center",
    marginVertical: spacing.xs,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  secondaryButton: {
    backgroundColor: colors.primaryLight,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    alignItems: "center",
    marginVertical: spacing.xs,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  dangerButton: {
    backgroundColor: colors.danger,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    alignItems: "center",
    marginVertical: spacing.xs,
  },
  ghostButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 12,
    alignItems: "center",
    marginVertical: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  buttonIcon: {
    fontSize: 16,
  },
  primaryButtonText: {
    ...typography.body,
    fontWeight: "700",
    color: colors.white,
  },
  secondaryButtonText: {
    ...typography.body,
    fontWeight: "700",
    color: colors.primary,
  },
  dangerButtonText: {
    ...typography.body,
    fontWeight: "700",
    color: colors.white,
  },
  ghostButtonText: {
    ...typography.body,
    fontWeight: "700",
    color: colors.textPrimary,
  },

  // Input
  inputWrapper: {
    marginVertical: spacing.md,
  },
  inputLabel: {
    ...typography.label,
    marginBottom: spacing.xs,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  inputIcon: {
    fontSize: 18,
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    padding: 0,
  },
  inputError: {
    borderColor: colors.danger,
    backgroundColor: `${colors.danger}05`,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
    marginTop: spacing.xs,
  },

  // Divider
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  // Section Header
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  sectionTitle: {
    ...typography.heading4,
  },
  sectionSubtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  sectionAction: {
    ...typography.heading3,
    color: colors.primary,
  },

  // Empty State
  emptyState: {
    alignItems: "center",
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.lg,
  },
  emptyStateIcon: {
    fontSize: 64,
    marginBottom: spacing.lg,
  },
  emptyStateTitle: {
    ...typography.heading3,
    marginBottom: spacing.sm,
  },
  emptyStateMessage: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: spacing.xl,
    lineHeight: 22,
  },
});
