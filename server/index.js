import { createApp } from "./app.js";

const app = createApp();
const PORT = Number(process.env.PORT || 8787);

const server = app.listen(PORT, () => {
  console.log(`Aggiestays payments API on http://localhost:${PORT}`);
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Close the other app, then run npm run dev again.`);
    process.exit(1);
  }
  throw err;
});
