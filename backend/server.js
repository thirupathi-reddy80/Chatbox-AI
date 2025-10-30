const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const app = require('./app');

// Load environment variables
dotenv.config({ path: './config.env' });

// MongoDB connection string
const DBAuth = process.env.DB.replace('<password>', process.env.DBpassword);

// Connect to MongoDB with better error handling
mongoose.connect(DBAuth, {
    useUnifiedTopology: true,
    useNewUrlParser: true
}).then(() => {
    console.log("✅ DB connection successful");
}).catch((err) => {
    console.error("❌ MongoDB Connection Error:", err.message);
    process.exit(1); // Exit if DB connection fails
});

// Handle unhandled rejections
process.on('unhandledRejection', (err) => {
    console.log('❌ UNHANDLED REJECTION! Shutting down...');
    console.log(err.name, err.message);
    server.close(() => {
        process.exit(1);
    });
});

// Start server
const port = process.env.PORT || 4000;

const server = app.listen(port, () => {
    console.log(`🚀 SERVER RUNNING ON PORT: ${port}`);
});

// Socket.io setup
const io = require('socket.io')(server, {
    cors: {
        origin: ['https://chat-box-samarthkadam.vercel.app', 'http://localhost:3000'],
        methods: ['GET', 'POST']
    }
});

io.on('connection', (socket) => {
    console.log('👤 New user connected');

    // User setup
    socket.on("setup", (userData) => {
        socket.join(userData._id);
        socket.emit("connected");
        console.log(`User ${userData._id} connected`);
    });

    // Join chat room
    socket.on("join chat", (room) => {
        socket.join(room);
        console.log("User Joined Room: " + room);
    });

    // Typing indicators
    socket.on("typing", (room) => {
        socket.to(room).emit("typing", room);
    });

    socket.on("stop typing", (room) => {
        socket.to(room).emit("stop typing", room);
    });

    // Remove chat bar
    socket.on("removechatbar-send", (chatId) => {
        console.log('Remove chat bar for this id:', chatId);
        socket.to(chatId).emit("removechatbar-recieve", chatId);
    });

    // New message
    socket.on("new message", (newMessageRecieved) => {
        var chat = newMessageRecieved.chat;

        if (!chat.users) {
            console.log("chat.users not defined");
            return;
        }

        chat.users.forEach((user) => {
            if (user._id === newMessageRecieved.sender._id) return;
            socket.in(user._id).emit('message recieved', newMessageRecieved);
        });
    });

    // User disconnect
    socket.on('disconnect', () => {
        console.log('👋 User disconnected');
    });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.log('❌ UNCAUGHT EXCEPTION! Shutting down...');
    console.log(err.name, err.message);
    process.exit(1);
});