require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const http = require("http");
const { Server } = require("socket.io");

const User = require("./models/User");
const GroupMessage = require("./models/GroupMessage");
const PrivateMessage = require("./models/PrivateMessage");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/public", express.static(path.join(__dirname, "public")));
app.use("/view", express.static(path.join(__dirname, "view")));

// landing
app.get("/", (req, res) => res.redirect("/view/login.html"));

// Mongo
mongoose
    .connect(process.env.MONGO_URI)
    .then(() => console.log("✅ MongoDB connected"))
    .catch((err) => console.error("Mongo error:", err));

// --- API: Signup ---
app.post("/api/signup", async (req, res) => {
    try {
        const { username, firstname, lastname, password } = req.body;
        const user = await User.create({ username, firstname, lastname, password });
        return res.json({ ok: true, user: { username: user.username } });
    } catch (err) {
        if (err && err.code === 11000) {
            return res.status(400).json({ ok: false, message: "Username already exists" });
        }
        return res.status(400).json({ ok: false, message: err.message || "Signup failed" });
    }
});

// --- API: Login ---
app.post("/api/login", async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username }).lean();

        if (!user) return res.status(401).json({ ok: false, message: "Invalid credentials" });
        if (user.password !== password) return res.status(401).json({ ok: false, message: "Invalid credentials" });

        return res.json({
            ok: true,
            user: { username: user.username, firstname: user.firstname, lastname: user.lastname }
        });
    } catch (err) {
        return res.status(500).json({ ok: false, message: "Login error" });
    }
});

// user list (for private chat dropdown)
app.get("/api/users", async (req, res) => {
    const users = await User.find({}, { username: 1, _id: 0 }).sort({ username: 1 }).lean();
    res.json({ ok: true, users: users.map((u) => u.username) });
});

// --- Socket.io user routing ---
const userToSocket = new Map(); // username -> socket.id
const socketToUser = new Map(); // socket.id -> username

io.on("connection", (socket) => {
    console.log("🔌 socket connected:", socket.id);

    socket.on("register", ({ username }) => {
        if (!username) return;
        userToSocket.set(username, socket.id);
        socketToUser.set(socket.id, username);
        io.emit("onlineUsers", Array.from(userToSocket.keys()));
    });

    socket.on("joinRoom", async ({ username, room }) => {
        if (!username || !room) return;

        // leave all rooms except the socket's own room
        for (const r of socket.rooms) {
            if (r !== socket.id) socket.leave(r);
        }

        socket.join(room);
        socket.emit("system", `✅ Joined room: ${room}`);

        // send last 20 messages for that room
        const history = await GroupMessage.find({ room }).sort({ date_sent: -1 }).limit(20).lean();
        socket.emit("roomHistory", history.reverse());
    });

    socket.on("leaveRoom", ({ room }) => {
        if (!room) return;
        socket.leave(room);
        socket.emit("system", `👋 Left room: ${room}`);
    });

    // room typing indicator
    socket.on("typingRoom", ({ room, username }) => {
        if (!room || !username) return;
        socket.to(room).emit("typingRoom", { username });
    });

    // room message -> save -> broadcast
    socket.on("roomMessage", async ({ from_user, room, message }) => {
        if (!from_user || !room || !message) return;
        const doc = await GroupMessage.create({ from_user, room, message });
        io.to(room).emit("roomMessage", doc);
    });

    // private typing indicator (1-to-1)
    socket.on("typingPrivate", ({ from_user, to_user }) => {
        const toSocketId = userToSocket.get(to_user);
        if (!toSocketId) return;
        io.to(toSocketId).emit("typingPrivate", { from_user });
    });

    // private message -> save -> deliver
    socket.on("privateMessage", async ({ from_user, to_user, message }) => {
        if (!from_user || !to_user || !message) return;

        const doc = await PrivateMessage.create({ from_user, to_user, message });

        const toSocketId = userToSocket.get(to_user);
        const fromSocketId = userToSocket.get(from_user);

        if (toSocketId) io.to(toSocketId).emit("privateMessage", doc);
        if (fromSocketId) io.to(fromSocketId).emit("privateMessage", doc);
    });

    socket.on("disconnect", () => {
        const username = socketToUser.get(socket.id);
        if (username) {
            userToSocket.delete(username);
            socketToUser.delete(socket.id);
            io.emit("onlineUsers", Array.from(userToSocket.keys()));
        }
        console.log("❌ socket disconnected:", socket.id);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
