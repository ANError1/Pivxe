import { cors } from "./cors.js";
import { handle } from "./handler.js";
import { json } from "./utils.js";

export default {
  async fetch(request, env, ctx) {
    let response;
    try {
      response = await handle(request, env, ctx);
    } catch (err) {
      response = json(
        { error: err.publicMessage || "Upstream request failed" },
        err.status || 502
      );
    }
    return cors(response, request, env);
  },
};
