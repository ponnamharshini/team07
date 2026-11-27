// Campus Event Management System
// Express API for authentication, event management, and student registrations.

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const { promisify } = require("util");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();
const PORT = process.env.PORT || 9000;
const scrypt = promisify(crypto.scrypt);

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json());

const client = new MongoClient(process.env.MONGO_URI);
let users;
let events;
let registrations;

// The prototype uses signed bearer tokens. Set a long random SESSION_SECRET in .env.
// Sessions expire after 12 hours. Restarting the server invalidates existing tokens.
const SESSION_SECRET = process.env.SESSION_SECRET || "change-this-development-secret";

const VALID_ROLES = ["Student", "Organizer"];
const VALID_CATEGORIES = [
  "Academic", "Arts", "Career", "Community", "Club", "Music",
  "Sports", "Technology", "Other",
];

function isObjectId(value) {
  return typeof value === "string" &&
    /^[0-9a-fA-F]{24}$/.test(value) &&
    ObjectId.isValid(value);
}

function publicUser(user) {
  return {
    id: user._id.toString(),
    f_name: user.f_name,
    l_name: user.l_name,
    username: user.username,
    email: user.email || "",
    role: user.role || "Student",
  };
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = await scrypt(password, salt, 64);
  return `${salt}:${derivedKey.toString("hex")}`;
}

async function verifyPassword(password, storedHash) {
  if (typeof storedHash !== "string" || !storedHash.includes(":")) return false;
  const [salt, key] = storedHash.split(":");
  const derivedKey = await scrypt(password, salt, 64);
  const stored = Buffer.from(key, "hex");
  return stored.length === derivedKey.length &&
    crypto.timingSafeEqual(stored, derivedKey);
}

function createToken(user) {
  const payload = Buffer.from(JSON.stringify({
    sub: user._id.toString(),
    role: user.role || "Student",
    exp: Date.now() + 12 * 60 * 60 * 1000,
  })).toString("base64url");

  const signature = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

function readToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payload, signature] = parts;
  const expected = crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(payload)
    .digest();

  let actual;
  try {
    actual = Buffer.from(signature, "base64url");
  } catch {
    return null;
  }

  if (actual.length !== expected.length ||
      !crypto.timingSafeEqual(actual, expected)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!data.sub || !data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const session = readToken(token);

  if (!session || !isObjectId(session.sub)) {
    return res.status(401).json({ message: "Please log in to continue." });
  }

  try {
    const user = await users.findOne({ _id: new ObjectId(session.sub) });
    if (!user) return res.status(401).json({ message: "Account not found." });

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || (req.user.role || "Student") !== role) {
      return res.status(403).json({
        message: `Only ${role.toLowerCase()} accounts can perform this action.`,
      });
    }
    next();
  };
}

function validateEvent(body) {
  const { name, date, time, location, description, category } = body;
  if (![name, date, time, location, description, category]
    .every((value) => typeof value === "string" && value.trim())) {
    return "Event name, date, time, location, description, and category are required.";
  }

  // HTML date inputs submit YYYY-MM-DD. Reject malformed dates.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(Date.parse(`${date}T00:00:00`))) {
    return "Enter a valid event date.";
  }
  if (!/^\d{2}:\d{2}$/.test(time)) return "Enter a valid event time.";
  if (!VALID_CATEGORIES.includes(category)) return "Select a valid event category.";
  return null;
}

function eventResponse(event) {
  return {
    ...event,
    _id: event._id.toString(),
    organizer_id: event.organizer_id.toString(),
  };
}

// Health check.
app.get("/", (req, res) => {
  res.json({ message: "Campus Event Management API is running." });
});

// Create a student or organizer account.
app.post("/signup", async (req, res) => {
  try {
    const { f_name, l_name, username, email, password, role } = req.body;

    if (![f_name, l_name, username, email, password]
      .every((value) => typeof value === "string" && value.trim())) {
      return res.status(400).json({ message: "All signup fields are required." });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: "Password must contain at least 8 characters." });
    }
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ message: "Choose Student or Organizer." });
    }

    const normalizedUsername = username.trim();
    const normalizedEmail = email.trim().toLowerCase();

    const duplicate = await users.findOne({
      $or: [{ username: normalizedUsername }, { email: normalizedEmail }],
    });
    if (duplicate) {
      return res.status(409).json({ message: "That username or email is already registered." });
    }

    const user = {
      f_name: f_name.trim(),
      l_name: l_name.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      passwordHash: await hashPassword(password),
      role,
      createdAt: new Date(),
    };

    const result = await users.insertOne(user);
    user._id = result.insertedId;

    res.status(201).json({
      message: "Account created successfully. You can now log in.",
      user: publicUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "That username or email is already registered." });
    }
    console.error("Signup error:", error);
    res.status(500).json({ message: "Could not create the account." });
  }
});

// Log in and return a signed session token.
app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (typeof username !== "string" || !username.trim() ||
        typeof password !== "string" || !password) {
      return res.status(400).json({ message: "Username and password are required." });
    }

    const user = await users.findOne({ username: username.trim() });
    if (!user) return res.status(401).json({ message: "Invalid username or password." });

    let valid = false;

    // Support existing PA2 accounts that still have a plaintext password.
    // On successful login, migrate the account to a salted password hash.
    if (user.passwordHash) {
      valid = await verifyPassword(password, user.passwordHash);
    } else if (user.password === password) {
      valid = true;
      await users.updateOne(
        { _id: user._id },
        {
          $set: {
            passwordHash: await hashPassword(password),
            role: user.role || "Student",
          },
          $unset: { password: "" },
        }
      );
      user.role = user.role || "Student";
    }

    if (!valid) return res.status(401).json({ message: "Invalid username or password." });

    const safeUser = { ...user, role: user.role || "Student" };
    res.json({
      message: "Login successful.",
      token: createToken(safeUser),
      user: publicUser(safeUser),
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Could not log in." });
  }
});

// Return the currently authenticated account.
app.get("/me", requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

// List upcoming events. Search and category filtering are optional.
app.get("/events", async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const filter = { date: { $gte: today } };

    if (typeof req.query.search === "string" && req.query.search.trim()) {
      filter.name = { $regex: req.query.search.trim(), $options: "i" };
    }
    if (typeof req.query.category === "string" &&
        req.query.category !== "All" &&
        VALID_CATEGORIES.includes(req.query.category)) {
      filter.category = req.query.category;
    }

    const results = await events.find(filter).sort({ date: 1, time: 1 }).toArray();
    res.json(results.map(eventResponse));
  } catch (error) {
    console.error("Get events error:", error);
    res.status(500).json({ message: "Could not retrieve events." });
  }
});

// Retrieve a single event.
app.get("/events/:id", async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid event ID." });
    }
    const event = await events.findOne({ _id: new ObjectId(req.params.id) });
    if (!event) return res.status(404).json({ message: "Event not found." });
    res.json(eventResponse(event));
  } catch (error) {
    console.error("Get event error:", error);
    res.status(500).json({ message: "Could not retrieve the event." });
  }
});

// Students register for an upcoming event. A unique index prevents duplicates.
app.post("/events/:id/register", requireAuth, requireRole("Student"), async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid event ID." });
    }

    const eventId = new ObjectId(req.params.id);
    const event = await events.findOne({ _id: eventId });
    if (!event) return res.status(404).json({ message: "Event not found." });

    const today = new Date().toISOString().slice(0, 10);
    if (event.date < today) {
      return res.status(400).json({ message: "You cannot register for a past event." });
    }

    try {
      await registrations.insertOne({
        student_id: req.user._id,
        event_id: eventId,
        registration_date: new Date(),
      });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({ message: "You are already registered for this event." });
      }
      throw error;
    }

    res.status(201).json({ message: "Registration successful." });
  } catch (error) {
    console.error("Register event error:", error);
    res.status(500).json({ message: "Could not complete registration." });
  }
});

// List only the current student's registrations.
app.get("/my-events", requireAuth, requireRole("Student"), async (req, res) => {
  try {
    const rows = await registrations.aggregate([
      { $match: { student_id: req.user._id } },
      {
        $lookup: {
          from: "Events",
          localField: "event_id",
          foreignField: "_id",
          as: "event",
        },
      },
      { $unwind: "$event" },
      { $sort: { "event.date": 1, "event.time": 1 } },
      {
        $project: {
          registration_id: { $toString: "$_id" },
          registration_date: 1,
          event: {
            _id: { $toString: "$event._id" },
            name: "$event.name",
            date: "$event.date",
            time: "$event.time",
            location: "$event.location",
            category: "$event.category",
            description: "$event.description",
          },
        },
      },
    ]).toArray();

    res.json(rows);
  } catch (error) {
    console.error("Get my events error:", error);
    res.status(500).json({ message: "Could not retrieve your registered events." });
  }
});

// Cancel only the current student's registration.
app.delete("/registrations/:id", requireAuth, requireRole("Student"), async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid registration ID." });
    }

    const result = await registrations.deleteOne({
      _id: new ObjectId(req.params.id),
      student_id: req.user._id,
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "Registration was not found." });
    }
    res.json({ message: "Registration canceled successfully." });
  } catch (error) {
    console.error("Cancel registration error:", error);
    res.status(500).json({ message: "Could not cancel the registration." });
  }
});

// Organizers see only events they created.
app.get("/organizer/events", requireAuth, requireRole("Organizer"), async (req, res) => {
  try {
    const results = await events.find({ organizer_id: req.user._id })
      .sort({ date: 1, time: 1 }).toArray();
    res.json(results.map(eventResponse));
  } catch (error) {
    console.error("Get organizer events error:", error);
    res.status(500).json({ message: "Could not retrieve your events." });
  }
});

// Create an event owned by the logged-in organizer.
app.post("/events", requireAuth, requireRole("Organizer"), async (req, res) => {
  try {
    const validationError = validateEvent(req.body);
    if (validationError) return res.status(400).json({ message: validationError });

    const event = {
      name: req.body.name.trim(),
      date: req.body.date,
      time: req.body.time,
      location: req.body.location.trim(),
      description: req.body.description.trim(),
      category: req.body.category,
      organizer_id: req.user._id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await events.insertOne(event);
    res.status(201).json({
      message: "Event created successfully.",
      event: eventResponse({ ...event, _id: result.insertedId }),
    });
  } catch (error) {
    console.error("Create event error:", error);
    res.status(500).json({ message: "Could not create the event." });
  }
});

// Update only an event owned by the logged-in organizer.
app.put("/events/:id", requireAuth, requireRole("Organizer"), async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid event ID." });
    }
    const validationError = validateEvent(req.body);
    if (validationError) return res.status(400).json({ message: validationError });

    const result = await events.updateOne(
      { _id: new ObjectId(req.params.id), organizer_id: req.user._id },
      {
        $set: {
          name: req.body.name.trim(),
          date: req.body.date,
          time: req.body.time,
          location: req.body.location.trim(),
          description: req.body.description.trim(),
          category: req.body.category,
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Event not found or you do not own this event." });
    }
    res.json({ message: "Event updated successfully." });
  } catch (error) {
    console.error("Update event error:", error);
    res.status(500).json({ message: "Could not update the event." });
  }
});

// Delete an owned event and its registrations.
app.delete("/events/:id", requireAuth, requireRole("Organizer"), async (req, res) => {
  try {
    if (!isObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid event ID." });
    }

    const eventId = new ObjectId(req.params.id);
    const result = await events.deleteOne({
      _id: eventId,
      organizer_id: req.user._id,
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: "Event not found or you do not own this event." });
    }

    await registrations.deleteMany({ event_id: eventId });
    res.json({ message: "Event and its registrations deleted successfully." });
  } catch (error) {
    console.error("Delete event error:", error);
    res.status(500).json({ message: "Could not delete the event." });
  }
});

async function startServer() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing. Add it to server/.env.");
    }

    await client.connect();
    const db = client.db("pa2"); // Reuse the database from your existing project.
    users = db.collection("users");
    events = db.collection("Events");
    registrations = db.collection("Registrations");

    // Prevent duplicate usernames/emails for new accounts.
    await users.createIndex({ username: 1 }, { unique: true, sparse: true });
    await users.createIndex({ email: 1 }, { unique: true, sparse: true });

    // Critical data-integrity rule: one registration per student/event pair.
    await registrations.createIndex(
      { student_id: 1, event_id: 1 },
      { unique: true }
    );
    await registrations.createIndex({ event_id: 1 });
    await events.createIndex({ date: 1, category: 1 });

    app.listen(PORT, () => {
      console.log(`Campus Event Management API running at http://localhost:${PORT}`);
      console.log("Connected to MongoDB database: pa2");
    });
  } catch (error) {
    console.error("Could not start server:", error);
    process.exit(1);
  }
}

startServer();
