# Design System Quick Start Guide

## 🚀 Get Started in 60 Seconds

### 1. Import What You Need

```typescript
import {
  ScreenContainer,
  SectionHeader,
  Card,
  PrimaryButton,
  EmptyState,
  colors,
  typography,
  spacing,
} from "./FarmerDesignSystem";
```

### 2. Wrap Your Screen

```typescript
<ScreenContainer>
  {/* Your content here */}
</ScreenContainer>
```

### 3. Add Header

```typescript
<SectionHeader
  title="Your Title"
  subtitle="Your subtitle"
/>
```

### 4. Build Your Layout

```typescript
{loading ? (
  <View style={{ marginTop: 48 }}>Loading...</View>
) : error ? (
  <EmptyState
    icon="⚠️"
    title="Error"
    message="Failed to load"
    action={retry}
    actionLabel="Try Again"
  />
) : data.length === 0 ? (
  <EmptyState
    icon="📭"
    title="Empty"
    message="No items yet"
    action={create}
    actionLabel="Create"
  />
) : (
  <View>
    {data.map((item) => (
      <Card key={item.id} onPress={() => navigate(item.id)}>
        <Text style={typography.heading4}>{item.name}</Text>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          {item.description}
        </Text>
      </Card>
    ))}
  </View>
)}
```

---

## 🎨 Color Usage Cheat Sheet

```typescript
// ✅ Use this
<Text style={{ color: colors.primary }}>Action text</Text>
<Text style={{ color: colors.danger }}>Error message</Text>
<Text style={{ color: colors.success }}>Success message</Text>
<Text style={{ color: colors.textSecondary }}>Secondary text</Text>
<View style={{ backgroundColor: colors.surface }}>Background</View>
<View style={{ backgroundColor: colors.white }}>White card</View>
<View style={{ borderColor: colors.border }}>Border</View>

// ❌ Don't do this
<Text style={{ color: '#10B981' }}>Not recommended</Text>
<Text style={{ color: '#EF4444' }}>Hardcoded color</Text>
```

---

## 📝 Typography Cheat Sheet

```typescript
// ✅ Use this
<Text style={typography.heading1}>Large title</Text>
<Text style={typography.heading2}>Section title</Text>
<Text style={typography.heading3}>Card title</Text>
<Text style={typography.heading4}>Subsection</Text>
<Text style={typography.body}>Normal text</Text>
<Text style={typography.bodySmall}>Small text</Text>
<Text style={typography.label}>Form label</Text>
<Text style={typography.caption}>Help text</Text>

// Combine styles
<Text style={[typography.heading4, { color: colors.primary }]}>
  Styled title
</Text>

// ❌ Don't do this
<Text style={{ fontSize: 20, fontWeight: '700' }}>Title</Text>
```

---

## 📏 Spacing Cheat Sheet

```typescript
// ✅ Use this
<View style={{ padding: spacing.lg }} />
<View style={{ margin: spacing.md }} />
<View style={{ gap: spacing.sm }} />
<View style={{ marginTop: spacing.xl }} />

// ❌ Don't do this
<View style={{ padding: 16 }} />
<View style={{ gap: 12 }} />
```

---

## 🔘 Button Variants

```typescript
// Primary (Green)
<PrimaryButton
  label="Add Item"
  onPress={handleAdd}
  icon="➕"
  disabled={false}
  loading={false}
/>

// Secondary (Light Green)
<SecondaryButton
  label="Refresh"
  onPress={handleRefresh}
  icon="🔄"
/>

// Danger (Red)
<DangerButton
  label="Delete"
  onPress={handleDelete}
  icon="🗑️"
/>

// Ghost (Outline)
<GhostButton
  label="Cancel"
  onPress={handleCancel}
/>
```

---

## 🎫 Card Usage

```typescript
// Simple card
<Card>
  <Text style={typography.heading4}>Title</Text>
  <Text style={[typography.body, { color: colors.textSecondary }]}>
    Content
  </Text>
</Card>

// Clickable card
<Card onPress={() => navigate()}>
  <Text style={typography.heading4}>Title</Text>
</Card>

// Custom padding
<Card padding={spacing.xl}>
  <Text>Custom padded content</Text>
</Card>
```

---

## 📱 Stat Cards

```typescript
import { StatCardsGrid } from "./FarmerDesignSystem";

const stats = [
  { title: "Total", value: "₹45,000", icon: "💰" },
  { title: "Stored", value: "12T", icon: "🏢" },
  { title: "Bookings", value: "2", icon: "📅" },
  { title: "Trend", value: "+15%", icon: "📈" },
];

<StatCardsGrid cards={stats} />
```

---

## 🔍 Input Fields

```typescript
import { InputField } from "./FarmerDesignSystem";

<InputField
  label="Search"
  placeholder="Type to search..."
  value={search}
  onChangeText={setSearch}
  icon="🔍"
  error={error}
/>

<InputField
  label="Email"
  value={email}
  onChangeText={setEmail}
  keyboardType="email-address"
/>

<InputField
  label="Password"
  value={password}
  onChangeText={setPassword}
  secureTextEntry={true}
  icon="🔒"
/>
```

---

## 🎯 Menu Grid

```typescript
import { MenuGrid } from "./FarmerDesignSystem";

const items = [
  { label: "Farms", icon: "🌾", onPress: () => navigate("Farms") },
  { label: "Storage", icon: "🏢", onPress: () => navigate("Storage") },
  { label: "Market", icon: "🛍️", onPress: () => navigate("Market"), badge: "3" },
];

<MenuGrid title="Quick Access" items={items} />
```

---

## 🚀 Feature Banner

```typescript
import { FeatureBanner } from "./FarmerDesignSystem";

<FeatureBanner
  smallText="Smart Rate Advisor"
  title="Tomato prices rising"
  subtitle="Best time to sell"
  badge="+15%"
  illustration="🍅"
  actionText="View Analysis →"
  onPress={() => navigate("Analysis")}
  color={colors.primary}
/>
```

---

## 📭 Empty States

```typescript
import { EmptyState } from "./FarmerDesignSystem";

// With action
<EmptyState
  icon="🌾"
  title="No farms"
  message="Add your first farm to get started"
  action={() => navigate("CreateFarm")}
  actionLabel="Add Farm"
/>

// Without action
<EmptyState
  icon="📭"
  title="No results"
  message="Try adjusting your search criteria"
/>

// Error state
<EmptyState
  icon="⚠️"
  title="Error loading"
  message="Something went wrong"
  action={() => refetch()}
  actionLabel="Try Again"
/>
```

---

## ✂️ Common Patterns

### Pattern 1: List with Search

```typescript
export function ListScreen() {
  const [search, setSearch] = useState("");
  const { data, isLoading, error } = useQuery();

  const filtered = (data || []).filter(item =>
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <ScreenContainer>
      <SectionHeader title="Items" />
      <InputField
        label="Search"
        value={search}
        onChangeText={setSearch}
        icon="🔍"
      />
      {filtered.length === 0 ? (
        <EmptyState icon="📭" title="No results" message="Try searching for something else" />
      ) : (
        filtered.map(item => <ItemCard key={item.id} item={item} />)
      )}
    </ScreenContainer>
  );
}
```

### Pattern 2: Hero + Stats + Banner

```typescript
export function DashboardScreen() {
  const user = useAuthStore(s => s.user);

  return (
    <ScreenContainer>
      <HeroSection greeting={`Hello, ${user.name} 👋`} userName={user.name} />
      <StatCardsGrid cards={stats} />
      <FeatureBanner {...bannerProps} />
      <MenuGrid items={menuItems} />
    </ScreenContainer>
  );
}
```

### Pattern 3: Cards List

```typescript
export function CardsListScreen() {
  return (
    <ScreenContainer>
      <SectionHeader title="Items" />
      <PrimaryButton label="Add New" onPress={create} />
      {items.map(item => (
        <Card key={item.id} onPress={() => navigate(item.id)}>
          <Text style={typography.heading4}>{item.title}</Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            {item.description}
          </Text>
        </Card>
      ))}
    </ScreenContainer>
  );
}
```

---

## 🎯 Component Tree Example

```
ScreenContainer (scrollable background)
├── HeroSection (greeting + avatar)
├── StatCardsGrid (2x2 metrics)
│  └── StatCard x4
├── FeatureBanner (promotional)
├── SectionHeader (title + subtitle)
├── InputField (search with icon)
├── View (content area)
│  └── Card x multiple
│     ├── Icon/Avatar
│     ├── Text (heading)
│     ├── Text (body)
│     └── Text (action)
└── PrimaryButton (CTA)
```

---

## 🐛 Debugging Tips

### Component Not Showing?
- Check if it's wrapped in `<ScreenContainer>`
- Verify imports from `FarmerDesignSystem`
- Check console for TypeScript errors

### Styling Not Applied?
- Use `colors` and `typography` from the system
- Don't override with inline styles
- Check if StyleSheet.create is used

### Layout Issues?
- Use `spacing` for all margins/padding
- Use `gap` instead of margins between items
- Remember StatCard is 2 columns, MenuItem is 3

### Button Not Working?
- Verify `onPress` function exists
- Check if button is not `disabled`
- Ensure `loading` state is handled

---

## 📚 Reference Sheets

### Color Names
- primary, primaryLight, primaryDark
- secondary, secondaryLight
- success, warning, danger, info
- white, surface, surfaceLight, border
- textPrimary, textSecondary, textMuted, textInverse

### Typography Names
- heading1, heading2, heading3, heading4
- bodyLarge, body, bodySmall
- label, caption

### Spacing Names
- xs (4px), sm (8px), md (12px)
- lg (16px), xl (20px)
- xxl (24px), xxxl (32px)

---

## 🎓 Learn More

For complete details, see:
- **DESIGN_SYSTEM.md** - Full documentation
- **FarmerHomeScreen.tsx** - Real-world example
- **FarmerDesignSystem.tsx** - Component source code

---

## ✅ Checklist for New Screens

Before shipping a new screen:

- [ ] Using `ScreenContainer` wrapper
- [ ] Using `SectionHeader` or hero section
- [ ] Using design system colors (no hardcoded hex)
- [ ] Using typography system (no inline fontSize)
- [ ] Using spacing constants (no magic numbers)
- [ ] Proper empty states for zero data
- [ ] Error state handling
- [ ] Loading state handling
- [ ] Buttons use primary/secondary/danger variants
- [ ] Cards have proper padding and gaps
- [ ] Text color uses semantic colors
- [ ] No unused imports
- [ ] TypeScript types defined
- [ ] Accessibility considerations
- [ ] Works on different screen sizes

---

**Happy building! 🚀**
