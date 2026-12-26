import React from "react";
import { fireEvent, render } from "@testing-library/react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { CartScreen } from "../CartScreen";
import type { BuyerStackParamList } from "../../../navigation/BuyerNavigator";

const mockUseCartQuery = jest.fn();
const mockUpdate = jest.fn();
const mockRemove = jest.fn();
const mockClear = jest.fn();

jest.mock("../../../hooks/cart", () => ({
  useCartQuery: () => mockUseCartQuery(),
  useUpdateCartItemMutation: () => ({ mutate: mockUpdate, error: null }),
  useRemoveCartItemMutation: () => ({ mutate: mockRemove, error: null }),
  useClearCartMutation: () => ({ mutate: mockClear, isPending: false, error: null }),
}));

const navigation = { navigate: jest.fn() } as unknown as NativeStackScreenProps<
  BuyerStackParamList,
  "Cart"
>["navigation"];

describe("CartScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows the empty cart state", () => {
    mockUseCartQuery.mockReturnValue({ isLoading: false, isError: false, data: { items: [] } });
    const screen = render(
      <CartScreen navigation={navigation} route={{ key: "cart", name: "Cart" }} />,
    );
    expect(screen.getByText("No items in your cart")).toBeTruthy();
  });

  it("renders server totals and updates quantity", () => {
    mockUseCartQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        id: "cart-1",
        subtotal: "25.00",
        total: "25.00",
        items: [
          {
            id: "item-1",
            listingId: "listing-1",
            quantityKg: "2.000",
            pricePerKg: "12.50",
            itemSubtotal: "25.00",
            listing: {
              id: "listing-1",
              lotId: "lot-1",
              availableQuantityKg: "10.000",
              crop: { id: "crop-1", name: "Apple" },
            },
          },
        ],
      },
    });
    const screen = render(
      <CartScreen navigation={navigation} route={{ key: "cart", name: "Cart" }} />,
    );
    expect(screen.getAllByText("₹25.00").length).toBe(2);
    fireEvent.press(screen.getByLabelText("Increase Apple quantity"));
    expect(mockUpdate).toHaveBeenCalledWith({ itemId: "item-1", quantityKg: 3 });
    fireEvent.press(screen.getByText("Remove"));
    expect(mockRemove).toHaveBeenCalledWith("item-1");
  });
});
