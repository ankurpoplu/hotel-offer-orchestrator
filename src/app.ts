import express from "express";
import bodyParser from "body-parser";
import { Connection, WorkflowClient } from "@temporalio/client";
import { hotelOrchestrator } from "./workflows/hotelOrchestrator.workflow"; // only for types in TS; in runtime we use Temporal client
import { getDedupedCity, healthCheck } from "./activities/cache.activity";
import { v4 as uuidv4 } from "uuid";

const app = express();
app.use(bodyParser.json());

const port = process.env.PORT || 3000;

// --- Mock suppliers ---
const supplierAData = [
    { hotelId: "a1", name: "Holtin", price: 6000, city: "delhi", commissionPct: 10 },
    { hotelId: "a2", name: "Radison", price: 5900, city: "delhi", commissionPct: 13 },
    { hotelId: "a3", name: "Green Park", price: 3200, city: "mumbai", commissionPct: 8 }
];

const supplierBData = [
    { hotelId: "b1", name: "Holtin", price: 5340, city: "delhi", commissionPct: 20 },
    { hotelId: "b2", name: "Sunrise", price: 4100, city: "delhi", commissionPct: 12 },
    { hotelId: "b3", name: "Green Park", price: 3000, city: "mumbai", commissionPct: 9 }
];

app.get("/supplierA/hotels", (req, res) => {
    const city = (req.query.city || "").toString().toLowerCase();
    const filtered = supplierAData.filter(h => h.city.toLowerCase() === city);
    // simulate slight delay
    setTimeout(() => res.json(filtered), 100);
});

app.get("/supplierB/hotels", (req, res) => {
    const city = (req.query.city || "").toString().toLowerCase();
    const filtered = supplierBData.filter(h => h.city.toLowerCase() === city);
    setTimeout(() => res.json(filtered), 150);
});

// --- Health check endpoint ---
app.get("/health", async (req, res) => {
    const cache = await healthCheck(); // { redis: boolean }
    const suppliersHealthy = true; // since they are local mocks, mark healthy. In production you'd ping actual suppliers.
    res.json({
        service: "hotel-offer-orchestrator",
        suppliers: {
            supplierA: true,
            supplierB: true
        },
        redis: cache.redis
    });
});

// --- API: GET /api/hotels?city=delhi&minPrice=&maxPrice= ---
app.get("/api/hotels", async (req, res) => {
    const city = (req.query.city || "").toString();
    if (!city) return res.status(400).json({ error: "city is required" });

    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;

    try {
        // Start Temporal workflow to orchestrate supplier calls
        // Connect to Temporal, start workflow
        const connection = await Connection.connect();
        const client = new WorkflowClient({ connection });
        const run = await client.start("hotelOrchestrator", {
            taskQueue: "HOTEL_TASK_QUEUE",
            workflowId: `hotel-${city}-${uuidv4()}`,
            args: [city]
        });

        // Wait for workflow result
        const result = await run.result();
        // returns HotelResponse[]
        // If Redis has filtering logic, attempt to fetch filtered from Redis
        if (typeof minPrice === "number" || typeof maxPrice === "number") {
            const cachedFiltered = await getDedupedCity(city, minPrice, maxPrice);
            // if cache exists and non-empty, return cachedFiltered, else filter result
            if (cachedFiltered && cachedFiltered.length > 0) {
                return res.json(cachedFiltered);
            }
            const filtered = result.filter((h:any) => {
                if (typeof minPrice === "number" && h.price < minPrice) return false;
                if (typeof maxPrice === "number" && h.price > maxPrice) return false;
                return true;
            });
            return res.json(filtered);
        }

        // no price filter, return result as-is
        return res.json(result);
    } catch (err) {
        console.error("Error in /api/hotels:", err);
        return res.status(500).json({ error: "internal error", details: String(err) });
    }
});

export default app;
