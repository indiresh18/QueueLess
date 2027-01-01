const fs = require("node:fs/promises");
const path = require("node:path");

const dataFile = path.join(__dirname, "data", "queue.json");

async function ensureDataFile() {
  await fs.mkdir(path.dirname(dataFile), { recursive: true });

  try {
    await fs.access(dataFile);
  } catch {
    const initialData = {
      nextNumber: 1,
      counters: {
        A: { name: "Counter A", serving: null, waiting: [], completed: [] },
        B: { name: "Counter B", serving: null, waiting: [], completed: [] }
      }
    };
    await fs.writeFile(dataFile, JSON.stringify(initialData, null, 2));
  }
}

async function readQueueData() {
  await ensureDataFile();
  const contents = await fs.readFile(dataFile, "utf8");
  return JSON.parse(contents);
}

async function writeQueueData(data) {
  await ensureDataFile();
  await fs.writeFile(dataFile, JSON.stringify(data, null, 2));
}

module.exports = { dataFile, readQueueData, writeQueueData, ensureDataFile };
