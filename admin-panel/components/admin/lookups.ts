"use client";

import { useMemo } from "react";
import type {
  AdminData,
  Booking,
  Buyer,
  Driver,
  Facility,
  Farmer,
  Fpo,
  Order,
  ProduceLot,
  StorageOwner,
  Transporter,
  Transport,
  Vehicle,
} from "@/lib/data";

export type Lookups = {
  farmer: (id: string) => Farmer | undefined;
  farmerName: (id: string) => string;
  buyer: (id: string) => Buyer | undefined;
  buyerName: (id: string) => string;
  owner: (id: string) => StorageOwner | undefined;
  facility: (id: string) => Facility | undefined;
  facilityName: (id: string) => string;
  transporter: (id: string) => Transporter | undefined;
  transporterName: (id: string) => string;
  fpo: (id: string) => Fpo | undefined;
  vehicle: (id: string) => Vehicle | undefined;
  driver: (id: string) => Driver | undefined;
  lot: (id: string) => ProduceLot | undefined;
  order: (id: string) => Order | undefined;
  booking: (id: string) => Booking | undefined;
  transport: (id: string) => Transport | undefined;
  sellerName: (type: "Farmer" | "FPO", id: string) => string;
};

export function useLookups(data: AdminData): Lookups {
  return useMemo(() => {
    const farmers = new Map(data.farmers.map((r) => [r.id, r]));
    const buyers = new Map(data.buyers.map((r) => [r.id, r]));
    const owners = new Map(data.storageOwners.map((r) => [r.id, r]));
    const facilities = new Map(data.facilities.map((r) => [r.id, r]));
    const transporters = new Map(data.transporters.map((r) => [r.id, r]));
    const fpos = new Map(data.fpos.map((r) => [r.id, r]));
    const vehicles = new Map(data.vehicles.map((r) => [r.id, r]));
    const drivers = new Map(data.drivers.map((r) => [r.id, r]));
    const lots = new Map(data.lots.map((r) => [r.id, r]));
    const orders = new Map(data.orders.map((r) => [r.id, r]));
    const bookings = new Map(data.bookings.map((r) => [r.id, r]));
    const transports = new Map(data.transports.map((r) => [r.id, r]));

    return {
      farmer: (id) => farmers.get(id),
      farmerName: (id) => farmers.get(id)?.name ?? "—",
      buyer: (id) => buyers.get(id),
      buyerName: (id) => buyers.get(id)?.company ?? "—",
      owner: (id) => owners.get(id),
      facility: (id) => facilities.get(id),
      facilityName: (id) => facilities.get(id)?.name ?? "—",
      transporter: (id) => transporters.get(id),
      transporterName: (id) => transporters.get(id)?.company ?? "—",
      fpo: (id) => fpos.get(id),
      vehicle: (id) => vehicles.get(id),
      driver: (id) => drivers.get(id),
      lot: (id) => lots.get(id),
      order: (id) => orders.get(id),
      booking: (id) => bookings.get(id),
      transport: (id) => transports.get(id),
      sellerName: (type, id) =>
        type === "FPO" ? (fpos.get(id)?.name ?? "—") : (farmers.get(id)?.name ?? "—"),
    };
  }, [data]);
}
