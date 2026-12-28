/**
 * Farmer Profile Screen - Figma #11 Design Implementation
 * Updated with Figma components library
 */
import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator, TextInput, Pressable } from "react-native";
import { farmerProfileUpdateSchema } from "@scs/validation";
import { useFarmerProfileQuery, useUpdateFarmerProfileMutation } from "../../hooks/farmer";
import {
  Header,
  InfoCard,
  FormGroup,
  ScreenContainer,
  PrimaryButton,
  colors,
  spacing,
} from "./FarmerUi";
import { farmerErrorMessage } from "./FarmerUi";

export function FarmerProfileScreen(): React.ReactElement {
  const query = useFarmerProfileQuery();
  const mutation = useUpdateFarmerProfileMutation();
  const [village, setVillage] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [totalLandArea, setTotalLandArea] = useState("");
  const [landUnit, setLandUnit] = useState("acres");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (query.data) {
      setVillage(query.data.village ?? "");
      setDistrict(query.data.district ?? "");
      setState(query.data.state ?? "");
      setPincode(query.data.pincode ?? "");
      setTotalLandArea(query.data.totalLandArea?.toString() ?? "");
      setLandUnit(query.data.landUnit ?? "acres");
    }
  }, [query.data]);

  if (query.isLoading) {
    return (
      <ScreenContainer>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </ScreenContainer>
    );
  }

  const profileIsMissing = query.error && (query.error as { status?: number }).status === 404;
  if (query.isError && query.error && !profileIsMissing) {
    return (
      <ScreenContainer>
        <Header title="Farm Profile" onBack={() => {}} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{farmerErrorMessage(query.error)}</Text>
        </View>
      </ScreenContainer>
    );
  }

  async function save(): Promise<void> {
    const parsed = farmerProfileUpdateSchema.safeParse({
      village: village || undefined,
      district: district || undefined,
      state: state || undefined,
      pincode: pincode || undefined,
      totalLandArea: totalLandArea ? parseFloat(totalLandArea) : undefined,
      landUnit: landUnit || undefined,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Please check the profile details.");
      return;
    }
    setFormError("");
    setSuccess(false);
    try {
      await mutation.mutateAsync(parsed.data);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
    } catch (error: unknown) {
      setFormError(farmerErrorMessage(error));
    }
  }

  return (
    <ScreenContainer>
      {/* Header - Figma Design */}
      <Header
        title="My farm profile"
        subtitle="Keep your farm information up to date"
        onMenu={() => {}}
      />

      {/* Profile Summary Card */}
      {query.data && (
        <InfoCard
          label={village || "Farm Location"}
          value={`${district}${state ? ", " + state : ""}`}
          icon="🌾"
        />
      )}

      {/* Farm Details Form */}
      <FormGroup title="Farm Details">
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Total Land Area</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={[styles.input, styles.inputFlex]}
              placeholder="e.g., 4.5"
              value={totalLandArea}
              onChangeText={setTotalLandArea}
              keyboardType="decimal-pad"
              placeholderTextColor={colors.textMuted}
            />
            <View style={styles.unitSelector}>
              {["acres", "hectares"].map((unit) => (
                <Pressable
                  key={unit}
                  style={[
                    styles.unitButton,
                    landUnit === unit && styles.unitButtonActive,
                  ]}
                  onPress={() => setLandUnit(unit)}
                >
                  <Text
                    style={[
                      styles.unitText,
                      landUnit === unit && styles.unitTextActive,
                    ]}
                  >
                    {unit.substring(0, 3)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </FormGroup>

      {/* Location Details */}
      <FormGroup title="Location">
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Primary Village</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter village name"
            value={village}
            onChangeText={setVillage}
            placeholderTextColor={colors.textMuted}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>District</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter district"
            value={district}
            onChangeText={setDistrict}
            placeholderTextColor={colors.textMuted}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>State</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter state"
            value={state}
            onChangeText={setState}
            placeholderTextColor={colors.textMuted}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>PIN Code</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter PIN code"
            value={pincode}
            onChangeText={setPincode}
            keyboardType="number-pad"
            maxLength={6}
            placeholderTextColor={colors.textMuted}
          />
        </View>
      </FormGroup>

      {/* Messages */}
      {formError && (
        <View style={styles.errorBox}>
          <Text style={styles.errorBoxText}>⚠️ {formError}</Text>
        </View>
      )}

      {success && (
        <View style={styles.successBox}>
          <Text style={styles.successBoxText}>✓ Profile updated successfully</Text>
        </View>
      )}

      {/* Help Text */}
      <Text style={styles.helpText}>
        Farm profile helps tailor crop and storage insights.
      </Text>

      {/* Save Button */}
      <View style={styles.buttonContainer}>
        <PrimaryButton
          label={mutation.isPending ? "Saving..." : "Save farm details"}
          onPress={() => void save()}
          disabled={mutation.isPending}
          loading={mutation.isPending}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xxxl,
  },
  errorContainer: {
    padding: spacing.lg,
  },
  errorText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: "500",
  },

  // Inputs
  inputGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: spacing.md,
    fontSize: 14,
    color: colors.textPrimary,
    backgroundColor: colors.white,
  },
  inputRow: {
    flexDirection: "row",
    gap: spacing.md,
    alignItems: "center",
  },
  inputFlex: {
    flex: 1,
  },

  // Unit Selector
  unitSelector: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  unitButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  unitButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  unitText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  unitTextActive: {
    color: colors.white,
  },

  // Messages
  errorBox: {
    backgroundColor: "#FEE2E2",
    padding: spacing.md,
    borderRadius: 6,
    marginVertical: spacing.md,
  },
  errorBoxText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: "600",
  },
  successBox: {
    backgroundColor: "#ECFDF5",
    padding: spacing.md,
    borderRadius: 6,
    marginVertical: spacing.md,
  },
  successBoxText: {
    color: colors.success,
    fontSize: 13,
    fontWeight: "600",
  },
  helpText: {
    fontSize: 12,
    color: colors.textMuted,
    fontStyle: "italic",
    marginVertical: spacing.lg,
  },

  // Button
  buttonContainer: {
    marginBottom: spacing.xl,
  },
});
