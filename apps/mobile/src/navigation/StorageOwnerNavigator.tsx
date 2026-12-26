import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StorageOwnerHomeScreen } from "../screens/storage/StorageOwnerHomeScreen";
import { OwnerFacilitiesScreen } from "../screens/storage/OwnerFacilitiesScreen";
import { OwnerFacilityDetailsScreen } from "../screens/storage/OwnerFacilityDetailsScreen";
import { OwnerFacilityFormScreen } from "../screens/storage/OwnerFacilityFormScreen";
import { OwnerChambersScreen } from "../screens/storage/OwnerChambersScreen";
import { OwnerChamberFormScreen } from "../screens/storage/OwnerChamberFormScreen";
import { OwnerPricingScreen } from "../screens/storage/OwnerPricingScreen";
import { OwnerPricingFormScreen } from "../screens/storage/OwnerPricingFormScreen";
import { OwnerBookingsScreen } from "../screens/storage/OwnerBookingsScreen";
import { OwnerBookingDetailScreen } from "../screens/storage/OwnerBookingDetailScreen";
import { StorageOwnerProfileScreen } from "../screens/storage/StorageOwnerProfileScreen";

export type StorageOwnerStackParamList = {
  StorageOwnerHome: undefined;
  StorageOwnerProfile: undefined;
  OwnerFacilities: undefined;
  OwnerFacilityDetails: { facilityId: string };
  CreateFacility: undefined;
  EditFacility: { facilityId: string };
  OwnerChambers: { facilityId: string };
  OwnerChamberDetails: { facilityId: string; chamberId: string };
  CreateChamber: { facilityId: string };
  EditChamber: { facilityId: string; chamberId: string };
  OwnerPricing: { facilityId: string };
  CreatePricing: { facilityId: string };
  EditPricing: { facilityId: string; priceId: string };
  OwnerBookings: undefined;
  OwnerBookingDetail: { bookingId: string };
};

const Stack = createNativeStackNavigator<StorageOwnerStackParamList>();

export function StorageOwnerNavigator(): React.ReactElement {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="StorageOwnerHome"
        component={StorageOwnerHomeScreen}
        options={{ title: "Storage Owner Home" }}
      />
      <Stack.Screen
        name="StorageOwnerProfile"
        component={StorageOwnerProfileScreen}
        options={{ title: "Profile" }}
      />
      <Stack.Screen
        name="OwnerFacilities"
        component={OwnerFacilitiesScreen}
        options={{ title: "My Facilities" }}
      />
      <Stack.Screen
        name="OwnerFacilityDetails"
        component={OwnerFacilityDetailsScreen}
        options={{ title: "Facility Details" }}
      />
      <Stack.Screen
        name="CreateFacility"
        component={OwnerFacilityFormScreen}
        options={{ title: "Add Facility" }}
      />
      <Stack.Screen
        name="EditFacility"
        component={OwnerFacilityFormScreen}
        options={{ title: "Edit Facility" }}
      />
      <Stack.Screen
        name="OwnerChambers"
        component={OwnerChambersScreen}
        options={{ title: "Chambers" }}
      />
      <Stack.Screen
        name="OwnerChamberDetails"
        component={OwnerChamberFormScreen}
        options={{ title: "Chamber Details" }}
      />
      <Stack.Screen
        name="CreateChamber"
        component={OwnerChamberFormScreen}
        options={{ title: "Add Chamber" }}
      />
      <Stack.Screen
        name="EditChamber"
        component={OwnerChamberFormScreen}
        options={{ title: "Edit Chamber" }}
      />
      <Stack.Screen
        name="OwnerPricing"
        component={OwnerPricingScreen}
        options={{ title: "Pricing" }}
      />
      <Stack.Screen
        name="CreatePricing"
        component={OwnerPricingFormScreen}
        options={{ title: "Add Pricing" }}
      />
      <Stack.Screen
        name="EditPricing"
        component={OwnerPricingFormScreen}
        options={{ title: "Edit Pricing" }}
      />
      <Stack.Screen
        name="OwnerBookings"
        component={OwnerBookingsScreen}
        options={{ title: "Bookings" }}
      />
      <Stack.Screen
        name="OwnerBookingDetail"
        component={OwnerBookingDetailScreen}
        options={{ title: "Booking Details" }}
      />
    </Stack.Navigator>
  );
}
