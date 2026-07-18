/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());
const PORT = 3000;

// Initialize Gemini Client safely
let ai: GoogleGenAI | null = null;
try {
  if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
} catch (err) {
  console.error("Failed to initialize Gemini Client:", err);
}

// -------------------------------------------------------------
// IN-MEMORY SYSTEM DATABASE STATE (SaaS State Engine)
// -------------------------------------------------------------
interface SystemState {
  activeTrip: any | null;
  bookings: any[];
  expenses: any[];
  alerts: any[];
  companions: any[];
  matches: any[];
  messages: any[];
  safety: any;
  userProfile: {
    name: string;
    email: string;
    isPremium: boolean;
    verificationStatus: string;
  };
}

let state: SystemState = {
  activeTrip: null,
  bookings: [],
  expenses: [],
  companions: [
    {
      id: "comp-1",
      name: "Aarav Sharma",
      age: 26,
      gender: "Male",
      avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=120",
      languages: ["Hindi", "English", "Kannada"],
      interests: ["Photography", "Cafe Hopping", "History"],
      travelStyle: "Balanced",
      verificationStatus: "Verified",
      rating: 4.8,
      trustScore: 96,
      currentRoute: {
        from: "Mysore",
        to: "Bangalore",
        date: "Today",
      },
    },
    {
      id: "comp-2",
      name: "Priya Nair",
      age: 24,
      gender: "Female",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120",
      languages: ["Malayalam", "English", "Hindi", "Tamil"],
      interests: ["Street Food", "Photography", "Backpacking"],
      travelStyle: "Budget",
      verificationStatus: "Premium",
      rating: 4.9,
      trustScore: 99,
      currentRoute: {
        from: "Mysore",
        to: "Bangalore",
        date: "Today",
      },
    },
    {
      id: "comp-3",
      name: "Rohan Das",
      age: 29,
      gender: "Male",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120",
      languages: ["Bengali", "English", "Hindi"],
      interests: ["Shopping", "Pubs", "Fine Dining"],
      travelStyle: "Luxury",
      verificationStatus: "Verified",
      rating: 4.5,
      trustScore: 92,
      currentRoute: {
        from: "Mysore",
        to: "Bangalore",
        date: "Today",
      },
    },
  ],
  matches: [
    {
      companionId: "comp-1",
      matchPercentage: 94,
      sharedInterests: ["Photography", "Cafe Hopping"],
      status: "received", // requested by Aarav
    },
    {
      companionId: "comp-2",
      matchPercentage: 88,
      sharedInterests: ["Photography", "Street Food"],
      status: "none",
    },
    {
      companionId: "comp-3",
      matchPercentage: 65,
      sharedInterests: ["Shopping"],
      status: "none",
    },
  ],
  messages: [
    {
      id: "msg-1",
      senderId: "comp-1",
      recipientId: "user",
      text: "Hey! I saw you are planning to travel from Mysore to Bangalore too. I have my DSLR ready for some photography at Cubbon Park. Do you want to pool a cab or take the Shatabdi together?",
      timestamp: new Date(Date.now() - 3600000).toISOString(),
    }
  ],
  safety: {
    isSOSActive: false,
    liveLocationShared: false,
    contacts: [
      {
        name: "Majestic Police Station",
        type: "Police Station",
        phone: "+91-80-22942278",
        distance: "1.2 km",
        address: "Gubbi Thotadappa Road, Majestic, Bengaluru, Karnataka 560009",
      },
      {
        name: "Victoria Hospital",
        type: "Hospital",
        phone: "+91-80-26701150",
        distance: "2.4 km",
        address: "Fort Road, near Kalasipalya, Bengaluru, Karnataka 560002",
      },
      {
        name: "Karnataka Women Helpline",
        type: "Women Safety Helpline",
        phone: "1091",
        distance: "0.0 km",
        address: "Statewide SOS Line",
      },
      {
        name: "National Emergency Help",
        type: "Emergency Contact",
        phone: "112",
        distance: "0.0 km",
        address: "National Unified Line",
      },
    ],
    nearestSafeZone: "M.G. Road Metro Station Terminal (CCTV Guarded)",
  },
  alerts: [
    {
      id: "alert-1",
      type: "Weather",
      severity: "Warning",
      message: "Heavy scattered rainfall predicted in Bangalore afternoon (2:00 PM - 5:00 PM). Carry an umbrella and plan indoor shopping instead of outdoor walking.",
      affectedActivityId: "act-4",
      suggestedAlternative: "Vishweshwarayya Museum & Commercial Street Covered Arcades",
      timestamp: new Date().toISOString(),
      isApplied: false,
    },
    {
      id: "alert-2",
      type: "Traffic",
      severity: "Info",
      message: "High congestion reported near Majestic terminal due to festival rush. Delay of 25 mins expected on cabs.",
      timestamp: new Date().toISOString(),
      isApplied: false,
    }
  ],
  userProfile: {
    name: "Harshith K.D.",
    email: "harshithkd032@gmail.com",
    isPremium: true,
    verificationStatus: "Verified Traveler",
  },
};

// Seed an initial gorgeous trip if empty
const seedInitialTrip = () => {
  state.activeTrip = {
    tripId: "trip-mys-blr",
    currentLocation: "Mysore",
    destination: "Bangalore",
    totalBudget: 1000,
    durationDays: 1,
    travelStyle: "Balanced",
    estimatedTotalCost: 950,
    remainingBudget: 50,
    dayByDay: [
      {
        dayNumber: 1,
        title: "Explore Garden City on a Budget",
        date: "Today",
        activities: [
          {
            id: "act-1",
            time: "07:00 AM",
            activity: "Catch Tippu Express (Train 12614)",
            location: "Mysore Junction (MYS)",
            cost: 115,
            duration: "2.5 hours",
            type: "Transport",
            walkingDistanceMeters: 200,
            expectedCrowd: "Medium",
            weatherConstraint: "None",
            bookingStatus: "available",
          },
          {
            id: "act-2",
            time: "09:45 AM",
            activity: "South Indian Breakfast Feast (Idli, Vada, filter coffee)",
            location: "MTR (Mavalli Tiffin Room), Lalbagh",
            cost: 150,
            duration: "45 mins",
            type: "Food",
            walkingDistanceMeters: 600,
            expectedCrowd: "High",
            weatherConstraint: "None",
            bookingStatus: "not_required",
          },
          {
            id: "act-3",
            time: "10:30 AM",
            activity: "Scenic photography and morning walk",
            location: "Lalbagh Botanical Garden",
            cost: 25,
            duration: "1.5 hours",
            type: "Sightseeing",
            walkingDistanceMeters: 1500,
            expectedCrowd: "Low",
            weatherConstraint: "Requires clear weather",
            bookingStatus: "not_required",
          },
          {
            id: "act-4",
            time: "12:30 PM",
            activity: "Street shopping & local explorations",
            location: "Commercial Street",
            cost: 300,
            duration: "2 hours",
            type: "Shopping",
            walkingDistanceMeters: 1200,
            expectedCrowd: "High",
            weatherConstraint: "Outdoor walking",
            bookingStatus: "not_required",
          },
          {
            id: "act-5",
            time: "03:00 PM",
            activity: "Late lunch and photography of Vidhana Soudha",
            location: "Cubbon Park & Vidhana Soudha",
            cost: 60,
            duration: "1.5 hours",
            type: "Sightseeing",
            walkingDistanceMeters: 1000,
            expectedCrowd: "Medium",
            weatherConstraint: "Aesthetic afternoon light",
            bookingStatus: "not_required",
          },
          {
            id: "act-6",
            time: "06:00 PM",
            activity: "Board Express Train back to Mysore",
            location: "KSR Bengaluru Station (SBC)",
            cost: 115,
            duration: "2.5 hours",
            type: "Transport",
            walkingDistanceMeters: 500,
            expectedCrowd: "High",
            weatherConstraint: "None",
            bookingStatus: "available",
          },
        ],
      },
    ],
    transportOptions: [
      {
        id: "tr-1",
        type: "Train",
        providerName: "Tippu Express (12614) - General / CC",
        departureTime: "07:00 AM",
        arrivalTime: "09:30 AM",
        price: 115,
        duration: "2h 30m",
        status: "Available",
      },
      {
        id: "tr-2",
        type: "Bus",
        providerName: "KSRTC Airavat Club Class AC",
        departureTime: "06:30 AM",
        arrivalTime: "09:45 AM",
        price: 310,
        duration: "3h 15m",
        status: "Available",
      },
      {
        id: "tr-3",
        type: "Cab",
        providerName: "Ola Share Outstation",
        departureTime: "Flexible",
        arrivalTime: "+3 hours",
        price: 1200,
        duration: "3h",
        status: "Available",
      },
    ],
    hotelOptions: [
      {
        id: "hot-1",
        hotelName: "Laika Heritage Youth Hostel, Bengaluru",
        rating: 4.6,
        pricePerNight: 450,
        amenities: ["Free Wi-Fi", "Bunk Beds", "Shared Kitchen", "Social Lounge"],
        locationDescription: "Near Richmond Town, Central Bengaluru",
        distanceFromCenter: "2.1 km",
        status: "Available",
      },
      {
        id: "hot-2",
        hotelName: "SaffronStay Metro Deluxe Budget Inn",
        rating: 4.1,
        pricePerNight: 800,
        amenities: ["AC", "Free Breakfast", "Attached Bathroom"],
        locationDescription: "Near Majestic Transport Hub",
        distanceFromCenter: "0.5 km",
        status: "Available",
      }
    ],
    budgetOptimization: {
      appliedSavings: 0,
      remainingDifference: 50,
      suggestions: [
        {
          originalCost: 310,
          optimizedCost: 115,
          itemCategory: "Transport",
          suggestionText: "Swapping KSRTC Bus for Tippu Express train ticket saves ₹195, bringing the trip well under ₹1000 limit.",
          alternativeItemName: "Tippu Express Train 12614",
          isApplied: false,
        },
        {
          originalCost: 400,
          optimizedCost: 150,
          itemCategory: "Food",
          suggestionText: "Dine at the iconic MTR Lalbagh or Vidyarthi Bhavan for classic South Indian food instead of luxury continental cafes.",
          alternativeItemName: "MTR Legendary South Indian Breakfast",
          isApplied: false,
        }
      ],
    },
  };

  // Pre-seed some confirmed bookings and expenses to reflect previous / active actions
  state.bookings = [
    {
      id: "book-001",
      tripId: "trip-mys-blr",
      type: "Train",
      title: "KSRTC / Indian Railways - Tippu Express",
      provider: "IRCTC Terminal",
      referenceNumber: "PNR-849520145",
      cost: 115,
      bookingTime: new Date().toISOString(),
      details: { Seat: "Coach D3, Seat 42", Departs: "Mysore Junction 07:00 AM" },
      status: "Confirmed",
    },
  ];

  state.expenses = [
    {
      id: "exp-001",
      tripId: "trip-mys-blr",
      title: "Tippu Express Ticket Booking",
      amount: 115,
      category: "Transport",
      timestamp: new Date(Date.now() - 1800000).toISOString(),
      paymentMethod: "UPI",
    },
  ];
};

seedInitialTrip();

// -------------------------------------------------------------
// API ENDPOINTS
// -------------------------------------------------------------

// 1. Get entire SaaS State
app.get("/api/state", (req, res) => {
  res.json(state);
});

// 2. Refresh/Reset State to clean seed
app.post("/api/reset", (req, res) => {
  seedInitialTrip();
  // Clear messages
  state.messages = [
    {
      id: "msg-1",
      senderId: "comp-1",
      recipientId: "user",
      text: "Hey! I saw you are planning to travel from Mysore to Bangalore too. I have my DSLR ready for some photography at Cubbon Park. Do you want to pool a cab or take the Shatabdi together?",
      timestamp: new Date(Date.now() - 3600000).toISOString(),
    }
  ];
  state.matches.forEach(m => {
    if (m.companionId === "comp-1") m.status = "received";
    else m.status = "none";
  });
  state.safety.isSOSActive = false;
  state.safety.liveLocationShared = false;
  res.json({ status: "success", message: "State successfully reset to seed.", state });
});

// 3. User Profile Update
app.post("/api/profile/update", (req, res) => {
  const { name, isPremium } = req.body;
  if (name !== undefined) state.userProfile.name = name;
  if (isPremium !== undefined) state.userProfile.isPremium = isPremium;
  res.json({ status: "success", profile: state.userProfile });
});

// 4. Booking Agent: Handle Hotel, Transport or Activity booking
app.post("/api/book", (req, res) => {
  const { type, optionId, cost, title, provider } = req.body;
  if (!type || !cost || !title) {
    return res.status(400).json({ error: "Missing required booking details." });
  }

  const newBookingId = `book-${Math.floor(100000 + Math.random() * 900000)}`;
  const booking: any = {
    id: newBookingId,
    tripId: state.activeTrip?.tripId || "trip-custom",
    type,
    title,
    provider: provider || "Travel Saathi API Services",
    referenceNumber: `TS-${type.toUpperCase().substring(0,3)}-${Math.floor(10000000 + Math.random() * 90000000)}`,
    cost: Number(cost),
    bookingTime: new Date().toISOString(),
    details: {
      "Seat/Room": type === "Hotel" ? "Deluxe Cozy Standard" : "Reserved Seat 14A",
      "Notice": "Please carry your original Government ID proof for verification.",
    },
    status: "Confirmed",
  };

  state.bookings.push(booking);

  // Automatically record this as an Expense!
  const newExpense = {
    id: `exp-${Math.floor(100000 + Math.random() * 900000)}`,
    tripId: state.activeTrip?.tripId || "trip-custom",
    title: `Confirmed Booking: ${title}`,
    amount: Number(cost),
    category: type === "Hotel" ? "Hotel" : type === "Activity" ? "Tickets" : "Transport",
    timestamp: new Date().toISOString(),
    paymentMethod: "UPI",
  };
  state.expenses.push(newExpense);

  // Update corresponding status in activeTrip if matching
  if (state.activeTrip) {
    // Check activities
    state.activeTrip.dayByDay.forEach((day: any) => {
      day.activities.forEach((act: any) => {
        if (act.activity.includes(title) || act.location.includes(title)) {
          act.bookingStatus = "booked";
          act.bookingId = newBookingId;
        }
      });
    });

    // Check transport options
    state.activeTrip.transportOptions.forEach((opt: any) => {
      if (opt.id === optionId) {
        opt.status = "Booked";
        opt.bookingId = newBookingId;
      }
    });

    // Check hotel options
    state.activeTrip.hotelOptions.forEach((opt: any) => {
      if (opt.id === optionId) {
        opt.status = "Booked";
        opt.bookingId = newBookingId;
      }
    });

    // Subtract from remaining budget
    state.activeTrip.remainingBudget = Math.max(0, state.activeTrip.remainingBudget - Number(cost));
  }

  res.json({ status: "success", booking, expense: newExpense, state });
});

// 5. Track Custom Expense
app.post("/api/expense/add", (req, res) => {
  const { title, amount, category, paymentMethod } = req.body;
  if (!title || !amount || !category) {
    return res.status(400).json({ error: "Missing expense properties." });
  }

  const expenseItem = {
    id: `exp-${Math.floor(100000 + Math.random() * 900000)}`,
    tripId: state.activeTrip?.tripId || "trip-custom",
    title,
    amount: Number(amount),
    category,
    timestamp: new Date().toISOString(),
    paymentMethod: paymentMethod || "Cash",
  };

  state.expenses.push(expenseItem);
  res.json({ status: "success", expense: expenseItem, state });
});

// 6. Travel Companion Matching & Communication
app.post("/api/companion/match", (req, res) => {
  const { companionId, action } = req.body; // action: 'request', 'accept', 'reject'
  if (!companionId || !action) {
    return res.status(400).json({ error: "Missing companion ID or action." });
  }

  const match = state.matches.find(m => m.companionId === companionId);
  if (match) {
    if (action === "request") {
      match.status = "sent";
    } else if (action === "accept") {
      match.status = "accepted";
      // Auto welcome message from Companion!
      const welcomeMsg = {
        id: `msg-${Date.now()}`,
        senderId: companionId,
        recipientId: "user",
        text: "That's fantastic! I am so glad we matched. Let's align on our timings. Are you arriving at Lalbagh Metro or Majestic?",
        timestamp: new Date().toISOString(),
      };
      state.messages.push(welcomeMsg);
    } else if (action === "reject") {
      match.status = "rejected";
    }
  }

  res.json({ status: "success", state });
});

// 7. Companion Chat Send
app.post("/api/companion/chat", (req, res) => {
  const { companionId, text } = req.body;
  if (!companionId || !text) {
    return res.status(400).json({ error: "Missing message text or recipient ID." });
  }

  const userMsg = {
    id: `msg-${Date.now()}`,
    senderId: "user",
    recipientId: companionId,
    text,
    timestamp: new Date().toISOString(),
  };

  state.messages.push(userMsg);

  // Simulate smart contextual companion response using Gemini if available, or clever fallbacks after 1.2 seconds!
  setTimeout(async () => {
    let replyText = "Awesome! Let me check that and get back to you in a few minutes. Looking forward to the trip!";
    if (ai) {
      try {
        const companionObj = state.companions.find(c => c.id === companionId);
        const companionName = companionObj ? companionObj.name : "Companion";
        const prompt = `You are a real travel companion named ${companionName} responding to a chat message. 
        Your user matched with you on Travel Saathi AI for a trip to Bangalore/Mysore. 
        The user just said: "${text}". 
        Write a very short, ultra-friendly, casual chat reply (1-2 sentences) agreeing to meet, discussing photography, street food, or transport, and matching their vibe. Keep it human-like and quick.`;

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
        });
        if (response.text) {
          replyText = response.text.trim().replace(/^"|"$/g, ""); // remove wrapping quotes if any
        }
      } catch (err) {
        console.error("Failed to generate companion chat reply via Gemini:", err);
      }
    }

    const companionReply = {
      id: `msg-${Date.now() + 1}`,
      senderId: companionId,
      recipientId: "user",
      text: replyText,
      timestamp: new Date().toISOString(),
    };
    state.messages.push(companionReply);
  }, 1500);

  res.json({ status: "success", message: userMsg });
});

// 8. SOS / Emergency Security Agent activation
app.post("/api/safety/sos", (req, res) => {
  const { active, shareLocation } = req.body;
  if (active !== undefined) {
    state.safety.isSOSActive = active;
    state.safety.sosTriggerTime = active ? new Date().toISOString() : undefined;
  }
  if (shareLocation !== undefined) {
    state.safety.liveLocationShared = shareLocation;
  }
  res.json({ status: "success", safety: state.safety });
});

// 9. Live Guide Agent: Apply re-planning recommendations
app.post("/api/guide/apply-alert", (req, res) => {
  const { alertId } = req.body;
  const alert = state.alerts.find(a => a.id === alertId);
  if (!alert) {
    return res.status(404).json({ error: "Alert not found." });
  }

  alert.isApplied = true;

  // Replanning magic! Swap out affected activities in activeTrip if present
  if (state.activeTrip && alert.affectedActivityId) {
    state.activeTrip.dayByDay.forEach((day: any) => {
      day.activities = day.activities.map((act: any) => {
        if (act.id === alert.affectedActivityId) {
          return {
            ...act,
            activity: `RAIN SAFE ALTERNATIVE: Visit the majestic, indoor ${alert.suggestedAlternative}`,
            location: `${alert.suggestedAlternative}, Central Bengaluru`,
            cost: Math.min(act.cost, 40), // lower cost museum ticket
            expectedCrowd: "Medium",
            weatherConstraint: "Optimized for Rainy Day",
          };
        }
        return act;
      });
    });

    // Recalculate total estimated cost
    let newTotal = 0;
    state.activeTrip.dayByDay.forEach((d: any) => {
      d.activities.forEach((a: any) => {
        newTotal += a.cost;
      });
    });
    state.activeTrip.estimatedTotalCost = newTotal;
    state.activeTrip.remainingBudget = Math.max(0, state.activeTrip.totalBudget - newTotal);
  }

  res.json({ status: "success", message: "Itinerary automatically optimized around weather alert!", state });
});

// 10. Budget Optimizer Agent: Swap for cheaper alternative
app.post("/api/budget/apply-savings", (req, res) => {
  const { suggestionText } = req.body;
  const suggestion = state.activeTrip?.budgetOptimization?.suggestions.find(
    (s: any) => s.suggestionText === suggestionText
  );

  if (!suggestion) {
    return res.status(404).json({ error: "Optimization suggestion not found." });
  }

  suggestion.isApplied = true;
  const savingAmount = suggestion.originalCost - suggestion.optimizedCost;
  state.activeTrip.budgetOptimization.appliedSavings += savingAmount;

  // Swap activity transport cost
  if (suggestion.itemCategory === "Transport") {
    // Change Tippu Express / Bus activities
    state.activeTrip.dayByDay.forEach((d: any) => {
      d.activities = d.activities.map((act: any) => {
        if (act.type === "Transport" && act.cost > suggestion.optimizedCost) {
          return {
            ...act,
            activity: `Optimized Budget Travel: Board ${suggestion.alternativeItemName}`,
            cost: suggestion.optimizedCost,
          };
        }
        return act;
      });
    });
  } else if (suggestion.itemCategory === "Food") {
    state.activeTrip.dayByDay.forEach((d: any) => {
      d.activities = d.activities.map((act: any) => {
        if (act.type === "Food" && act.cost > suggestion.optimizedCost) {
          return {
            ...act,
            activity: `Local Culinary Match: Dine at ${suggestion.alternativeItemName}`,
            cost: suggestion.optimizedCost,
          };
        }
        return act;
      });
    });
  }

  // Recalculate total estimated cost and remaining budget
  let newTotal = 0;
  state.activeTrip.dayByDay.forEach((d: any) => {
    d.activities.forEach((a: any) => {
      newTotal += a.cost;
    });
  });
  state.activeTrip.estimatedTotalCost = newTotal;
  state.activeTrip.remainingBudget = Math.max(0, state.activeTrip.totalBudget - newTotal);

  res.json({ status: "success", message: "Applied budget optimization savings!", state });
});

// 11. AI Travel Agent Orchestrator: Multi-Agent Itinerary Builder & Optimizer
app.post("/api/plan", async (req, res) => {
  const {
    currentLocation,
    destination,
    budget,
    durationDays,
    travelersCount,
    travelStyle,
    interests,
    transportPreference,
    foodPreference,
  } = req.body;

  if (!currentLocation || !destination || !budget) {
    return res.status(400).json({ error: "Missing starting location, destination, or budget limit." });
  }

  const safeDays = Number(durationDays) || 1;
  const safeBudget = Number(budget) || 1000;
  const safeTravelers = Number(travelersCount) || 1;

  // Fallback static high-fidelity itinerary to protect against network or quota issues
  const fallbackTrip = {
    tripId: `trip-${Date.now()}`,
    currentLocation,
    destination,
    totalBudget: safeBudget,
    durationDays: safeDays,
    travelStyle: travelStyle || "Balanced",
    estimatedTotalCost: Math.floor(safeBudget * 0.85),
    remainingBudget: Math.floor(safeBudget * 0.15),
    dayByDay: Array.from({ length: safeDays }).map((_, i) => ({
      dayNumber: i + 1,
      title: `Amazing Day ${i + 1} exploring ${destination}`,
      date: i === 0 ? "Today" : `Day ${i + 1}`,
      activities: [
        {
          id: `act-${i}-1`,
          time: "08:00 AM",
          activity: `Board local express transport from ${currentLocation} to ${destination}`,
          location: `${currentLocation} Central Terminal`,
          cost: Math.floor(safeBudget * 0.12),
          duration: "2 hours",
          type: "Transport",
          walkingDistanceMeters: 300,
          expectedCrowd: "Medium",
          weatherConstraint: "Indoors",
          bookingStatus: "available",
        },
        {
          id: `act-${i}-2`,
          time: "10:30 AM",
          activity: `Iconic Breakfast / Coffee specialty match`,
          location: `${destination} Landmark Diner`,
          cost: Math.floor(safeBudget * 0.15),
          duration: "1 hour",
          type: "Food",
          walkingDistanceMeters: 400,
          expectedCrowd: "High",
          bookingStatus: "not_required",
        },
        {
          id: `act-${i}-3`,
          time: "12:00 PM",
          activity: `Core sightseeing, sightseeing photography, and gardens`,
          location: `${destination} Botanical Center`,
          cost: Math.floor(safeBudget * 0.05),
          duration: "2 hours",
          type: "Sightseeing",
          walkingDistanceMeters: 1500,
          expectedCrowd: "Medium",
          weatherConstraint: "Requires clear weather",
          bookingStatus: "not_required",
        },
        {
          id: `act-${i}-4`,
          time: "03:00 PM",
          activity: `Vibrant local market shopping and souvenir photography`,
          location: `${destination} Heritage Arcade`,
          cost: Math.floor(safeBudget * 0.25),
          duration: "2.5 hours",
          type: "Shopping",
          walkingDistanceMeters: 1200,
          expectedCrowd: "High",
          bookingStatus: "not_required",
        },
        {
          id: `act-${i}-5`,
          time: "06:30 PM",
          activity: `Return journey / evening departure back`,
          location: `${destination} Hub Station`,
          cost: Math.floor(safeBudget * 0.12),
          duration: "2 hours",
          type: "Transport",
          walkingDistanceMeters: 200,
          expectedCrowd: "Medium",
          bookingStatus: "available",
        },
      ],
    })),
    transportOptions: [
      {
        id: `tr-${Date.now()}-1`,
        type: transportPreference?.[0] || "Train",
        providerName: `${destination} Express Superfast`,
        departureTime: "07:30 AM",
        arrivalTime: "09:45 AM",
        price: Math.floor(safeBudget * 0.12),
        duration: "2h 15m",
        status: "Available",
      },
      {
        id: `tr-${Date.now()}-2`,
        type: "Bus",
        providerName: "Luxury Sleeper Bus Direct",
        departureTime: "06:45 AM",
        arrivalTime: "09:30 AM",
        price: Math.floor(safeBudget * 0.25),
        duration: "2h 45m",
        status: "Available",
      },
    ],
    hotelOptions: [
      {
        id: `hot-${Date.now()}-1`,
        hotelName: `${destination} Boutique Backpackers`,
        rating: 4.5,
        pricePerNight: Math.floor(safeBudget * 0.4),
        amenities: ["Free Wifi", "Lounge", "Walking Tours"],
        locationDescription: `Centrally situated in ${destination}`,
        distanceFromCenter: "1.2 km",
        status: "Available",
      },
    ],
    budgetOptimization: {
      appliedSavings: 0,
      remainingDifference: Math.floor(safeBudget * 0.15),
      suggestions: [
        {
          originalCost: Math.floor(safeBudget * 0.25),
          optimizedCost: Math.floor(safeBudget * 0.12),
          itemCategory: "Transport",
          suggestionText: `Choose the express train instead of the fast sleeper bus to save valuable budget for photography tickets!`,
          alternativeItemName: `${destination} Express Superfast`,
          isApplied: false,
        },
      ],
    },
  };

  if (!ai) {
    console.log("Gemini API key missing. Returning high-quality simulated travel response.");
    state.activeTrip = fallbackTrip;
    // Set dynamic alerts tailored to user destination
    state.alerts = [
      {
        id: `alert-${Date.now()}-1`,
        type: "Weather",
        severity: "Info",
        message: `Weather forecast in ${destination} indicates moderate afternoon warmth. Stay hydrated.`,
        timestamp: new Date().toISOString(),
        isApplied: false,
      },
      {
        id: `alert-${Date.now()}-2`,
        type: "Crowd",
        severity: "Warning",
        message: `High weekend queues reported near the ${destination} landmarks. Consider visiting earlier in the day!`,
        timestamp: new Date().toISOString(),
        isApplied: false,
      }
    ];
    // Sync companion routes to destination
    state.companions.forEach(c => {
      if (c.currentRoute) {
        c.currentRoute.from = currentLocation;
        c.currentRoute.to = destination;
      }
    });
    return res.json({ status: "success", trip: fallbackTrip, state });
  }

  // Use Gemini AI Agent Orchestrator to generate high-fidelity, structured custom itineraries
  try {
    const prompt = `You are the Google AI Studio Travel Agent Orchestrator for "Travel Saathi AI". 
    You need to coordinate three specialized sub-agents:
    1. Planner Agent: Creates an hour-by-hour local itinerary matching user style and interests.
    2. Budget Optimization Agent: Suggests cost cuts and ensures total costs fit user budget constraints.
    3. Live Travel Guide: Recommends realistic transportation lines, ticket prices, and distances.

    The user is traveling from: "${currentLocation}" to: "${destination}".
    Total budget constraint: ₹${safeBudget} (INR).
    Duration: ${safeDays} days.
    Travelers count: ${safeTravelers} people.
    Travel style: ${travelStyle || "Balanced"}.
    Interests: ${interests ? interests.join(", ") : "Sightseeing, Food"}.
    Transport preference: ${transportPreference ? transportPreference.join(", ") : "Any"}.
    Food preference: ${foodPreference || "No Preference"}.

    Generate a highly realistic, customized, structured JSON response detailing the complete itinerary, multiple real hotel & transport options, and budget optimization tips. Make sure all Indian local prices are perfectly estimated (e.g. street food around ₹100-200, local train ₹50-150, bus ₹200-400, budget hostel ₹400-800, etc.) so that the TOTAL itinerary budget matches the user's ₹${safeBudget} limit.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: [
            "tripId",
            "currentLocation",
            "destination",
            "totalBudget",
            "durationDays",
            "travelStyle",
            "estimatedTotalCost",
            "remainingBudget",
            "dayByDay",
            "transportOptions",
            "hotelOptions",
            "budgetOptimization",
          ],
          properties: {
            tripId: { type: Type.STRING, description: "A unique short trip ID code" },
            currentLocation: { type: Type.STRING },
            destination: { type: Type.STRING },
            totalBudget: { type: Type.NUMBER },
            durationDays: { type: Type.INTEGER },
            travelStyle: { type: Type.STRING },
            estimatedTotalCost: { type: Type.NUMBER },
            remainingBudget: { type: Type.NUMBER },
            dayByDay: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["dayNumber", "title", "date", "activities"],
                properties: {
                  dayNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  date: { type: Type.STRING },
                  activities: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      required: ["id", "time", "activity", "location", "cost", "duration", "type"],
                      properties: {
                        id: { type: Type.STRING },
                        time: { type: Type.STRING },
                        activity: { type: Type.STRING },
                        location: { type: Type.STRING },
                        cost: { type: Type.NUMBER },
                        duration: { type: Type.STRING },
                        type: { type: Type.STRING, description: "Must be one of: Food, Sightseeing, Shopping, Transport, Hotel, Leisure" },
                        walkingDistanceMeters: { type: Type.NUMBER },
                        expectedCrowd: { type: Type.STRING, description: "Low, Medium, or High" },
                        weatherConstraint: { type: Type.STRING },
                        bookingStatus: { type: Type.STRING, description: "Must be: not_required, available, or booked" },
                      },
                    },
                  },
                },
              },
            },
            transportOptions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["id", "type", "providerName", "departureTime", "arrivalTime", "price", "duration", "status"],
                properties: {
                  id: { type: Type.STRING },
                  type: { type: Type.STRING },
                  providerName: { type: Type.STRING },
                  departureTime: { type: Type.STRING },
                  arrivalTime: { type: Type.STRING },
                  price: { type: Type.NUMBER },
                  duration: { type: Type.STRING },
                  status: { type: Type.STRING },
                },
              },
            },
            hotelOptions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                required: ["id", "hotelName", "rating", "pricePerNight", "amenities", "locationDescription", "distanceFromCenter", "status"],
                properties: {
                  id: { type: Type.STRING },
                  hotelName: { type: Type.STRING },
                  rating: { type: Type.NUMBER },
                  pricePerNight: { type: Type.NUMBER },
                  amenities: { type: Type.ARRAY, items: { type: Type.STRING } },
                  locationDescription: { type: Type.STRING },
                  distanceFromCenter: { type: Type.STRING },
                  status: { type: Type.STRING },
                },
              },
            },
            budgetOptimization: {
              type: Type.OBJECT,
              required: ["appliedSavings", "remainingDifference", "suggestions"],
              properties: {
                appliedSavings: { type: Type.NUMBER },
                remainingDifference: { type: Type.NUMBER },
                suggestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: ["originalCost", "optimizedCost", "itemCategory", "suggestionText", "alternativeItemName", "isApplied"],
                    properties: {
                      originalCost: { type: Type.NUMBER },
                      optimizedCost: { type: Type.NUMBER },
                      itemCategory: { type: Type.STRING },
                      suggestionText: { type: Type.STRING },
                      alternativeItemName: { type: Type.STRING },
                      isApplied: { type: Type.BOOLEAN },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    const outputText = response.text;
    if (outputText) {
      const generatedTrip = JSON.parse(outputText.trim());
      // Set the global state active trip
      state.activeTrip = generatedTrip;

      // Add specialized alerts depending on target destination
      state.alerts = [
        {
          id: `alert-${Date.now()}-1`,
          type: "Weather",
          severity: "Info",
          message: `The weather in ${destination} is looking perfect. Temperature is around 24°C. Perfect for walking!`,
          timestamp: new Date().toISOString(),
          isApplied: false,
        },
        {
          id: `alert-${Date.now()}-2`,
          type: "Crowd",
          severity: "Warning",
          message: `Expected high afternoon footfall at peak historical spots in ${destination}. Stay ahead of schedules.`,
          timestamp: new Date().toISOString(),
          isApplied: false,
        }
      ];

      // Align active companions to the chosen route for matched realism!
      state.companions.forEach((c: any) => {
        if (c.currentRoute) {
          c.currentRoute.from = currentLocation;
          c.currentRoute.to = destination;
        }
      });

      return res.json({ status: "success", trip: generatedTrip, state });
    } else {
      throw new Error("Empty response returned from Gemini Model.");
    }
  } catch (err) {
    console.error("Gemini Planning Orchestrator failed, falling back to static seeded logic:", err);
    state.activeTrip = fallbackTrip;
    res.json({ status: "success", trip: fallbackTrip, state, note: "Fallback trip returned due to AI model parsing error." });
  }
});

// -------------------------------------------------------------
// VITE DEV SERVER AND PRODUCTION SERVING MIDDLEWARE
// -------------------------------------------------------------
async function bootstrap() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Travel Saathi AI] Operating Server booted successfully on http://0.0.0.0:${PORT}`);
  });
}

bootstrap();
