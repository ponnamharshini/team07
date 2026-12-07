const express = require("express");
const router = express.Router();

const Event = require("../models/Event");
const User = require("../models/User");

// Additional imports
const mongoose = require("mongoose");
const Registration = require("../models/Registration");
const { requireAuth, requireRole } = require("../middleware/authMiddleware");

// Validate event information
function validateEvent(body) {
  return ["name", "date", "time", "location", "description", "category"]
    .every(field => typeof body[field] === "string" && body[field].trim()) &&
    /^\d{4}-\d{2}-\d{2}$/.test(body.date) &&
    !isNaN(new Date(body.date).getTime()) &&
    new Date(body.date).toISOString().slice(0, 10) === body.date &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(body.time);
}

// US-06: Create a new event
router.post("/create", requireAuth, requireRole("organizer"), async (req, res) => {
  try {
    const {
      name,
      date,
      time,
      location,
      description,
      category,
    } = req.body;

    const organizerId = req.user._id;

    // Validate required fields
    if (!validateEvent(req.body)) {
      return res.status(400).json({
        message: "Please fill in all required fields with valid information.",
      });
    }

    // Verify that the organizer exists and has the organizer role
    const organizer = await User.findById(organizerId);

    if (!organizer || organizer.role !== "organizer") {
      return res.status(403).json({
        message: "Only event organizers can create events.",
      });
    }

    // Create and save the event
    const newEvent = new Event({
      name,
      date,
      time,
      location,
      description,
      category,
      organizer: organizerId,
    });

    await newEvent.save();

    res.status(201).json({
      message: "Event created successfully!",
      event: newEvent,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to create event.",
      error: error.message,
    });
  }
});

// Get upcoming events with optional search and category filters
router.get("/", async (req, res) => {
  try {
    const { search, category } = req.query;

    // Get the beginning of today's date
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Build the filter
    const filter = {
      date: { $gte: today },
    };

    // Search events by name (case-insensitive)
    if (search && search.trim()) {
      const escapedSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.name = {
        $regex: escapedSearch,
        $options: "i",
      };
    }

    // Filter events by category (case-insensitive)
    if (category && category.trim()) {
      filter.category = {
        $regex: `^${category.trim()}$`,
        $options: "i",
      };
    }

    // Retrieve upcoming events, earliest date first
    const events = await Event.find(filter).sort({
      date: 1,
      time: 1,
    });

    res.status(200).json(events);
  } catch (error) {
    res.status(500).json({
      message: "Unable to retrieve events.",
      error: error.message,
    });
  }
});

// Get events created by the logged-in organizer
router.get("/my-events", requireAuth, requireRole("organizer"), async (req, res) => {
  try {
    const events = await Event.find({ organizer: req.user._id });
    res.status(200).json(events);
  } catch (error) {
    res.status(500).json({
      message: "Unable to retrieve your events.",
    });
  }
});

// US-07: Edit an event
router.put("/:id", requireAuth, requireRole("organizer"), async (req, res) => {
  try {
    const { name, date, time, location, description, category } = req.body;

    if (!validateEvent(req.body)) {
      return res.status(400).json({
        message: "Please fill in all required fields with valid information.",
      });
    }

    const event = await Event.findOneAndUpdate(
      { _id: req.params.id, organizer: req.user._id },
      { $set: { name, date, time, location, description, category } },
      { new: true, runValidators: true }
    );

    if (!event) {
      return res.status(404).json({
        message: "Event not found or you do not own this event.",
      });
    }

    res.status(200).json({
      message: "Event updated successfully!",
      event,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to update event.",
    });
  }
});

// US-08: Delete an event
router.delete("/:id", requireAuth, requireRole("organizer"), async (req, res) => {
  try {
    const deleted = await mongoose.connection.transaction(async (session) => {
      const event = await Event.findOneAndDelete(
        { _id: req.params.id, organizer: req.user._id },
        { session }
      );

      if (!event) return false;

      await Registration.deleteMany({ event: event._id }, { session });
      return true;
    });

    if (!deleted) {
      return res.status(404).json({
        message: "Event not found or you do not own this event.",
      });
    }

    res.status(200).json({
      message: "Event deleted successfully!",
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to delete event.",
    });
  }
});

module.exports = router;