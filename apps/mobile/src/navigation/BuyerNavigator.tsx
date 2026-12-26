import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { BuyerHomeScreen } from "../screens/buyer/BuyerHomeScreen";
import { BuyerMarketplaceScreen } from "../screens/buyer/BuyerMarketplaceScreen";
import { BuyerListingScreen } from "../screens/buyer/BuyerListingScreen";
import { CartScreen } from "../screens/buyer/CartScreen";
import { CheckoutScreen } from "../screens/buyer/CheckoutScreen";

export type BuyerStackParamList = {
  BuyerHome: undefined;
  Marketplace: undefined;
  MarketplaceListing: { listingId: string };
  Cart: undefined;
  Checkout: undefined;
};

const Stack = createNativeStackNavigator<BuyerStackParamList>();

export function BuyerNavigator(): React.ReactElement {
  return (
    <Stack.Navigator>
      <Stack.Screen name="BuyerHome" component={BuyerHomeScreen} options={{ title: "CropNest" }} />
      <Stack.Screen
        name="Marketplace"
        component={BuyerMarketplaceScreen}
        options={{ title: "Marketplace" }}
      />
      <Stack.Screen
        name="MarketplaceListing"
        component={BuyerListingScreen}
        options={{ title: "Listing" }}
      />
      <Stack.Screen name="Cart" component={CartScreen} options={{ title: "Cart" }} />
      <Stack.Screen name="Checkout" component={CheckoutScreen} options={{ title: "Checkout" }} />
    </Stack.Navigator>
  );
}
export {};
