import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { TransporterHomeScreen } from "../screens/transporter/TransporterHomeScreen";
import { TransporterTransportsScreen } from "../screens/transporter/TransporterTransportsScreen";
import { TransporterTransportDetailScreen } from "../screens/transporter/TransporterTransportDetailScreen";
import { TransporterProfileScreen } from "../screens/transporter/TransporterProfileScreen";

export type TransporterStackParamList = {
  TransporterHome: undefined;
  TransporterProfile: undefined;
  TransporterTransports: undefined;
  TransporterTransportDetail: { transportId: string };
};

const Stack = createNativeStackNavigator<TransporterStackParamList>();

export function TransporterNavigator(): React.ReactElement {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="TransporterHome"
        component={TransporterHomeScreen}
        options={{ title: "Transporter Home" }}
      />
      <Stack.Screen
        name="TransporterProfile"
        component={TransporterProfileScreen}
        options={{ title: "Profile" }}
      />
      <Stack.Screen
        name="TransporterTransports"
        component={TransporterTransportsScreen}
        options={{ title: "My Transports" }}
      />
      <Stack.Screen
        name="TransporterTransportDetail"
        component={TransporterTransportDetailScreen}
        options={{ title: "Transport Details" }}
      />
    </Stack.Navigator>
  );
}
