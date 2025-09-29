import { proxyActivities } from "@temporalio/workflow";
import type * as activities from "../activities/suppliers.activity";
import type * as cacheActivities from "../activities/cache.activity";
import { SupplierHotel, HotelResponse } from "../types";

const { fetchSupplierA, fetchSupplierB } = proxyActivities<typeof activities>({
  startToCloseTimeout: "1 minute",
});
const { saveDedupedCity } = proxyActivities<typeof cacheActivities>({
  startToCloseTimeout: "1 minute",
});

export async function hotelOrchestrator(city: string): Promise<HotelResponse[]> {
  // run supplier calls in parallel (activities)
  const [aList, bList] = await Promise.all([
    fetchSupplierA(city).catch(() => [] as SupplierHotel[]),
    fetchSupplierB(city).catch(() => [] as SupplierHotel[]),
  ]);

  // build map by hotel name (case-insensitive)
  const map = new Map<string, HotelResponse>();

  const processList = (list: SupplierHotel[]) => {
    for (const h of list) {
      const key = h.name.trim().toLowerCase();
      const existing = map.get(key);
      const wrapped: HotelResponse = {
        name: h.name,
        price: h.price,
        supplier: h.supplier ?? "Unknown",
        commissionPct: h.commissionPct ?? 0,
      };
      if (!existing) {
        map.set(key, wrapped);
      } else {
        // pick cheaper price
        if (wrapped.price < existing.price) {
          map.set(key, wrapped);
        }
      }
    }
  };

  processList(aList);
  processList(bList);

  const result = Array.from(map.values());

  // persist to Redis via an activity
  await saveDedupedCity(city, result).catch(() => {
    // swallow errors from caching (non-fatal)
  });

  return result;
}
