# QueueLess — single-panel queue management system

A beginner-friendly learning project built with React + Core Node.js.

## Requirements
- Node.js 18+
- npm

## Run the backend
Open a terminal:
```bash
cd backend
npm install
npm start
```
Backend runs at http://localhost:5000.

## Run the frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the Vite URL shown in the terminal (usually http://localhost:5173).

## What it includes
- Add a customer to a selected counter's queue
- Generate a token
- View the currently serving token and waiting list
- Call the next customer
- View queue statistics and estimated waiting time
- Export queue data as a JSON file

## Learning notes
- `http` creates the server and handles routes.
- `fs/promises` reads and writes the JSON data file.
- `Buffer` collects incoming request data before parsing JSON.
- `createReadStream` streams the export file to the browser.
- `path` builds a safe path to the local data file.

This is a local learning prototype, not a production-ready queue system. It has no authentication, database, multi-user locking, or real-time push updates. Refresh the dashboard or use the Refresh button to see changes made from another browser.

# QueueLess
QueueLess is a smart queue management system built with React.js and Core Node.js. It allows users to generate tokens, manage multiple service counters, track waiting queues, and view estimated waiting times, making queue management simpler and more efficient.

