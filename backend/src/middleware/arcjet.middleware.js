import { aj } from "../config/arcjet.js";

export const arcjetMiddleware = async (req, res, next) => {
  try {
    const decision = await aj.protect(req, {
      requested: 1, //request consume 1 token
    });

    //check for denied request
    if (decision.isDenied()) {
      if (decision.reason.isRateLimit()) {
        return res.status(429).json({
          error: "TOO_MANY_REQUESTS",
          message: "Rate limit exceeded. Please try again later.",
        });
      } else if (decision.reason.isBot()) {
        return res.status(403).json({
          error: "BOT_DETECTED",
          message: "Blocked due to bot behavior",
        });
      } else {
        return res.status(403).json({
          error: "DENIED_BY_ARCJET",
          message: "Blocked by Arcjet",
        });
      }
    }

    //check for spoofed bots
    if (
      decision.results.some(
        (result) => result.reason.isBot() && result.reason.isSpoofed(),
      )
    ) {
      return res.status(403).json({
        error: "SPOOFED_BOT_DETECTED",
        message: "Blocked due to spoofed bot behavior",
      });
    }

    next();
  } catch (error) {
    console.error("Arcjet protection error:", error);
    //allow request but log error
    next();
  }
};
