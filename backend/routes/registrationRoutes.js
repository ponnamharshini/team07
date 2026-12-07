/*
all three registration-related stories backedn ops are implemented in this file :)
*/
const express = require("express");
const mongoose = require("mongoose");

const Registration = require("../models/Registration");
const Event = require("../models/Event");

const {
  requireAuth,
  requireRole
} = require("../middleware/authMiddleware");

const router = express.Router();

//every registration route reqs a student account
router.use(requireAuth, requireRole("student"));

//is an event still upcoming?
function isUpcomingEvent(event) {
  const eventDate = event.date.toISOString().slice(0, 10);

  //supposed time format: hh:mm
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(event.time)) {
    return false;
  }

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date());

  const now = {};

  for (const part of parts) {
    now[part.type] = part.value;
  }

  const currentDateTime =
    `${now.year}-${now.month}-${now.day}T${now.hour}:${now.minute}`;

  return `${eventDate}T${event.time}` > currentDateTime;
}

//user story 3 is below, regster for an event
router.post("/", async (req, res) => {
  try {
    const { eventId } = req.body;

    if (!mongoose.isObjectIdOrHexString(eventId)) {
      return res.status(400).json({
        message: "Invalid event ID."
      });
    }

    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({
        message: "Event not found."
      });
    }

    if (!isUpcomingEvent(event)) {
      return res.status(400).json({
        message: "Registration is closed or the event schedule is invalid."
      });
    }

    const existingRegistration = await Registration.findOne({
      student: req.user._id,
      event: eventId
    });

    if (existingRegistration) {
      return res.status(409).json({
        message: "You are already registered for this event."
      });
    }

    const registration = new Registration({
      student: req.user._id,
      event: eventId
    });

    await registration.save();

    res.status(201).json({
      message: "Registration successful!",
      registration
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You are already registered for this event."
      });
    }

    console.error("Registration error:", error);

    res.status(500).json({
      message: "Unable to register for the event."
    });
  }
});
//user story 5 is below, get certain students registered events
router.get("/my-events", async (req, res) => {
  try {
    const registrations = await Registration.find({
      student: req.user._id
    }).populate("event");

    const results = registrations
      .filter((item) => item.event !== null)
      .sort((a, b) =>
        a.event.date - b.event.date ||
        a.event.time.localeCompare(b.event.time)
      );

    res.status(200).json(results);

  } catch (error) {
    res.status(500).json({
      message: "Unable to load your registered events."
    });
  }
});

//user story 4; cancel a registration
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        message: "Invalid registration ID."
      });
    }

    const result = await Registration.deleteOne({
      _id: req.params.id,
      student: req.user._id
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        message: "Registration not found."
      });
    }

    res.status(200).json({
      message: "Registration canceled successfully."
    });

  } catch (error) {
    res.status(500).json({
      message: "Unable to cancel the registration."
    });
  }
});

module.exports = router;
