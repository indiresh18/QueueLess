const http = require("node:http");
const fs = require("node:fs");
const { readQueueData, writeQueueData, dataFile, ensureDataFile } = require("./fileOperations");

const PORT = 5000;
const ALLOWED_COUNTERS = ["A", "B"];
const SERVICE_MINUTES = 5;

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "http://localhost:5173",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(data));
}

// Collect request chunks into a Buffer, then parse the complete JSON body.
function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    const MAX_BODY_SIZE = 1_000_000;

    req.on("data", (chunk) => {
      totalBytes += chunk.length;

      if (totalBytes > MAX_BODY_SIZE) {
        reject(new Error("Request body is too large."));
        req.destroy();
        return;
      }

      chunks.push(chunk);
    });

    req.on("end", () => {
      const bodyBuffer = Buffer.concat(chunks);
      if (bodyBuffer.length === 0) return resolve({});

      try {
        resolve(JSON.parse(bodyBuffer.toString("utf8")));
      } catch {
        reject(new Error("Request body must contain valid JSON."));
      }
    });

    req.on("error", reject);
  });
}

function getCounter(data, counterId) {
  if (!ALLOWED_COUNTERS.includes(counterId) || !data.counters[counterId]) {
    return null;
  }
  return data.counters[counterId];
}

async function handleRequest(req, res) {
  // CORS preflight request from the Vite frontend.
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "http://localhost:5173",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    return res.end();
  }

  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  try {
    if (req.method === "GET" && pathname === "/api/queue") {
      const data = await readQueueData();
      return sendJson(res, 200, data);
    }

    if (req.method === "POST" && pathname === "/api/tokens") {
      const body = await readRequestBody(req);
      const customerName = String(body.name || "").trim();
      const counterId = String(body.counterId || "A");

      if (!customerName) {
        return sendJson(res, 400, { message: "Please enter the customer's name." });
      }
      if (customerName.length > 50) {
        return sendJson(res, 400, { message: "Name must be 50 characters or fewer." });
      }

      const data = await readQueueData();
      const counter = getCounter(data, counterId);
      if (!counter) {
        return sendJson(res, 404, { message: "Counter not found." });
      }

      const token = `${counterId}${String(data.nextNumber).padStart(3, "0")}`;
      data.nextNumber += 1;

      const newCustomer = {
        id: `${Date.now()}-${data.nextNumber}`,
        token,
        name: customerName,
        createdAt: new Date().toISOString(),
        status: "waiting"
      };

      counter.waiting.push(newCustomer);
      await writeQueueData(data);

      return sendJson(res, 201, {
        message: "Token generated successfully.",
        customer: newCustomer,
        data
      });
    }

    if (req.method === "POST" && pathname.startsWith("/api/counters/") && pathname.endsWith("/next")) {
      const counterId = pathname.split("/")[3];
      const data = await readQueueData();
      const counter = getCounter(data, counterId);

      if (!counter) {
        return sendJson(res, 404, { message: "Counter not found." });
      }

      // Mark the previous serving customer as completed.
      if (counter.serving) {
        counter.serving.status = "completed";
        counter.completed.push(counter.serving);
      }

      // Move the first waiting customer into the serving position.
      counter.serving = counter.waiting.shift() || null;
      if (counter.serving) counter.serving.status = "serving";

      await writeQueueData(data);
      return sendJson(res, 200, {
        message: counter.serving
          ? `Now serving ${counter.serving.token}.`
          : "There are no customers waiting.",
        data
      });
    }

    if (req.method === "GET" && pathname === "/api/export") {
      await ensureDataFile();

      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="queueless-queue-data.json"',
        "Access-Control-Allow-Origin": "http://localhost:5173"
      });

      // Stream the JSON file instead of reading the entire file into memory.
      const fileStream = fs.createReadStream(dataFile);
      fileStream.on("error", () => {
        if (!res.headersSent) sendJson(res, 500, { message: "Could not export queue data." });
        else res.destroy();
      });
      fileStream.pipe(res);
      return;
    }

    return sendJson(res, 404, { message: "Route not found." });
  } catch (error) {
    console.error(error);

    if (error.message.includes("valid JSON") || error.message.includes("too large")) {
      return sendJson(res, 400, { message: error.message });
    }

    return sendJson(res, 500, { message: "Something went wrong on the server." });
  }
}

const server = http.createServer(handleRequest);

ensureDataFile().then(() => {
  server.listen(PORT, () => {
    console.log(`QueueLess backend running at http://localhost:${PORT}`);
  });
}).catch((error) => {
  console.error("Could not initialise queue data:", error);
});
