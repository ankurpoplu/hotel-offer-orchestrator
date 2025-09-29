import { Worker } from "@temporalio/worker";
import path from "path";

async function runWorker() {
  const worker = await Worker.create({
    workflowsPath: path.join(__dirname, "workflows"),
    activities: {
      // import activities
      fetchSupplierA: (await import("./activities/suppliers.activity.js")).fetchSupplierA,
      fetchSupplierB: (await import("./activities/suppliers.activity.js")).fetchSupplierB,
      saveDedupedCity: (await import("./activities/cache.activity.js")).saveDedupedCity,
    },
    taskQueue: "HOTEL_TASK_QUEUE",
  });

  console.log("Starting Temporal worker...");
  await worker.run();
}

runWorker().catch((err) => {
  console.error("Worker failed:", err);
  process.exit(1);
});
