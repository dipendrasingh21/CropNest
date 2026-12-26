import React from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useAuthStore } from "../../stores/auth.store";
import {
  ScreenContainer,
  HeroSection,
  StatCardsGrid,
  FeatureBanner,
  MenuGrid,
  PrimaryButton,
  type StatCardProps,
} from "./FarmerDesignSystem";
import type { FarmerStackParamList } from "../../navigation/FarmerNavigator";

type Props = NativeStackScreenProps<FarmerStackParamList, "FarmerHome">;

export function FarmerHomeScreen({ navigation }: Props): React.ReactElement {
  const user = useAuthStore((state) => state.user);
  const userName = user?.name ?? "Farmer";

  const statCards: StatCardProps[] = [
    { title: "Total Revenue", value: "₹45,000", icon: "💰" },
    { title: "Stored Produce", value: "12T", icon: "🏢" },
    { title: "Active Bookings", value: "2", icon: "📅" },
    { title: "Market Trend", value: "+15%", icon: "📈" },
  ];

  const menuItems = [
    { label: "View farms", icon: "🌾", onPress: () => navigation.navigate("FarmerFarms") },
    { label: "View crops", icon: "🌱", onPress: () => navigation.navigate("FarmerCrops") },
    { label: "View storage", icon: "🏠", onPress: () => navigation.navigate("StorageFacilities") },
    {
      label: "View produce lots",
      icon: "📦",
      onPress: () => navigation.navigate("FarmerProduceLots"),
    },
    { label: "Marketplace", icon: "🛍️", onPress: () => navigation.navigate("Marketplace") },
    { label: "Join an FPO", icon: "🤝", onPress: () => navigation.navigate("FpoDirectory") },
    {
      label: "My listings",
      icon: "📋",
      onPress: () => navigation.navigate("MyMarketplaceListings"),
    },
    {
      label: "My offers",
      icon: "💬",
      onPress: () => navigation.navigate("MyMarketplaceOffers"),
    },
    {
      label: "Listing offers",
      icon: "📨",
      onPress: () => navigation.navigate("MyListingOffers"),
    },
    { label: "Notifications", icon: "🔔", onPress: () => navigation.navigate("Notifications") },
    { label: "Disputes", icon: "⚖️", onPress: () => navigation.navigate("Disputes") },
    {
      label: "Market prices",
      icon: "💹",
      onPress: () => navigation.navigate("MarketPrices", undefined),
    },
    {
      label: "Cold-chain monitoring",
      icon: "🌡️",
      onPress: () => navigation.navigate("ChamberTelemetry", {}),
    },
    {
      label: "Analytics & Insights",
      icon: "📊",
      onPress: () => navigation.navigate("Analytics"),
    },
  ];

  return (
    <ScreenContainer>
      <HeroSection greeting={`Hello, ${userName} 👋`} userName={userName} />

      <StatCardsGrid cards={statCards} />

      <FeatureBanner
        smallText="Smart Rate Advisor"
        title="Market Prices expected to rise"
        badge="+15%"
        illustration="🍅"
        actionText="Analyze Now →"
        onPress={() => navigation.navigate("MarketPrices", undefined)}
      />

      <MenuGrid title="Quick Access" items={menuItems} />

      <PrimaryButton
        label="📋 Review your profile"
        onPress={() => navigation.navigate("FarmerProfile")}
      />
    </ScreenContainer>
  );
}
