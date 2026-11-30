
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

// Import routes
const authRoutes = require("./routes/authRoutes");
const eventRoutes = require("./routes/eventRoutes");
const registrationRoutes = require("./routes/registrationRoutes");
const Registration = require("./models/Registration");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);

// Event routes
app.use("/api/events", eventRoutes);

// registration routes
app.use("/api/registrations", registrationRoutes);

// Test route
app.get("/", (req, res) => {
  res.send("Campus Event Management API is running!");
});

// Connect to MongoDB

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
      throw new Error("Missing environment variables.");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    //makes sure duplicate reg is ready
    await Registration.createIndexes();

    console.log("Connected to MongoDB Atlas!");

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });

  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();