import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { FarmerNavigator } from "./FarmerNavigator";
import { BuyerNavigator } from "./BuyerNavigator";
import { FpoManagementScreen } from "../screens/fpo/FpoManagementScreen";

/**
 * FPO workspace combines member supply, bulk procurement, and FPO operations.
 */
export type FpoTabParamList = {
  Supply: undefined;
  Marketplace: undefined;
  Operations: undefined;
};

const Tab = createBottomTabNavigator<FpoTabParamList>();

export function FpoNavigator(): React.ReactElement {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen
        name="Supply"
        component={FarmerNavigator}
        options={{ title: "Member supply" }}
      />
      <Tab.Screen
        name="Marketplace"
        component={BuyerNavigator}
        options={{ title: "Bulk procurement" }}
      />
      <Tab.Screen name="Operations" component={FpoManagementScreen} options={{ title: "FPO Hub" }} />
    </Tab.Navigator>
  );
}
