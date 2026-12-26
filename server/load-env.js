import dotenv from "dotenv";
import path from "path";
import tls from "node:tls";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
dotenv.config({ path: path.join(root, ".env") });

// Windows antivirus / school networks often intercept HTTPS. Node then rejects
// Stripe and Flutterwave unless the system certificate store is included.
try {
  const bundled = tls.getCACertificates("default");
  const system = tls.getCACertificates("system");
  tls.setDefaultCACertificates([...bundled, ...system]);
} catch (err) {
  console.warn("Could not load system CA certificates:", err.message);
}
