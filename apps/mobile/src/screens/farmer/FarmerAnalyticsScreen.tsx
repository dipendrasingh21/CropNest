import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useFarmerAnalyticsQuery } from "../../hooks/analytics";
import { authColors } from "../auth/AuthLayout";
import {
  FarmerError,
  FarmerLoading,
  FarmerScreen,
  FarmerTitle,
  farmerErrorMessage,
} from "./FarmerUi";

export function FarmerAnalyticsScreen(): React.ReactElement {
  const { data, isLoading, error } = useFarmerAnalyticsQuery();

  if (isLoading) {
    return (
      <FarmerScreen>
        <FarmerLoading />
      </FarmerScreen>
    );
  }

  if (error || !data) {
    return (
      <FarmerScreen>
        <FarmerError message={error ? farmerErrorMessage(error) : "Failed to load analytics"} />
      </FarmerScreen>
    );
  }

  return (
    <FarmerScreen>
      <View style={styles.header}>
        <FarmerTitle
          title="Platform Intelligence"
          subtitle="Operational performance, sales revenue, and storage analytics"
        />
      </View>

      <View style={styles.container}>
        {/* 1. Sales & Revenue Card */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Sales & Realization</Text>
          <View style={styles.metricsGrid}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Gross Revenue</Text>
              <Text style={[styles.metricValue, styles.highlightGreen]}>
                ₹{data.sales.grossRevenue}
              </Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Completed Orders</Text>
              <Text style={styles.metricValue}>{data.sales.completedOrders}</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Sold Quantity</Text>
              <Text style={styles.metricValue}>{data.sales.totalSoldKg} kg</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Avg Realization</Text>
              <Text style={styles.metricValue}>₹{data.sales.avgPricePerKg} / kg</Text>
            </View>
          </View>
        </View>

        {/* 2. Storage Utilization Card */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Storage Utilization</Text>
          <View style={styles.metricsGrid}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Active Bookings</Text>
              <Text style={styles.metricValue}>{data.storage.activeBookings}</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Total Booked Capacity</Text>
              <Text style={styles.metricValue}>{data.storage.totalBookedKg} kg</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Storage Spend</Text>
              <Text style={styles.metricValue}>₹{data.storage.totalStorageSpend}</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Currently Stored</Text>
              <Text style={styles.metricValue}>{data.produce.storedKg} kg</Text>
            </View>
          </View>
        </View>

        {/* 3. Produce Inventory Card */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Produce Inventory</Text>
          <View style={styles.metricsGrid}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Total Lots</Text>
              <Text style={styles.metricValue}>{data.produce.totalLots}</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Active Lots</Text>
              <Text style={styles.metricValue}>{data.produce.activeLots}</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Total Quantity</Text>
              <Text style={styles.metricValue}>{data.produce.totalQuantityKg} kg</Text>
            </View>
          </View>
        </View>

        {/* 4. Quality & Risk Indicators */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Quality & Platform Health</Text>
          <View style={styles.metricsGrid}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Active IoT Alerts</Text>
              <Text
                style={[
                  styles.metricValue,
                  data.quality.activeAlerts > 0 ? styles.highlightRed : styles.highlightGreen,
                ]}
              >
                {data.quality.activeAlerts}
              </Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Open Disputes</Text>
              <Text
                style={[
                  styles.metricValue,
                  data.quality.openDisputes > 0 ? styles.highlightRed : styles.highlightGreen,
                ]}
              >
                {data.quality.openDisputes}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: 8,
  },
  container: {
    gap: 16,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: authColors.white,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: authColors.border,
    gap: 12,
  },
  cardHeader: {
    fontSize: 16,
    fontWeight: "800",
    color: authColors.ink,
    borderBottomWidth: 1,
    borderBottomColor: authColors.border,
    paddingBottom: 8,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    rowGap: 14,
  },
  metricItem: {
    width: "50%",
    gap: 4,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: authColors.muted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: "800",
    color: authColors.ink,
  },
  highlightGreen: {
    color: "#059669",
  },
  highlightRed: {
    color: "#DC2626",
  },
});
