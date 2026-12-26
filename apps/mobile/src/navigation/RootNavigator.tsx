import React, { useMemo } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { LoginScreen } from "../screens/auth/LoginScreen";
import { RegisterScreen } from "../screens/auth/RegisterScreen";
import { FarmerNavigator } from "./FarmerNavigator";
import { RoleHomePlaceholderScreen } from "../screens/auth/RoleHomePlaceholderScreen";
import { useAuthStore } from "../stores/auth.store";
import { BuyerNavigator } from "./BuyerNavigator";
import { StorageOwnerNavigator } from "./StorageOwnerNavigator";
import { TransporterNavigator } from "./TransporterNavigator";
import { FpoNavigator } from "./FpoNavigator";

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  AuthenticatedHome: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator(): React.ReactElement {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const role = useAuthStore((state) => state.user?.role);

  const authenticatedComponent = useMemo(() => {
    if (role === "FARMER") {
      return FarmerNavigator;
    }
    if (role === "BUYER") {
      return BuyerNavigator;
    }
    if (role === "FPO") {
      return FpoNavigator;
    }
    if (role === "STORAGE_OWNER") {
      return StorageOwnerNavigator;
    }
    if (role === "TRANSPORTER") {
      return TransporterNavigator;
    }
    return RoleHomePlaceholderScreen;
  }, [role]);

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <Stack.Screen
            name="AuthenticatedHome"
            component={authenticatedComponent}
          />
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
