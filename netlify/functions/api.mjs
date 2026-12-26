import serverless from "serverless-http";
import { createApp } from "../../server/app.js";

const app = createApp();

export const handler = serverless(app, {
  request(req, event) {
    let path = event.path || "/";
    path = path.replace(/^\/\.netlify\/functions\/api/, "") || "/";
    if (!path.startsWith("/api")) {
      path = `/api${path.startsWith("/") ? path : `/${path}`}`;
    }
    const params = event.queryStringParameters;
    const qs = params ? new URLSearchParams(params).toString() : "";
    req.url = qs ? `${path}?${qs}` : path;
  },
});
