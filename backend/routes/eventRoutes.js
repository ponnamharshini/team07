
const express = require("express");
const router = express.Router();

const Event = require("../models/Event");
const User = require("../models/User");

// Create a new event
router.post("/create", async (req, res) => {
  try {
    const {
      name,
      date,
      time,
      location,
      description,
      category,
      organizerId,
    } = req.body;

    // Validate required fields
    if (
      !name ||
      !date ||
      !time ||
      !location ||
      !description ||
      !category ||
      !organizerId
    ) {
      return res.status(400).json({
        message: "Please fill in all required fields.",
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

module.exports = router;
