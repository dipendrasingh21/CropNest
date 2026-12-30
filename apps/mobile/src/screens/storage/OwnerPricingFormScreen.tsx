import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import type { CreateStoragePriceRequest } from "@scs/shared-types";
import {
  useCreateOwnerFacilityPriceMutation,
  useUpdateOwnerFacilityPriceMutation,
  useOwnerFacilityPricingQuery,
} from "../../hooks/storage";

type StorageOwnerStackParamList = {
  CreatePricing: { facilityId: string };
  EditPricing: { facilityId: string; priceId: string };
};

type NavigationProp = NativeStackNavigationProp<StorageOwnerStackParamList>;
type CreateRouteProps = RouteProp<StorageOwnerStackParamList, "CreatePricing">;
type EditRouteProps = RouteProp<StorageOwnerStackParamList, "EditPricing">;

export function OwnerPricingFormScreen(): React.ReactElement {
  const route = useRoute();
  const navigation = useNavigation<NavigationProp>();

  const isEdit = route.name === "EditPricing";
  const facilityId = (route as CreateRouteProps).params.facilityId;
  const priceId = isEdit ? (route as EditRouteProps).params.priceId : undefined;

  const createMutation = useCreateOwnerFacilityPriceMutation();
  const updateMutation = useUpdateOwnerFacilityPriceMutation();
  const { data: existingPrices } = useOwnerFacilityPricingQuery(facilityId);
  const existingPrice = existingPrices?.find((p) => p.id === priceId);

  const [formData, setFormData] = useState({
    name: existingPrice?.name || "",
    unit: existingPrice?.unit || "PER_KG_PER_DAY",
    price: existingPrice?.price || "",
    minimumQuantityKg: existingPrice?.minimumQuantityKg || "",
    effectiveFrom: existingPrice?.effectiveFrom
      ? new Date(existingPrice.effectiveFrom).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0],
    effectiveTo: existingPrice?.effectiveTo
      ? new Date(existingPrice.effectiveTo).toISOString().split("T")[0]
      : "",
    isActive: existingPrice?.isActive !== undefined ? String(existingPrice.isActive) : "true",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (existingPrice && isEdit) {
      setFormData({
        name: existingPrice.name || "",
        unit: existingPrice.unit || "PER_KG_PER_DAY",
        price: existingPrice.price || "",
        minimumQuantityKg: existingPrice.minimumQuantityKg || "",
        effectiveFrom: existingPrice.effectiveFrom
          ? new Date(existingPrice.effectiveFrom).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0],
        effectiveTo: existingPrice.effectiveTo
          ? new Date(existingPrice.effectiveTo).toISOString().split("T")[0]
          : "",
        isActive: String(existingPrice.isActive !== undefined ? existingPrice.isActive : true),
      });
    }
  }, [existingPrice, isEdit]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.price || parseFloat(formData.price) <= 0) {
      newErrors.price = "Valid price is required";
    }
    if (!formData.effectiveFrom) {
      newErrors.effectiveFrom = "Effective from date is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      const payload: CreateStoragePriceRequest = {
        name: formData.name || undefined,
        unit: formData.unit as CreateStoragePriceRequest["unit"],
        price: parseFloat(formData.price),
        minimumQuantityKg: formData.minimumQuantityKg
          ? parseFloat(formData.minimumQuantityKg)
          : undefined,
        effectiveFrom: new Date(formData.effectiveFrom || new Date().toISOString()),
        effectiveTo: formData.effectiveTo ? new Date(formData.effectiveTo) : undefined,
        isActive: formData.isActive === "true",
      };

      if (isEdit && priceId) {
        await updateMutation.mutateAsync({ facilityId, priceId, data: payload });
        Alert.alert("Success", "Pricing updated successfully");
      } else {
        await createMutation.mutateAsync({ facilityId, data: payload });
        Alert.alert("Success", "Pricing created successfully");
      }
      navigation.goBack();
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "Failed to save pricing");
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        <Text style={styles.title}>{isEdit ? "Edit Pricing" : "Add New Pricing"}</Text>

        <View style={styles.field}>
          <Text style={styles.label}>Pricing Name</Text>
          <TextInput
            style={styles.input}
            value={formData.name}
            onChangeText={(text) => setFormData({ ...formData, name: text })}
            placeholder="Enter pricing name (optional)"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Unit *</Text>
          <TextInput
            style={styles.input}
            value={formData.unit}
            onChangeText={(text) => setFormData({ ...formData, unit: text })}
            placeholder="PER_KG_PER_DAY, PER_KG_PER_MONTH, PER_TON_PER_DAY, etc."
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Price *</Text>
          <TextInput
            style={styles.input}
            value={formData.price}
            onChangeText={(text) => setFormData({ ...formData, price: text })}
            placeholder="Enter price"
            keyboardType="numeric"
          />
          {errors.price && <Text style={styles.errorText}>{errors.price}</Text>}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Minimum Quantity (kg)</Text>
          <TextInput
            style={styles.input}
            value={formData.minimumQuantityKg}
            onChangeText={(text) => setFormData({ ...formData, minimumQuantityKg: text })}
            placeholder="Enter minimum quantity"
            keyboardType="numeric"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Effective From *</Text>
          <TextInput
            style={styles.input}
            value={formData.effectiveFrom}
            onChangeText={(text) => setFormData({ ...formData, effectiveFrom: text })}
            placeholder="YYYY-MM-DD"
          />
          {errors.effectiveFrom && <Text style={styles.errorText}>{errors.effectiveFrom}</Text>}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Effective To</Text>
          <TextInput
            style={styles.input}
            value={formData.effectiveTo}
            onChangeText={(text) => setFormData({ ...formData, effectiveTo: text })}
            placeholder="YYYY-MM-DD (optional)"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Active</Text>
          <TextInput
            style={styles.input}
            value={formData.isActive}
            onChangeText={(text) => setFormData({ ...formData, isActive: text })}
            placeholder="true or false"
          />
        </View>

        <TouchableOpacity
          style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.submitButtonText}>
              {isEdit ? "Update Pricing" : "Create Pricing"}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  form: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 24,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: "#333",
  },
  inputError: {
    borderColor: "#f44336",
  },
  errorText: {
    color: "#f44336",
    fontSize: 14,
    marginTop: 4,
  },
  submitButton: {
    backgroundColor: "#4a90e2",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 16,
  },
  submitButtonDisabled: {
    backgroundColor: "#ccc",
  },
  submitButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
});
