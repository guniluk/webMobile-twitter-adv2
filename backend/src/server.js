import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import { Server } from "socket.io";
import http from "http";

process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT EXCEPTION:", err);
});
process.on("unhandledRejection", (err) => {
  console.error("UNHANDLED REJECTION:", err);
});

import { arcjetMiddleware } from "./middleware/arcjet.middleware.js";

import ENV from "./config/env.js";
import dbConnect from "./config/dbConnect.js";

import userRouter from "./routes/user.route.js";
import postRouter from "./routes/post.route.js";
import notificationRouter from "./routes/notification.route.js";
import commentRouter from "./routes/comment.route.js";
import messageRouter from "./routes/message.route.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.set("io", io);

const userSockets = {};
const onlineUsers = new Set();

io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);

  socket.on("register_user", (userId) => {
    if (!userId) return;
    socket.userId = userId;
    userSockets[userId] = socket.id;
    onlineUsers.add(userId);
    console.log(`User registered: ${userId} with socket: ${socket.id}`);
    io.emit("get_online_users", Array.from(onlineUsers));
  });

  socket.on("join_room", (roomId) => {
    if (!roomId) return;
    socket.join(roomId);
    console.log(`Socket ${socket.id} joined room: ${roomId}`);
  });

  socket.on("leave_room", (roomId) => {
    if (!roomId) return;
    socket.leave(roomId);
    console.log(`Socket ${socket.id} left room: ${roomId}`);
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
    if (socket.userId) {
      delete userSockets[socket.userId];
      onlineUsers.delete(socket.userId);
      io.emit("get_online_users", Array.from(onlineUsers));
    }
  });
});

app.use(cors());
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));
app.use(clerkMiddleware({
  publishableKey: ENV.CLERK_PUBLISHABLE_KEY,
  secretKey: ENV.CLERK_SECRET_KEY,
}));
app.use(arcjetMiddleware);

// DB 연결 보장 미들웨어 (특히 Vercel Serverless 환경의 콜드 스타트 대응)
app.use(async (req, res, next) => {
  try {
    await dbConnect();
    next();
  } catch (error) {
    next(new Error(`Database connection failed: ${error.message}`));
  }
});

//ping to vercel
app.get("/", (req, res) => {
  res.status(200).json({
    message: "Express 백엔드 서버가 Vercel에서 정상 작동 중입니다!",
    status: "Healthy",
  });
});

app.use("/api/users", userRouter);
app.use("/api/posts", postRouter);
app.use("/api/comments", commentRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/messages", messageRouter);

//err handling middleware
app.use((err, req, res, next) => {
  console.log(err);
  const message = err.message || "Internal Server Error";
  res.status(500).json({ message });
});

const startServer = async () => {
  try {
    await dbConnect();

    //listen to port if not production, for vercel
    if (ENV.NODE_ENV !== "production") {
      server.listen(ENV.PORT, () => {
        console.log(`Server is running on port ${ENV.PORT}`);
      });
    }
  } catch (error) {
    console.error("Failed to start server / connect to database:", error);
    if (ENV.NODE_ENV !== "production") {
      process.exit(1);
    }
  }
};

startServer();

//export for vercel
export default app;
