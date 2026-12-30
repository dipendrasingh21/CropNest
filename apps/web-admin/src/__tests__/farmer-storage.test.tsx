import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BookStorage } from "../components/BookStorage";
import { FindNearbyStorage } from "../components/FindNearbyStorage";

describe("farmer storage components", () => {
  it("filters the nearby facilities by storage type", () => {
    render(<FindNearbyStorage />);

    fireEvent.click(screen.getByRole("button", { name: "Dry warehouse" }));

    expect(screen.getByRole("heading", { name: "Braj Grain Warehouse" })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Mathura Agri Cold Hub" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("1 facility found")).toBeInTheDocument();
  });

  it("calculates and submits the estimated booking for the selected quantity", () => {
    const onSubmit = vi.fn();
    render(<BookStorage onSubmit={onSubmit} />);

    const quantity = screen.getByLabelText("How much?");
    fireEvent.change(quantity, { target: { value: "1" } });
    expect(screen.getByText("₹11,900")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /request storage/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        facilityId: "mathura-agri-cold-hub",
        cropId: "potato",
        quantityTonnes: 1,
        durationDays: 14,
        estimatedTotal: 11_900,
      }),
    );
  });

  it("prevents a request larger than the selected harvest", () => {
    render(<BookStorage />);

    fireEvent.change(screen.getByLabelText("How much?"), { target: { value: "4" } });

    expect(screen.getByRole("button", { name: /request storage/i })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("up to 3.5 tonnes");
  });
});
