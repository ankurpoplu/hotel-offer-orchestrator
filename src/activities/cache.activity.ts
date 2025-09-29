import Redis from "ioredis";
import { HotelResponse } from "../types";

const redisUrl = {
  host: "127.0.0.1", // NOT "redis" if running outside Docker
  port: 6379,
};
const client = new Redis(redisUrl);

export async function saveDedupedCity(city: string, hotels: HotelResponse[]) {
  // store as JSON string at key 'hotels:<city>'
  const key = `hotels:${city.toLowerCase()}`;
  await client.set(key, JSON.stringify(hotels), "EX", 60 * 60 * 1); // 1 hour TTL
}

export async function getDedupedCity(city: string, minPrice?: number, maxPrice?: number): Promise<HotelResponse[]> {
  const key = `hotels:${city.toLowerCase()}`;
  const raw = await client.get(key);
  if (!raw) return [];
  let arr: HotelResponse[] = JSON.parse(raw);
  if (typeof minPrice === "number") arr = arr.filter(h => h.price >= minPrice);
  if (typeof maxPrice === "number") arr = arr.filter(h => h.price <= maxPrice);
  return arr;
}

export async function healthCheck(): Promise<{ redis: boolean }> {
  try {
    await client.ping();
    return { redis: true };
  } catch (e) {
    return { redis: false };
  }
}

export { client as redisClient };
