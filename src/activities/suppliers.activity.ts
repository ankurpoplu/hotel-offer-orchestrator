import axios from "axios";
import { SupplierHotel } from "../types";

const DEFAULT_TIMEOUT = 4000; // ms

// When called from activities, call local server supplier endpoints.
// We assume server is accessible at process.env.APP_BASE_URL or http://localhost:3000
const base = process.env.APP_BASE_URL || "http://localhost:3000";

export async function fetchSupplierA(city: string): Promise<SupplierHotel[]> {
  const url = `${base}/supplierA/hotels?city=${encodeURIComponent(city)}`;
  const resp = await axios.get(url, { timeout: DEFAULT_TIMEOUT });
  return (resp.data || []).map((h: any) => ({ ...h, supplier: "Supplier A" }));
}

export async function fetchSupplierB(city: string): Promise<SupplierHotel[]> {
  const url = `${base}/supplierB/hotels?city=${encodeURIComponent(city)}`;
  const resp = await axios.get(url, { timeout: DEFAULT_TIMEOUT });
  return (resp.data || []).map((h: any) => ({ ...h, supplier: "Supplier B" }));
}
