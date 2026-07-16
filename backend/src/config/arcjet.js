import arcjet, { tokenBucket, shield, detectBot } from "@arcjet/node";
import ENV from "./env.js";

export const aj = arcjet({
  key: ENV.ARCJET_KEY || "ajkey_01000000000000000000000000",
  characteristics: ["ip.src"],
  rules: [
    shield({ mode: "LIVE" }),
    detectBot({
      mode: "LIVE",
      allow: ["CATEGORY:SEARCH_ENGINE"],
    }),
    tokenBucket({
      mode: "LIVE",
      refillRate: 30, // 30 requests per interval
      interval: 10,   // 10 seconds
      capacity: 50,   // 50 requests max
    }),
  ],
});
