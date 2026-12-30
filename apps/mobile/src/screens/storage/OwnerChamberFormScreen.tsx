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
import type { CreateStorageChamberRequest } from "@scs/shared-types";
import {
  useCreateOwnerFacilityChamberMutation,
  useUpdateOwnerFacilityChamberMutation,
  useOwnerFacilityChamberQuery,
} from "../../hooks/storage";

type StorageOwnerStackParamList = {
  CreateChamber: { facilityId: string };
  EditChamber: { facilityId: string; chamberId: string };
  OwnerChamberDetails: { facilityId: string; chamberId: string };
};

type NavigationProp = NativeStackNavigationProp<StorageOwnerStackParamList>;
type CreateRouteProps = RouteProp<StorageOwnerStackParamList, "CreateChamber">;
type EditRouteProps = RouteProp<StorageOwnerStackParamList, "EditChamber">;

export function OwnerChamberFormScreen(): React.ReactElement {
  const route = useRoute();
  const navigation = useNavigation<NavigationProp>();

  const isEdit = route.name === "EditChamber";
  const facilityId = (route as CreateRouteProps).params.facilityId;
  const chamberId = isEdit ? (route as EditRouteProps).params.chamberId : undefined;

  const createMutation = useCreateOwnerFacilityChamberMutation();
  const updateMutation = useUpdateOwnerFacilityChamberMutation();
  const { data: existingChamber } = useOwnerFacilityChamberQuery(facilityId, chamberId || "");

  const [formData, setFormData] = useState({
    name: existingChamber?.name || "",
    capacityKg: existingChamber?.capacityKg || "",
    occupiedKg: existingChamber?.occupiedKg || "",
    temperatureMin: existingChamber?.temperatureMin || "",
    temperatureMax: existingChamber?.temperatureMax || "",
    humidityMin: existingChamber?.humidityMin || "",
    humidityMax: existingChamber?.humidityMax || "",
    status: existingChamber?.status || "AVAILABLE",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (existingChamber && isEdit) {
      setFormData({
        name: existingChamber.name || "",
        capacityKg: existingChamber.capacityKg || "",
        occupiedKg: existingChamber.occupiedKg || "",
        temperatureMin: existingChamber.temperatureMin || "",
        temperatureMax: existingChamber.temperatureMax || "",
        humidityMin: existingChamber.humidityMin || "",
        humidityMax: existingChamber.humidityMax || "",
        status: existingChamber.status || "AVAILABLE",
      });
    }
  }, [existingChamber, isEdit]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.capacityKg || parseFloat(formData.capacityKg) <= 0) {
      newErrors.capacityKg = "Valid capacity is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      const payload: CreateStorageChamberRequest = {
        name: formData.name,
        capacityKg: parseFloat(formData.capacityKg),
        occupiedKg: formData.occupiedKg ? parseFloat(formData.occupiedKg) : undefined,
        temperatureMin: formData.temperatureMin ? parseFloat(formData.temperatureMin) : undefined,
        temperatureMax: formData.temperatureMax ? parseFloat(formData.temperatureMax) : undefined,
        humidityMin: formData.humidityMin ? parseFloat(formData.humidityMin) : undefined,
        humidityMax: formData.humidityMax ? parseFloat(formData.humidityMax) : undefined,
        status: formData.status as CreateStorageChamberRequest["status"],
      };

      if (isEdit && chamberId) {
        await updateMutation.mutateAsync({ facilityId, chamberId, data: payload });
        Alert.alert("Success", "Chamber updated successfully");
      } else {
        await createMutation.mutateAsync({ facilityId, data: payload });
        Alert.alert("Success", "Chamber created successfully");
      }
      navigation.goBack();
    } catch (error) {
      Alert.alert("Error", error instanceof Error ? error.message : "Failed to save chamber");
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.form}>
        <Text style={styles.title}>{isEdit ? "Edit Chamber" : "Add New Chamber"}</Text>

        <View style={styles.field}>
          <Text style={styles.label}>Chamber Name *</Text>
          <TextInput
            style={styles.input}
            value={formData.name}
            onChangeText={(text) => setFormData({ ...formData, name: text })}
            placeholder="Enter chamber name"
          />
          {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Capacity (kg) *</Text>
          <TextInput
            style={styles.input}
            value={formData.capacityKg}
            onChangeText={(text) => setFormData({ ...formData, capacityKg: text })}
            placeholder="Enter capacity in kg"
            keyboardType="numeric"
          />
          {errors.capacityKg && <Text style={styles.errorText}>{errors.capacityKg}</Text>}
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Occupied (kg)</Text>
          <TextInput
            style={styles.input}
            value={formData.occupiedKg}
            onChangeText={(text) => setFormData({ ...formData, occupiedKg: text })}
            placeholder="Enter occupied capacity in kg"
            keyboardType="numeric"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Min Temperature (°C)</Text>
          <TextInput
            style={styles.input}
            value={formData.temperatureMin}
            onChangeText={(text) => setFormData({ ...formData, temperatureMin: text })}
            placeholder="Enter minimum temperature"
            keyboardType="numeric"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Max Temperature (°C)</Text>
          <TextInput
            style={styles.input}
            value={formData.temperatureMax}
            onChangeText={(text) => setFormData({ ...formData, temperatureMax: text })}
            placeholder="Enter maximum temperature"
            keyboardType="numeric"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Min Humidity (%)</Text>
          <TextInput
            style={styles.input}
            value={formData.humidityMin}
            onChangeText={(text) => setFormData({ ...formData, humidityMin: text })}
            placeholder="Enter minimum humidity"
            keyboardType="numeric"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Max Humidity (%)</Text>
          <TextInput
            style={styles.input}
            value={formData.humidityMax}
            onChangeText={(text) => setFormData({ ...formData, humidityMax: text })}
            placeholder="Enter maximum humidity"
            keyboardType="numeric"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Status</Text>
          <TextInput
            style={styles.input}
            value={formData.status}
            onChangeText={(text) => setFormData({ ...formData, status: text })}
            placeholder="AVAILABLE, PARTIALLY_OCCUPIED, FULL, MAINTENANCE, INACTIVE"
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
              {isEdit ? "Update Chamber" : "Create Chamber"}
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
