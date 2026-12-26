import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  useAlertsQuery,
  useDevicesQuery,
  useLatestTelemetryQuery,
  useTelemetryHistoryQuery,
} from "../../hooks/iot";
import { authColors } from "../auth/AuthLayout";
import { FarmerEmpty, FarmerError, FarmerLoading, FarmerScreen, FarmerTitle } from "./FarmerUi";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";

type Props = NativeStackScreenProps<FarmerStackParamList, "ChamberTelemetry">;

const conditionColor: Record<string, { bg: string; text: string }> = {
  OPTIMAL: { bg: "#D1FAE5", text: "#065F46" },
  WARNING: { bg: "#FEF3C7", text: "#92400E" },
  CRITICAL: { bg: "#FEE2E2", text: "#991B1B" },
  OFFLINE: { bg: "#F3F4F6", text: "#4B5563" },
};

export function ChamberTelemetryScreen({ route }: Props): React.ReactElement {
  const { deviceId: propDeviceId, facilityId, chamberId, chamberName, facilityName } = route.params;

  // 1. If deviceId not given directly, fetch devices for the chamber/facility
  const devicesQuery = useDevicesQuery(propDeviceId ? undefined : { facilityId, chamberId });

  const resolvedDeviceId =
    propDeviceId ||
    (devicesQuery.data?.items && devicesQuery.data.items.length > 0
      ? devicesQuery.data.items[0]?.id
      : undefined);

  // 2. Fetch latest telemetry and history
  const latestQuery = useLatestTelemetryQuery(resolvedDeviceId ?? "");
  const historyQuery = useTelemetryHistoryQuery(resolvedDeviceId ?? "", { pageSize: 10 });
  const alertsQuery = useAlertsQuery(resolvedDeviceId ? { deviceId: resolvedDeviceId } : undefined);

  if (!resolvedDeviceId && devicesQuery.isLoading) {
    return (
      <FarmerScreen>
        <FarmerLoading />
      </FarmerScreen>
    );
  }

  if (!resolvedDeviceId && (!devicesQuery.data || devicesQuery.data.items.length === 0)) {
    return (
      <FarmerScreen>
        <FarmerTitle
          title={chamberName ? `${chamberName} - Climate Monitor` : "Chamber Climate Monitor"}
          subtitle={facilityName ?? "IoT Cold-Chain Telemetry"}
        />
        <FarmerEmpty message="No IoT monitoring sensors are registered in this chamber yet." />
      </FarmerScreen>
    );
  }

  if (latestQuery.isLoading) {
    return (
      <FarmerScreen>
        <FarmerLoading />
      </FarmerScreen>
    );
  }

  if (latestQuery.isError) {
    return (
      <FarmerScreen>
        <FarmerError message="Unable to load real-time telemetry for this device." />
      </FarmerScreen>
    );
  }

  const latestData = latestQuery.data;
  const reading = latestData?.latestReading;
  const thresholds = latestData?.thresholds;
  const condition = latestData?.conditionStatus ?? "OFFLINE";
  const condStyle = conditionColor[condition] ?? conditionColor.OFFLINE!;

  const temp = reading?.temperature;
  const tempBreach =
    temp !== null &&
    temp !== undefined &&
    ((thresholds?.temperatureMax !== null &&
      thresholds?.temperatureMax !== undefined &&
      temp > thresholds.temperatureMax) ||
      (thresholds?.temperatureMin !== null &&
        thresholds?.temperatureMin !== undefined &&
        temp < thresholds.temperatureMin));

  const hum = reading?.humidity;
  const humBreach =
    hum !== null &&
    hum !== undefined &&
    ((thresholds?.humidityMax !== null &&
      thresholds?.humidityMax !== undefined &&
      hum > thresholds.humidityMax) ||
      (thresholds?.humidityMin !== null &&
        thresholds?.humidityMin !== undefined &&
        hum < thresholds.humidityMin));

  const historyItems = historyQuery.data?.items ?? [];
  const activeAlerts = alertsQuery.data?.items.filter((a) => a.status !== "RESOLVED") ?? [];

  return (
    <FarmerScreen>
      <FarmerTitle
        title={chamberName ? `${chamberName} Conditions` : "Chamber Conditions"}
        subtitle={
          facilityName
            ? `${facilityName} - Sensor: ${latestData?.device.name ?? "Device"}`
            : "Live IoT Monitoring"
        }
      />

      {/* Overall Condition Card */}
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.deviceLabel}>{latestData?.device.deviceId}</Text>
          <View style={[styles.badge, { backgroundColor: condStyle.bg }]}>
            <Text style={[styles.badgeText, { color: condStyle.text }]}>{condition}</Text>
          </View>
        </View>

        <Text style={styles.lastUpdatedText}>
          {reading?.recordedAt
            ? `Last Reading: ${new Date(reading.recordedAt).toLocaleString()}`
            : "No sensor readings recorded yet."}
        </Text>
      </View>

      {/* Primary Climate Conditions (Temperature & Humidity) */}
      <View style={styles.metricsRow}>
        {/* Temperature Card */}
        <View style={[styles.metricCard, tempBreach ? styles.metricCardBreach : null]}>
          <Text style={styles.metricTitle}>Temperature</Text>
          <Text style={[styles.metricValue, tempBreach ? styles.metricValueBreach : null]}>
            {temp !== null && temp !== undefined ? `${temp.toFixed(1)}°C` : "--"}
          </Text>
          <Text style={styles.metricRange}>
            Safe: {thresholds?.temperatureMin ?? "--"}°C to {thresholds?.temperatureMax ?? "--"}°C
          </Text>
          {tempBreach ? (
            <Text style={styles.breachTag}>
              {thresholds?.temperatureMax !== null &&
              thresholds?.temperatureMax !== undefined &&
              temp! > thresholds.temperatureMax
                ? "ABOVE MAX"
                : "BELOW MIN"}
            </Text>
          ) : null}
        </View>

        {/* Humidity Card */}
        <View style={[styles.metricCard, humBreach ? styles.metricCardBreach : null]}>
          <Text style={styles.metricTitle}>Relative Humidity</Text>
          <Text style={[styles.metricValue, humBreach ? styles.metricValueBreach : null]}>
            {hum !== null && hum !== undefined ? `${hum.toFixed(1)}%` : "--"}
          </Text>
          <Text style={styles.metricRange}>
            Safe: {thresholds?.humidityMin ?? "--"}% to {thresholds?.humidityMax ?? "--"}%
          </Text>
          {humBreach ? (
            <Text style={styles.breachTag}>
              {thresholds?.humidityMax !== null &&
              thresholds?.humidityMax !== undefined &&
              hum! > thresholds.humidityMax
                ? "ABOVE MAX"
                : "BELOW MIN"}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Secondary Status */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Environment & Hardware</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Power Source Status</Text>
          <Text style={styles.infoValue}>
            {reading?.powerOn === true
              ? "POWERED (MAIN)"
              : reading?.powerOn === false
                ? "OUTAGE"
                : "NORMAL"}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Chamber Door</Text>
          <Text style={styles.infoValue}>
            {reading?.doorOpen === true
              ? "OPEN"
              : reading?.doorOpen === false
                ? "SEALED / CLOSED"
                : "CLOSED"}
          </Text>
        </View>
        {reading?.co2 !== null && reading?.co2 !== undefined ? (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>CO2 Concentration</Text>
            <Text style={styles.infoValue}>{reading.co2} ppm</Text>
          </View>
        ) : null}
        {reading?.oxygen !== null && reading?.oxygen !== undefined ? (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Oxygen (O2)</Text>
            <Text style={styles.infoValue}>{reading.oxygen}%</Text>
          </View>
        ) : null}
      </View>

      {/* Active Alerts */}
      {activeAlerts.length > 0 ? (
        <View style={styles.card}>
          <Text style={[styles.sectionTitle, { color: "#dc2626" }]}>
            Active Threshold Alerts ({activeAlerts.length})
          </Text>
          {activeAlerts.map((alert) => (
            <View key={alert.id} style={styles.alertItem}>
              <View style={styles.alertHeader}>
                <Text style={styles.alertTitle}>{alert.title}</Text>
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: alert.severity === "CRITICAL" ? "#fee2e2" : "#fef3c7",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      {
                        color: alert.severity === "CRITICAL" ? "#991b1b" : "#92400e",
                      },
                    ]}
                  >
                    {alert.severity}
                  </Text>
                </View>
              </View>
              <Text style={styles.alertMessage}>{alert.message}</Text>
              <Text style={styles.alertTime}>{new Date(alert.createdAt).toLocaleString()}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* Historical Telemetry Feed */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Recent Readings Log</Text>
        {historyItems.length === 0 ? (
          <FarmerEmpty message="No readings recorded yet." />
        ) : (
          historyItems.map((item) => (
            <View key={item.id} style={styles.historyRow}>
              <Text style={styles.historyTime}>
                {new Date(item.recordedAt).toLocaleTimeString()}
              </Text>
              <Text style={styles.historyMetric}>
                {item.temperature !== null ? `${item.temperature.toFixed(1)}°C` : "--"}
              </Text>
              <Text style={styles.historyMetric}>
                {item.humidity !== null ? `${item.humidity.toFixed(1)}%` : "--"}
              </Text>
              <Text style={styles.historyStatus}>
                {item.doorOpen ? "Door Open" : item.powerOn === false ? "Power Off" : "Normal"}
              </Text>
            </View>
          ))
        )}
      </View>
    </FarmerScreen>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: authColors.white,
    borderRadius: 12,
    marginBottom: 16,
    padding: 16,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  deviceLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: authColors.ink,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "800",
  },
  lastUpdatedText: {
    fontSize: 13,
    color: authColors.muted,
    marginTop: 8,
  },
  metricsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  metricCard: {
    flex: 1,
    backgroundColor: authColors.white,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: "transparent",
  },
  metricCardBreach: {
    borderColor: "#dc2626",
    backgroundColor: "#fff5f5",
  },
  metricTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: authColors.muted,
  },
  metricValue: {
    fontSize: 28,
    fontWeight: "800",
    color: authColors.ink,
    marginVertical: 4,
  },
  metricValueBreach: {
    color: "#dc2626",
  },
  metricRange: {
    fontSize: 11,
    color: authColors.muted,
  },
  breachTag: {
    marginTop: 6,
    fontSize: 10,
    fontWeight: "800",
    color: "#dc2626",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: authColors.ink,
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: authColors.surface,
  },
  infoLabel: {
    fontSize: 13,
    color: authColors.muted,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: "700",
    color: authColors.ink,
  },
  alertItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: authColors.surface,
  },
  alertHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#b91c1c",
  },
  alertMessage: {
    fontSize: 13,
    color: authColors.ink,
    lineHeight: 18,
  },
  alertTime: {
    fontSize: 11,
    color: authColors.muted,
    marginTop: 4,
  },
  historyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: authColors.surface,
  },
  historyTime: {
    fontSize: 12,
    color: authColors.muted,
    width: 70,
  },
  historyMetric: {
    fontSize: 13,
    fontWeight: "700",
    color: authColors.ink,
    width: 60,
  },
  historyStatus: {
    fontSize: 12,
    color: authColors.muted,
  },
});
