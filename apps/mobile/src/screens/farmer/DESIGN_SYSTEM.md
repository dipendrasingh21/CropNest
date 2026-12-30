# Farmer App Design System

A comprehensive, production-ready design system for the CropNest farmer mobile application. Built with React Native for iOS and Android.

## 📋 Table of Contents

- [Overview](#overview)
- [Color Palette](#color-palette)
- [Typography](#typography)
- [Spacing](#spacing)
- [Components](#components)
- [Usage Examples](#usage-examples)
- [Best Practices](#best-practices)

---

## Overview

This design system provides a unified, clean, and modern UI framework for all screens in the Farmer app. It follows mobile-first principles with:

- **Clean & Minimal Design**: Reduced visual noise, focused user experience
- **Consistent Spacing**: 8px base unit system
- **Type-Safe Components**: Full TypeScript support
- **Accessible UI**: Proper contrast ratios and touch targets
- **Performance Optimized**: Minimal re-renders and efficient styling

### File Location

All design system files are in: `src/screens/farmer/`

- **`FarmerDesignSystem.tsx`** - Main component library
- **`DESIGN_SYSTEM.md`** - This documentation

---

## Color Palette

### Primary Colors

```typescript
colors.primary; // #10B981 - Emerald Green (main action color)
colors.primaryLight; // #D1FAE5 - Light emerald (backgrounds, hover states)
colors.primaryDark; // #047857 - Dark emerald (pressed states)
```

### Secondary Colors

```typescript
colors.secondary; // #3B82F6 - Blue (secondary actions)
colors.secondaryLight; // #DBEAFE - Light blue
```

### Status Colors

```typescript
colors.success; // #10B981 - Green (positive states)
colors.warning; // #F59E0B - Amber (warning states)
colors.danger; // #EF4444 - Red (destructive actions)
colors.info; // #3B82F6 - Blue (informational states)
```

### Neutral Colors

```typescript
colors.white; // #FFFFFF - Pure white
colors.surface; // #F8FAFC - Light surface background
colors.surfaceLight; // #F1F5F9 - Lighter surface
colors.border; // #E2E8F0 - Border/divider color

colors.textPrimary; // #1F2937 - Main text
colors.textSecondary; // #6B7280 - Secondary text
colors.textMuted; // #9CA3AF - Muted text
colors.textInverse; // #FFFFFF - Text on dark backgrounds
```

### Usage

```typescript
import { colors } from "./FarmerDesignSystem";

<Text style={{ color: colors.primary }}>Primary Text</Text>
<View style={{ backgroundColor: colors.surface }}>
  {/* Content */}
</View>
```

---

## Typography

All typography styles are predefined with proper sizing and line heights:

### Heading Styles

```typescript
typography.heading1; // 32px, 800 weight - Page titles
typography.heading2; // 28px, 800 weight - Section titles
typography.heading3; // 24px, 700 weight - Card titles
typography.heading4; // 20px, 700 weight - Subsection titles
```

### Body Styles

```typescript
typography.bodyLarge; // 16px, 500 weight - Large body text
typography.body; // 14px, 500 weight - Standard body text
typography.bodySmall; // 12px, 500 weight - Small body text
```

### Label & Caption

```typescript
typography.label; // 12px, 600 weight - Form labels
typography.caption; // 11px, 600 weight - Captions, hints
```

### Usage

```typescript
import { typography } from "./FarmerDesignSystem";

<Text style={typography.heading1}>Page Title</Text>
<Text style={[typography.body, { color: colors.textSecondary }]}>
  Description
</Text>
```

---

## Spacing

Base spacing unit: **8px**

```typescript
spacing.xs; // 4px   - Tight spacing
spacing.sm; // 8px   - Small spacing
spacing.md; // 12px  - Medium spacing
spacing.lg; // 16px  - Large spacing (default)
spacing.xl; // 20px  - Extra large
spacing.xxl; // 24px  - 2X large
spacing.xxxl; // 32px  - 3X large
```

### Usage

```typescript
import { spacing } from "./FarmerDesignSystem";

<View style={{ padding: spacing.lg, gap: spacing.md }}>
  {/* Content */}
</View>
```

---

## Components

### 1. ScreenContainer

Wraps entire screen with proper background and scrolling.

```typescript
import { ScreenContainer } from "./FarmerDesignSystem";

<ScreenContainer>
  {/* Screen content */}
</ScreenContainer>
```

**Props:**

- `children: ReactNode` - Screen content

**Features:**

- Automatic scrolling for overflow content
- Proper padding and background color
- Keyboard handling

---

### 2. HeroSection

Greeting header with avatar.

```typescript
import { HeroSection } from "./FarmerDesignSystem";

<HeroSection
  greeting="Hello, Rajesh 👋"
  subtitle="Welcome back"
  userName="Rajesh"
/>
```

**Props:**

- `greeting: string` - Main greeting text
- `subtitle?: string` - Optional subtitle
- `userName?: string` - For avatar initial

**Features:**

- Large emoji greeting
- Profile avatar with initials
- Proper spacing and typography

---

### 3. StatCard & StatCardsGrid

Display key metrics in a 2x2 grid.

```typescript
import { StatCardsGrid } from "./FarmerDesignSystem";

const stats = [
  { title: "Total Revenue", value: "₹45,000", icon: "💰" },
  { title: "Stored Produce", value: "12T", icon: "🏢" },
  { title: "Active Bookings", value: "2", icon: "📅" },
  { title: "Market Trend", value: "+15%", icon: "📈" },
];

<StatCardsGrid cards={stats} />
```

**Props (StatCardProps):**

- `title: string` - Card title
- `value: string` - Main value
- `icon: string` - Emoji icon
- `color?: string` - Icon background color (default: primary)
- `onPress?: () => void` - Optional tap handler

**Features:**

- Automatic 2-column grid
- Icon background with color
- Shadow effects
- Tap feedback

---

### 4. FeatureBanner

Promotional banner with illustration.

```typescript
import { FeatureBanner } from "./FarmerDesignSystem";

<FeatureBanner
  smallText="Smart Rate Advisor"
  title="Market Prices expected to rise"
  badge="+15%"
  illustration="🍅"
  actionText="Analyze Now →"
  onPress={() => navigation.navigate("MarketPrices")}
  color="#059669"
/>
```

**Props:**

- `smallText: string` - Label
- `title: string` - Main title
- `subtitle?: string` - Optional subtitle
- `badge?: string` - Badge text
- `illustration?: string` - Emoji illustration
- `onPress: () => void` - Tap handler
- `actionText?: string` - Button text (default: "Learn More →")
- `color?: string` - Banner color (default: primary)

**Features:**

- Full-width banner
- Left content, right illustration
- Action button
- Shadow effects

---

### 5. Button Variants

Four button styles with loading states.

#### PrimaryButton

```typescript
import { PrimaryButton } from "./FarmerDesignSystem";

<PrimaryButton
  label="Add Farm"
  onPress={() => navigation.navigate("CreateFarm")}
  icon="🌾"
  disabled={isLoading}
  loading={isLoading}
/>
```

#### SecondaryButton

```typescript
<SecondaryButton
  label="Refresh"
  onPress={() => query.refetch()}
  icon="🔄"
/>
```

#### DangerButton

```typescript
<DangerButton
  label="Block User"
  onPress={handleBlock}
  icon="⛔"
/>
```

#### GhostButton

```typescript
<GhostButton
  label="Cancel"
  onPress={handleCancel}
/>
```

**Props (ButtonProps):**

- `label: string` - Button text
- `onPress: () => void` - Tap handler
- `disabled?: boolean` - Disable button
- `loading?: boolean` - Show loading spinner
- `icon?: string` - Optional emoji icon

**Features:**

- Full width by default
- Auto-adjust height
- Loading spinner
- Accessibility support
- Icon support

---

### 6. MenuItem & MenuGrid

Quick access grid items.

```typescript
import { MenuGrid } from "./FarmerDesignSystem";

const items = [
  { label: "View farms", icon: "🌾", onPress: () => {} },
  { label: "View crops", icon: "🌱", onPress: () => {} },
  { label: "Marketplace", icon: "🛍️", onPress: () => {} },
];

<MenuGrid title="Quick Access" items={items} />
```

**Props (MenuItemProps):**

- `label: string` - Item label
- `icon: string` - Emoji icon
- `onPress: () => void` - Tap handler
- `badge?: string` - Optional badge count
- `subtitle?: string` - Optional subtitle

**Features:**

- 3-column responsive grid
- Icon centered
- Badge support for notifications
- Touch feedback

---

### 7. Card

Generic card container for content.

```typescript
import { Card } from "./FarmerDesignSystem";

<Card onPress={() => navigation.navigate("Details")}>
  <Text style={typography.heading4}>Farm Name</Text>
  <Text style={[typography.body, { color: colors.textSecondary }]}>
    Location details
  </Text>
</Card>
```

**Props (CardProps):**

- `children: ReactNode` - Card content
- `onPress?: () => void` - Optional tap handler
- `padding?: number` - Custom padding (default: spacing.lg)

**Features:**

- White background
- Rounded corners
- Shadow effects
- Optional tap handler

---

### 8. InputField

Form input with label, icon, and error support.

```typescript
import { InputField } from "./FarmerDesignSystem";

<InputField
  label="Search facilities"
  placeholder="Search by name..."
  value={search}
  onChangeText={setSearch}
  icon="🔍"
  keyboardType="default"
  error={error}
/>
```

**Props (InputFieldProps):**

- `label: string` - Field label
- `placeholder?: string` - Placeholder text
- `value: string` - Current value
- `onChangeText: (text: string) => void` - Change handler
- `keyboardType?: KeyboardType` - Keyboard type
- `secureTextEntry?: boolean` - For passwords
- `icon?: string` - Optional emoji icon
- `error?: string` - Error message

**Features:**

- Integrated label
- Icon support
- Error state styling
- Keyboard types support
- Touch-friendly size

---

### 9. SectionHeader

Title and subtitle for sections.

```typescript
import { SectionHeader } from "./FarmerDesignSystem";

<SectionHeader
  title="Cold Storage Facilities"
  subtitle="Browse and book available storage"
  action={() => navigation.navigate("Details")}
/>
```

**Props:**

- `title: string` - Header title
- `subtitle?: string` - Optional subtitle
- `action?: () => void` - Optional tap handler

**Features:**

- Large title typography
- Subtitle in muted color
- Optional action arrow
- Consistent spacing

---

### 10. EmptyState

Placeholder for empty lists.

```typescript
import { EmptyState } from "./FarmerDesignSystem";

<EmptyState
  icon="🌾"
  title="No farms yet"
  message="Start by adding your first farm"
  action={() => navigation.navigate("CreateFarm")}
  actionLabel="Add Farm"
/>
```

**Props:**

- `icon: string` - Large emoji icon
- `title: string` - Title
- `message: string` - Description message
- `action?: () => void` - Optional action button
- `actionLabel?: string` - Button text

**Features:**

- Large icon display
- Centered layout
- Optional call-to-action button
- Proper spacing

---

### 11. Divider

Visual separator line.

```typescript
import { Divider } from "./FarmerDesignSystem";

<View>
  <Text>Content</Text>
  <Divider margin={spacing.lg} />
  <Text>More content</Text>
</View>
```

**Props:**

- `margin?: number` - Vertical margin (default: spacing.lg)

---

## Usage Examples

### Example 1: Complete Farm List Screen

```typescript
import {
  ScreenContainer,
  SectionHeader,
  Card,
  PrimaryButton,
  EmptyState,
  typography,
  colors,
} from "./FarmerDesignSystem";

export function FarmerFarmsScreen({ navigation }) {
  const { data: farms, isLoading, error } = useFarmsQuery();

  if (isLoading) return <ScreenContainer>Loading...</ScreenContainer>;
  if (error) return <EmptyState icon="⚠️" title="Error" message={error.message} />;

  return (
    <ScreenContainer>
      <SectionHeader title="Your Farms" subtitle="Manage all farms" />

      {farms.length === 0 ? (
        <EmptyState
          icon="🌾"
          title="No farms"
          message="Add your first farm"
          action={() => navigation.navigate("CreateFarm")}
          actionLabel="Add Farm"
        />
      ) : (
        <>
          <PrimaryButton
            label="Add Farm"
            onPress={() => navigation.navigate("CreateFarm")}
            icon="🌾"
          />
          <View style={{ marginTop: 16 }}>
            {farms.map((farm) => (
              <Card key={farm.id} onPress={() => navigate(farm.id)}>
                <Text style={typography.heading4}>{farm.name}</Text>
                <Text style={[typography.body, { color: colors.textSecondary }]}>
                  {farm.location}
                </Text>
              </Card>
            ))}
          </View>
        </>
      )}
    </ScreenContainer>
  );
}
```

### Example 2: Storage Facilities with Search

```typescript
import {
  ScreenContainer,
  SectionHeader,
  InputField,
  StatCardsGrid,
  Card,
} from "./FarmerDesignSystem";

export function StorageScreen() {
  const [search, setSearch] = useState("");

  const stats = [
    { title: "Total", value: "24", icon: "🏢" },
    { title: "Available", value: "12", icon: "✅" },
  ];

  return (
    <ScreenContainer>
      <SectionHeader title="Storage" />
      <StatCardsGrid cards={stats} />
      <InputField
        label="Search"
        value={search}
        onChangeText={setSearch}
        icon="🔍"
        placeholder="Search facilities..."
      />
      {/* Facility cards */}
    </ScreenContainer>
  );
}
```

### Example 3: Marketplace with Notifications

```typescript
import {
  ScreenContainer,
  HeroSection,
  FeatureBanner,
  MenuGrid,
  PrimaryButton,
} from "./FarmerDesignSystem";

export function MarketplaceScreen({ navigation }) {
  const user = useAuthStore((state) => state.user);

  return (
    <ScreenContainer>
      <HeroSection
        greeting={`Hello, ${user.name} 👋`}
        userName={user.name}
      />

      <FeatureBanner
        smallText="Smart Rate Advisor"
        title="Tomato prices rising"
        badge="+15%"
        illustration="🍅"
        onPress={() => navigation.navigate("Analysis")}
      />

      <MenuGrid
        title="Browse"
        items={[
          { label: "All Items", icon: "🛍️", onPress: () => {} },
          { label: "Favorites", icon: "❤️", onPress: () => {} },
          { label: "Cart", icon: "🛒", onPress: () => {}, badge: "3" },
        ]}
      />

      <PrimaryButton
        label="View All Listings"
        onPress={() => navigation.navigate("AllListings")}
      />
    </ScreenContainer>
  );
}
```

---

## Best Practices

### 1. **Always Use the Design System**

✅ **Do:**

```typescript
import { PrimaryButton, colors, typography } from "./FarmerDesignSystem";

<PrimaryButton label="Submit" onPress={handleSubmit} />
<Text style={typography.heading3}>Title</Text>
```

❌ **Don't:**

```typescript
<Pressable style={{ backgroundColor: '#10B981', padding: 16 }}>
  <Text style={{ fontSize: 18, fontWeight: '700' }}>Submit</Text>
</Pressable>
```

### 2. **Use Consistent Spacing**

✅ **Do:**

```typescript
import { spacing } from "./FarmerDesignSystem";

<View style={{ padding: spacing.lg, gap: spacing.md }} />
```

❌ **Don't:**

```typescript
<View style={{ padding: 16, gap: 12 }} />
```

### 3. **Combine Styles Properly**

✅ **Do:**

```typescript
<Text style={[typography.heading4, { color: colors.primary }]}>
  Title
</Text>
```

❌ **Don't:**

```typescript
<Text style={{ fontSize: 20, fontWeight: '700', color: '#10B981' }}>
  Title
</Text>
```

### 4. **Use Semantic Colors**

✅ **Do:**

```typescript
<Text style={{ color: colors.danger }}>Error message</Text>
<Text style={{ color: colors.success }}>Success message</Text>
<Text style={{ color: colors.warning }}>Warning message</Text>
```

❌ **Don't:**

```typescript
<Text style={{ color: '#EF4444' }}>Error</Text>
<Text style={{ color: '#10B981' }}>Success</Text>
```

### 5. **Build Screens with Components**

✅ **Do:**

```typescript
<ScreenContainer>
  <SectionHeader title="Title" />
  <Card>Content</Card>
  <PrimaryButton label="Action" onPress={handler} />
</ScreenContainer>
```

❌ **Don't:**

```typescript
<ScrollView>
  <View>
    <Text>Title</Text>
  </View>
  <View>
    <Text>Content</Text>
  </View>
</ScrollView>
```

### 6. **Handle Empty and Error States**

Always show proper empty/error states:

```typescript
if (isLoading) return <ScreenContainer>Loading...</ScreenContainer>;
if (error) {
  return (
    <EmptyState
      icon="⚠️"
      title="Error"
      message="Failed to load"
      action={() => refetch()}
      actionLabel="Retry"
    />
  );
}
if (data.length === 0) {
  return (
    <EmptyState
      icon="📭"
      title="No items"
      message="Add your first item"
      action={handleCreate}
      actionLabel="Create"
    />
  );
}
```

### 7. **Test Accessibility**

- Use proper color contrast (WCAG AA minimum)
- Ensure touch targets are at least 48x48pt
- Use semantic component names
- Test with screen readers

### 8. **Responsive Design**

The design system handles responsiveness automatically:

```typescript
// Cards, buttons, and grid items adapt to screen size
<StatCardsGrid cards={stats} /> // Always optimal layout
<MenuGrid items={items} />      // Always 3 columns on mobile
<PrimaryButton label="Action" />// Always full width
```

---

## Screens Updated with Design System

1. ✅ **FarmerHomeScreen** - Hero, stats, banner, menu grid
2. ✅ **FarmerFarmsScreen** - Section header, cards, empty state
3. ✅ **StorageFacilitiesScreen** - Search, facility cards, filters
4. ✅ **FarmerCropsScreen** - Crop cards with emoji icons
5. ✅ **MarketplaceScreen** - Listing cards with pricing
6. ✅ **NotificationsScreen** - Notification cards with type indicators

---

## Extending the Design System

To add new components:

1. **Add to `FarmerDesignSystem.tsx`**:

```typescript
export function MyNewComponent({ prop1, prop2 }) {
  return (
    <View style={styles.myComponent}>
      {/* Component code */}
    </View>
  );
}
```

2. **Add styles**:

```typescript
const styles = StyleSheet.create({
  myComponent: {
    // Styles using colors, typography, spacing
  },
});
```

3. **Export from the file**:

```typescript
// Already at the top of the file
export function MyNewComponent(...) { ... }
```

4. **Use in screens**:

```typescript
import { MyNewComponent } from "./FarmerDesignSystem";
```

---

## Color Reference Chart

| Name           | Hex     | Use Case              |
| -------------- | ------- | --------------------- |
| Primary        | #10B981 | Main actions, success |
| Primary Light  | #D1FAE5 | Backgrounds, hover    |
| Primary Dark   | #047857 | Active/pressed states |
| Secondary      | #3B82F6 | Alternative actions   |
| Success        | #10B981 | Positive feedback     |
| Warning        | #F59E0B | Cautions, alerts      |
| Danger         | #EF4444 | Destructive actions   |
| Info           | #3B82F6 | Information           |
| White          | #FFFFFF | Card backgrounds      |
| Surface        | #F8FAFC | Screen background     |
| Border         | #E2E8F0 | Dividers, borders     |
| Text Primary   | #1F2937 | Main text             |
| Text Secondary | #6B7280 | Secondary text        |
| Text Muted     | #9CA3AF | Tertiary text         |

---

## Typography Reference Chart

| Style      | Size | Weight | Use Case        |
| ---------- | ---- | ------ | --------------- |
| Heading 1  | 32px | 800    | Page titles     |
| Heading 2  | 28px | 800    | Section titles  |
| Heading 3  | 24px | 700    | Card titles     |
| Heading 4  | 20px | 700    | Subsections     |
| Body Large | 16px | 500    | Large content   |
| Body       | 14px | 500    | Standard text   |
| Body Small | 12px | 500    | Small content   |
| Label      | 12px | 600    | Form labels     |
| Caption    | 11px | 600    | Hints, captions |

---

## Performance Tips

1. **Use React.memo for list items** to prevent unnecessary re-renders
2. **Memoize callbacks** with useCallback when passed to components
3. **Use FlatList** instead of map for long lists
4. **Avoid inline style objects** - use StyleSheet.create()
5. **Import only what you need** from FarmerDesignSystem

---

## Support & Questions

For questions or suggestions about the design system:

1. Check existing screens for usage examples
2. Review this documentation
3. Look at the component signatures in `FarmerDesignSystem.tsx`
4. Follow the "Best Practices" section

---

**Last Updated:** October 2026  
**Design System Version:** 1.0.0  
**Maintained by:** Development Team
