import React from "react";
import { StyleSheet, Text, View, Pressable, type ViewStyle } from "react-native";
import { colors } from "../../theme/colors";

interface Tab {
  id: string;
  label: string;
  icon?: string;
}

interface TabBarProps {
  tabs: Tab[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  variant?: "default" | "pills";
  style?: ViewStyle;
}

export function TabBar({
  tabs,
  activeTab,
  onTabChange,
  variant = "default",
  style,
}: TabBarProps): React.ReactElement {
  const isDefaultVariant = variant === "default";

  return (
    <View style={[styles.container, style]}>
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        const tabStyle = isDefaultVariant
          ? isActive
            ? styles.activeTab
            : styles.inactiveTab
          : isActive
            ? styles.activePill
            : styles.inactivePill;

        return (
          <Pressable
            key={tab.id}
            onPress={() => onTabChange(tab.id)}
            style={[styles.tab, tabStyle]}
          >
            {tab.icon && <Text style={styles.icon}>{tab.icon}</Text>}
            <Text
              style={[
                styles.label,
                isActive
                  ? isDefaultVariant
                    ? styles.activeLabel
                    : styles.activePillLabel
                  : styles.inactiveLabel,
              ]}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.white,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
  },
  inactiveTab: {
    borderBottomWidth: 0,
  },
  activePill: {
    backgroundColor: colors.primary,
    marginHorizontal: 4,
    borderRadius: 20,
  },
  inactivePill: {
    backgroundColor: colors.surface,
    marginHorizontal: 4,
    borderRadius: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
  activeLabel: {
    color: colors.primary,
  },
  activePillLabel: {
    color: colors.white,
  },
  inactiveLabel: {
    color: colors.textSecondary,
  },
  icon: {
    fontSize: 16,
  },
});
