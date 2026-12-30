import React, { useState } from "react";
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
import type { CreateStorageFacilityRequest } from "@scs/shared-types";
import {
  useCreateOwnerFacilityMutation,
  useUpdateOwnerFacilityMutation,
  useOwnerFacilityQuery,
} from "../../hooks/storage";

type StorageOwnerStackParamList = {
  CreateFacility: undefined;
  EditFacility: { facilityId: string };
};

type NavigationProp = NativeStackNavigationProp<StorageOwnerStackParamList>;
type RouteProps = RouteProp<StorageOwnerStackParamList, "EditFacility">;

export function OwnerFacilityFormScreen(): React.ReactElement {
  const route = useRoute();
  const navigation = useNavigation<NavigationProp>();
  const isEdit = route.name === "EditFacility";
  const facilityId = isEdit ? (route as RouteProps).params?.facilityId : undefined;

  const createMutation = useCreateOwnerFacilityMutation();
  const updateMutation = useUpdateOwnerFacilityMutation();
  const { data: existingFacility } = useOwnerFacilityQuery(facilityId || "");

  const [formData, setFormData] = useState({
    name: existingFacility?.name || "",
    description: existingFacility?.description || "",
    address: existingFacility?.address || "",
    village: existingFacility?.village || "",
    district: existingFacility?.district || "",
    state: existingFacility?.state || "",
    pincode: existingFacility?.pincode || "",
    totalCapacityKg: existingFacility?.totalCapacityKg || "",
    availableCapacityKg: existingFacility?.availableCapacityKg || "",
    storageTypeId: existingFacility?.storageTypeId || "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.address.trim()) newErrors.address = "Address is required";
    if (!formData.district.trim()) newErrors.district = "District is required";
    if (!formData.state.trim()) newErrors.state = "State is required";
    if (!formData.totalCapacityKg || parseFloat(formData.totalCapacityKg) <= 0) {
      newErrors.totalCapacityKg = "Valid capacity is required";
    }
    if (!formData.storageTypeId.trim()) newErrors.storageTypeId = "Storage type is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      const payload: CreateStorageFacilityRequest = {
        name: formData.name,
        description: formData.description || undefined,
        address: formData.address,
        village: formData.village || undefined,
        district: formData.district,
        state: formData.state,
        pincode: formData.pincode || undefined,
        totalCapacityKg: parseFloat(formData.totalCapacityKg),
        availableCapacityKg: formData.availableCapacityKg
          ? parseFloat(formData.availableCapacityKg)
          : undefined,
        storageTypeId: formData.storageTypeId,
      };

      if (isEdit && facilityId) {
        await updateMutation.mutateAsync({ facilityId, data: payload });
        Alert.alert("Success", "Facility updated successfully");
      } else {
        await createMutation.mutateAsync(payload);
        Alert.alert("Success", "Facility created successfully");
      }
      navigation.goBack();
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "Failed to save facility");
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        <Text style={styles.title}>{isEdit ? "Edit Facility" : "Add New Facility"}</Text>

        <View style={styles.field}>
          <Text style={styles.label}>Facility Name *</Text>
          <TextInput
            style={styles.input}
            value={formData.name}
            onChangeText={(text) => setFormData({ ...formData, name: text })}
            placeholder="Enter facility name"
          />
          {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={formData.description}
            onChangeText={(text) => setFormData({ ...formData, description: text })}
            placeholder="Enter facility description"
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Address *</Text>
          <TextInput
            style={styles.input}
            value={formData.address}
            onChangeText={(text) => setFormData({ ...formData, address: text })}
            placeholder="Enter address"
          />
          {errors.address && <Text style={styles.errorText}>{errors.address}</Text>}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Village</Text>
          <TextInput
            style={styles.input}
            value={formData.village}
            onChangeText={(text) => setFormData({ ...formData, village: text })}
            placeholder="Enter village"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>District *</Text>
          <TextInput
            style={styles.input}
            value={formData.district}
            onChangeText={(text) => setFormData({ ...formData, district: text })}
            placeholder="Enter district"
          />
          {errors.district && <Text style={styles.errorText}>{errors.district}</Text>}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>State *</Text>
          <TextInput
            style={styles.input}
            value={formData.state}
            onChangeText={(text) => setFormData({ ...formData, state: text })}
            placeholder="Enter state"
          />
          {errors.state && <Text style={styles.errorText}>{errors.state}</Text>}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>PIN Code</Text>
          <TextInput
            style={styles.input}
            value={formData.pincode}
            onChangeText={(text) => setFormData({ ...formData, pincode: text })}
            placeholder="Enter PIN code"
            keyboardType="numeric"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Total Capacity (kg) *</Text>
          <TextInput
            style={styles.input}
            value={formData.totalCapacityKg}
            onChangeText={(text) => setFormData({ ...formData, totalCapacityKg: text })}
            placeholder="Enter total capacity in kg"
            keyboardType="numeric"
          />
          {errors.totalCapacityKg && <Text style={styles.errorText}>{errors.totalCapacityKg}</Text>}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Available Capacity (kg)</Text>
          <TextInput
            style={styles.input}
            value={formData.availableCapacityKg}
            onChangeText={(text) => setFormData({ ...formData, availableCapacityKg: text })}
            placeholder="Enter available capacity in kg"
            keyboardType="numeric"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Storage Type ID *</Text>
          <TextInput
            style={styles.input}
            value={formData.storageTypeId}
            onChangeText={(text) => setFormData({ ...formData, storageTypeId: text })}
            placeholder="Enter storage type ID"
          />
          {errors.storageTypeId && <Text style={styles.errorText}>{errors.storageTypeId}</Text>}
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
              {isEdit ? "Update Facility" : "Create Facility"}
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
    borderWidth: 1,
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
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
