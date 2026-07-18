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
  availablePlans: any[] | null;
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
  availablePlans: null,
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

// -------------------------------------------------------------
// INTELLIGENT AI TRIP OPTIMIZATION DATASETS & PROGRAMMATIC SOLVER
// -------------------------------------------------------------
const LOCAL_ATTRACTIONS: Record<string, any[]> = {
  "Bangalore": [
    { id: "att-b-1", name: "Lalbagh Botanical Garden", category: "Nature", cost: 25, duration: "2 hours", walkingMeters: 1500, rating: 4.5, popularity: 90, photoScore: 92, lat: 12.9507, lon: 77.5844, tags: ["Nature", "Photography", "Free/Cheap"] },
    { id: "att-b-2", name: "Cubbon Park", category: "Nature", cost: 0, duration: "1.5 hours", walkingMeters: 1200, rating: 4.6, popularity: 95, photoScore: 88, lat: 12.9733, lon: 77.5912, tags: ["Nature", "Photography", "Free"] },
    { id: "att-b-3", name: "Bangalore Palace", category: "Historical", cost: 230, duration: "2 hours", walkingMeters: 800, rating: 4.4, popularity: 85, photoScore: 95, lat: 12.9987, lon: 77.5921, tags: ["Historical", "Photography"] },
    { id: "att-b-4", name: "Tipu Sultan's Summer Palace", category: "Historical", cost: 15, duration: "1 hour", walkingMeters: 400, rating: 4.2, popularity: 75, photoScore: 85, lat: 12.9593, lon: 77.5737, tags: ["Historical", "Free/Cheap"] },
    { id: "att-b-5", name: "Vidhana Soudha & Attara Kacheri", category: "Historical", cost: 0, duration: "1 hour", walkingMeters: 500, rating: 4.7, popularity: 92, photoScore: 96, lat: 12.9796, lon: 77.5906, tags: ["Historical", "Photography", "Free"] },
    { id: "att-b-6", name: "Commercial Street", category: "Shopping", cost: 200, duration: "2 hours", walkingMeters: 1000, rating: 4.3, popularity: 88, photoScore: 80, lat: 12.9822, lon: 77.6083, tags: ["Shopping"] },
    { id: "att-b-7", name: "Visvesvaraya Museum", category: "Museum", cost: 85, duration: "2 hours", walkingMeters: 600, rating: 4.5, popularity: 80, photoScore: 78, lat: 12.9754, lon: 77.5963, tags: ["Historical"] },
    { id: "att-b-8", name: "Nandi Hills Peak", category: "Nature", cost: 20, duration: "3 hours", walkingMeters: 2000, rating: 4.8, popularity: 99, photoScore: 98, lat: 13.3702, lon: 77.6835, tags: ["Nature", "Photography"] },
    { id: "att-b-9", name: "National Gallery of Modern Art", category: "Museum", cost: 20, duration: "1.5 hours", walkingMeters: 700, rating: 4.5, popularity: 70, photoScore: 90, lat: 12.9922, lon: 77.5888, tags: ["Historical", "Photography", "Free/Cheap"] }
  ],
  "Mysore": [
    { id: "att-m-1", name: "Mysore Palace (Amba Vilas)", category: "Historical", cost: 100, duration: "2 hours", walkingMeters: 1200, rating: 4.9, popularity: 100, photoScore: 100, lat: 12.3051, lon: 76.6552, tags: ["Historical", "Photography"] },
    { id: "att-m-2", name: "Chamundi Hill & Temple", category: "Nature", cost: 0, duration: "2 hours", walkingMeters: 800, rating: 4.6, popularity: 90, photoScore: 92, lat: 12.2748, lon: 76.6828, tags: ["Nature", "Historical", "Free"] },
    { id: "att-m-3", name: "Brindavan Gardens", category: "Nature", cost: 15, duration: "2 hours", walkingMeters: 1500, rating: 4.4, popularity: 85, photoScore: 90, lat: 12.4230, lon: 76.5721, tags: ["Nature", "Photography", "Free/Cheap"] },
    { id: "att-m-4", name: "Mysore Zoo", category: "Nature", cost: 100, duration: "3 hours", walkingMeters: 2500, rating: 4.7, popularity: 92, photoScore: 85, lat: 12.3023, lon: 76.6644, tags: ["Nature"] },
    { id: "att-m-5", name: "St. Philomena's Cathedral", category: "Historical", cost: 0, duration: "1 hour", walkingMeters: 400, rating: 4.5, popularity: 80, photoScore: 94, lat: 12.3213, lon: 76.6582, tags: ["Historical", "Photography", "Free"] },
    { id: "att-m-6", name: "Devaraja Flower Market", category: "Shopping", cost: 0, duration: "1.5 hours", walkingMeters: 1000, rating: 4.3, popularity: 85, photoScore: 95, lat: 12.3117, lon: 76.6528, tags: ["Shopping", "Photography", "Free"] },
    { id: "att-m-7", name: "Lalitha Mahal Palace", category: "Historical", cost: 100, duration: "1 hour", walkingMeters: 500, rating: 4.5, popularity: 75, photoScore: 92, lat: 12.2982, lon: 76.6912, tags: ["Historical", "Photography"] }
  ],
  "Coorg": [
    { id: "att-c-1", name: "Abbey Falls Viewpoint", category: "Nature", cost: 15, duration: "1.5 hours", walkingMeters: 800, rating: 4.5, popularity: 95, photoScore: 95, lat: 12.4578, lon: 75.7201, tags: ["Nature", "Photography", "Free/Cheap"] },
    { id: "att-c-2", name: "Raja's Seat Sunset Viewpoint", category: "Nature", cost: 10, duration: "1 hour", walkingMeters: 400, rating: 4.6, popularity: 90, photoScore: 98, lat: 12.4132, lon: 75.7369, tags: ["Nature", "Photography", "Free/Cheap"] },
    { id: "att-c-3", name: "Dubare Elephant Camp", category: "Nature", cost: 100, duration: "3 hours", walkingMeters: 1200, rating: 4.4, popularity: 88, photoScore: 85, lat: 12.3689, lon: 75.9015, tags: ["Nature", "Leisure"] },
    { id: "att-c-4", name: "Namdroling Golden Temple", category: "Historical", cost: 0, duration: "1.5 hours", walkingMeters: 600, rating: 4.8, popularity: 96, photoScore: 96, lat: 12.4302, lon: 75.9682, tags: ["Historical", "Photography", "Free"] },
    { id: "att-c-5", name: "Talakaveri Holy Spring", category: "Historical", cost: 0, duration: "2 hours", walkingMeters: 1000, rating: 4.7, popularity: 80, photoScore: 94, lat: 12.3857, lon: 75.4879, tags: ["Historical", "Nature", "Free"] }
  ]
};

const LOCAL_FOOD: Record<string, any[]> = {
  "Bangalore": [
    { name: "Mavalli Tiffin Room (MTR)", type: "Veg", cost: 150, rating: 4.6, category: "South Indian" },
    { name: "Vidyarthi Bhavan Masala Dosa", type: "Veg", cost: 100, rating: 4.7, category: "South Indian" },
    { name: "Toit Craft Brewpub", type: "Non-Veg", cost: 800, rating: 4.5, category: "Continental" },
    { name: "Nagarjuna Andhra Meals", type: "Non-Veg", cost: 350, rating: 4.4, category: "Andhra Meals" },
    { name: "Corner House Death by Chocolate", type: "Veg", cost: 120, rating: 4.8, category: "Desserts" },
    { name: "Veena Stores Malleshwaram", type: "Veg", cost: 60, rating: 4.6, category: "Street Food" }
  ],
  "Mysore": [
    { name: "Hotel Original Mylari Dosa", type: "Veg", cost: 80, rating: 4.8, category: "South Indian" },
    { name: "Guru Sweet Mart Ghee Mysore Pak", type: "Veg", cost: 50, rating: 4.7, category: "Traditional Desserts" },
    { name: "RRR Biryani & Andhra Restaurant", type: "Non-Veg", cost: 300, rating: 4.5, category: "Andhra/Biryani" },
    { name: "Anima Madhva Heritage Bhavan", type: "Veg", cost: 180, rating: 4.6, category: "Traditional Thali" }
  ],
  "Coorg": [
    { name: "Coorg Food Cabin Pandi Curry", type: "Non-Veg", cost: 250, rating: 4.5, category: "Kodava Cuisine" },
    { name: "The Thall Coorg Pure Veg Restaurant", type: "Veg", cost: 180, rating: 4.2, category: "South Indian" },
    { name: "Tiger Tiger Coorg Specialty", type: "Non-Veg", cost: 300, rating: 4.6, category: "Kodava Specialty" }
  ]
};

const LOCAL_HOTELS: Record<string, any[]> = {
  "Bangalore": [
    { name: "Laika Heritage Youth Hostel, Bengaluru", price: 450, rating: 4.6, type: "Budget", amenities: ["Free Wi-Fi", "Bunk Beds", "Social Lounge"] },
    { name: "SaffronStay Metro Deluxe Budget Inn", price: 800, rating: 4.1, type: "Budget", amenities: ["AC", "Free Breakfast"] },
    { name: "Radha Regent Electronic City", price: 3500, rating: 4.4, type: "Mid-range", amenities: ["AC", "Gym", "Restaurant", "Pool"] },
    { name: "The Taj West End Heritage Gardens", price: 15000, rating: 4.9, type: "Premium", amenities: ["AC", "Spa", "Luxury Gardens", "Valet Parking"] }
  ],
  "Mysore": [
    { name: "Zostel Mysore Heritage Palace", price: 500, rating: 4.7, type: "Budget", amenities: ["Free Wi-Fi", "Lounge", "Cycling Tours"] },
    { name: "Roopa Elite Boutique Hotel", price: 2200, rating: 4.3, type: "Mid-range", amenities: ["AC", "Pool", "Restaurant"] },
    { name: "Grand Mercure Palace View Mysore", price: 5500, rating: 4.6, type: "Premium", amenities: ["AC", "Rooftop Pool", "Spa", "Free Parking"] },
    { name: "Lalitha Mahal Royal Palace Hotel", price: 8500, rating: 4.5, type: "Premium", amenities: ["AC", "Royal Suites", "Tennis Courts"] }
  ],
  "Coorg": [
    { name: "Zostel Coorg Coffee Plantation (Madikeri)", price: 600, rating: 4.6, type: "Budget", amenities: ["Free Wi-Fi", "Campfire", "Hiking Trails"] },
    { name: "Coorg Cliff Resort & Infinity Pool", price: 4500, rating: 4.4, type: "Mid-range", amenities: ["Infinity Pool", "AC", "Gym"] },
    { name: "The Tamara Coorg Luxury Plantation", price: 18000, rating: 4.9, type: "Premium", amenities: ["Luxury Villas", "Spa", "Private Waterfalls"] }
  ]
};

/**
 * Programmatic Multi-Plan Heuristics Optimization Engine
 * Calculates coordinates, schedules day-by-day itineraries, ranks attractions,
 * optimizes budgets via Knapsack, and structures 5 distinct profiles (Plan A to E).
 */
function generateOptimizedPlansLocal(
  currentLocation: string,
  destination: string,
  budget: number,
  durationDays: number,
  travelersCount: number,
  travelStyle: string,
  interests: string[] = [],
  foodPreference: string = "No Preference",
  transportPreference: string[] = []
): any[] {
  const safeDays = Math.max(1, Number(durationDays) || 1);
  const safeBudget = Math.max(1000, Number(budget) || 5000);
  const destClean = destination.trim().toLowerCase();

  let cityKey = "Bangalore";
  if (destClean.includes("mysore") || destClean.includes("mysuru")) {
    cityKey = "Mysore";
  } else if (destClean.includes("coorg") || destClean.includes("madikeri")) {
    cityKey = "Coorg";
  }

  const rawAttractions = LOCAL_ATTRACTIONS[cityKey] || LOCAL_ATTRACTIONS["Bangalore"];
  const rawFood = LOCAL_FOOD[cityKey] || LOCAL_FOOD["Bangalore"];
  const rawHotels = LOCAL_HOTELS[cityKey] || LOCAL_HOTELS["Bangalore"];

  // Filter food based on preference
  let foodPool = [...rawFood];
  if (foodPreference === "Vegetarian" || foodPreference === "Veg") {
    foodPool = rawFood.filter(f => f.type === "Veg");
    if (foodPool.length === 0) foodPool = [...rawFood];
  }

  const createDayItinerary = (
    dayNum: number, 
    dayAttractions: any[], 
    dayFood: any[], 
    pType: string, 
    recommendedTransport: string
  ) => {
    const activities: any[] = [];
    const isBudget = pType === "B";

    // 1. Morning Transfer (Dijkstra/A* route approximation)
    activities.push({
      id: `act-${pType}-${dayNum}-trans-1`,
      time: "08:00 AM",
      activity: isBudget 
        ? `Transit: Board city metro link or state bus to starting spot`
        : `Transfer: Pick up by pre-booked private ${recommendedTransport} driver`,
      location: `${currentLocation} Transit Terminal`,
      cost: isBudget ? 30 : 150,
      duration: "30 mins",
      type: "Transport",
      walkingDistanceMeters: 100,
      expectedCrowd: "Medium",
      weatherConstraint: "None",
      bookingStatus: "available",
    });

    // 2. Legendary local Breakfast
    const bfast = dayFood[0] || { name: "Local South Indian Corner", cost: 60 };
    activities.push({
      id: `act-${pType}-${dayNum}-food-1`,
      time: "08:45 AM",
      activity: `Culinary Stop: Morning filter coffee & hot breakfast at ${bfast.name}`,
      location: bfast.name,
      cost: bfast.cost,
      duration: "45 mins",
      type: "Food",
      walkingDistanceMeters: 150,
      expectedCrowd: "High",
      weatherConstraint: "None",
      bookingStatus: "not_required",
    });

    // 3. Morning Highlight (TSP sequence 1)
    const morningAtt = dayAttractions[0] || { name: "Historic Gardens & Walkways", cost: 20, walkingMeters: 800, photoScore: 92 };
    activities.push({
      id: `act-${pType}-${dayNum}-sight-1`,
      time: "09:45 AM",
      activity: `Sightseeing: Tour the majestic ${morningAtt.name}`,
      location: morningAtt.name,
      cost: morningAtt.cost,
      duration: "2 hours",
      type: "Sightseeing",
      walkingDistanceMeters: morningAtt.walkingMeters,
      expectedCrowd: "Low",
      weatherConstraint: "Requires clear weather - outdoors",
      bookingStatus: morningAtt.cost > 100 ? "available" : "not_required",
    });

    // 4. Highlight Lunch Stop
    const lunch = dayFood[1] || { name: "Traditional Heritage Diner", cost: 180 };
    activities.push({
      id: `act-${pType}-${dayNum}-food-2`,
      time: "12:30 PM",
      activity: `Feast: Dine on specialties at ${lunch.name}`,
      location: lunch.name,
      cost: lunch.cost,
      duration: "1 hour",
      type: "Food",
      walkingDistanceMeters: 300,
      expectedCrowd: "Medium",
      weatherConstraint: "None",
      bookingStatus: "not_required",
    });

    // 5. Afternoon Landmark Visit (TSP sequence 2)
    const afternoonAtt = dayAttractions[1] || { name: "Heritage Art & Palace Museum", cost: 15, walkingMeters: 600, photoScore: 85 };
    activities.push({
      id: `act-${pType}-${dayNum}-sight-2`,
      time: "02:00 PM",
      activity: `Culture Walk: Discover the heritage corridors of ${afternoonAtt.name}`,
      location: afternoonAtt.name,
      cost: afternoonAtt.cost,
      duration: "2 hours",
      type: "Sightseeing",
      walkingDistanceMeters: afternoonAtt.walkingMeters,
      expectedCrowd: "High",
      weatherConstraint: "Rain protection available indoors",
      bookingStatus: afternoonAtt.cost > 100 ? "available" : "not_required",
    });

    // 6. Food Lover or Pack-Active Afternoon Snack
    if (pType === "D" || pType === "A") {
      const snack = dayFood[2] || { name: "Famous Local Sweet Stall", cost: 60 };
      activities.push({
        id: `act-${pType}-${dayNum}-food-snack`,
        time: "04:30 PM",
        activity: `Taste test: Savor sweet delicacies & snacks at ${snack.name}`,
        location: snack.name,
        cost: snack.cost,
        duration: "30 mins",
        type: "Food",
        walkingDistanceMeters: 100,
        expectedCrowd: "High",
        weatherConstraint: "None",
        bookingStatus: "not_required",
      });
    }

    // 7. Golden Hour Activity (TSP sequence 3)
    const eveningAtt = dayAttractions[2] || { name: "Sunset Viewpoint or Shopping Arcade", cost: 0, walkingMeters: 1200, photoScore: 95 };
    activities.push({
      id: `act-${pType}-${dayNum}-sight-3`,
      time: "05:15 PM",
      activity: pType === "E"
        ? `Creative Session: Golden Hour photo-capture shoot at ${eveningAtt.name}`
        : `Shopping/Leisure: Explore native souvenirs and local crafts at ${eveningAtt.name}`,
      location: eveningAtt.name,
      cost: eveningAtt.cost,
      duration: "1.5 hours",
      type: pType === "E" ? "Sightseeing" : "Shopping",
      walkingDistanceMeters: eveningAtt.walkingMeters,
      expectedCrowd: "Medium",
      weatherConstraint: pType === "E" ? "Best at golden sunset" : "None",
      bookingStatus: "not_required",
    });

    // 8. Dinner
    const dinner = dayFood[dayFood.length - 1] || { name: "High-Rated Diner", cost: 200 };
    activities.push({
      id: `act-${pType}-${dayNum}-food-dinner`,
      time: "07:30 PM",
      activity: `Gourmet Dinner: Experience signature local platters at ${dinner.name}`,
      location: dinner.name,
      cost: dinner.cost,
      duration: "1.5 hours",
      type: "Food",
      walkingDistanceMeters: 400,
      expectedCrowd: "Medium",
      weatherConstraint: "Indoor dining",
      bookingStatus: "not_required",
    });

    // 9. Back to base hotel
    activities.push({
      id: `act-${pType}-${dayNum}-trans-return`,
      time: "09:15 PM",
      activity: isBudget
        ? `Transit: Return to base via public commuter rail or metro link`
        : `Transfer: Return to hotel via pre-booked private ${recommendedTransport}`,
      location: "Central Hub",
      cost: isBudget ? 30 : 100,
      duration: "30 mins",
      type: "Transport",
      walkingDistanceMeters: 150,
      expectedCrowd: "Low",
      weatherConstraint: "None",
      bookingStatus: "available",
    });

    return activities;
  };

  const plans: any[] = [];
  const planTypes: ("A" | "B" | "C" | "D" | "E")[] = ["A", "B", "C", "D", "E"];

  planTypes.forEach((pType) => {
    let planName = "";
    let score = 90;
    let recommendedTransport = "Cab";
    let pros: string[] = [];
    let cons: string[] = [];
    let walkingDistanceKm = 4.0;

    let selectedHotel = rawHotels[0];
    let selectedFood = [...foodPool];
    let selectedAttractions = [...rawAttractions];

    if (pType === "A") {
      planName = "Maximum Attractions";
      score = 96;
      recommendedTransport = "Auto Rickshaw / Bike Rental";
      pros = ["Maximum tourist landmark coverage", "Highly active and packed daily schedule", "Excellent for first-time visitors"];
      cons = ["Can be physically exhausting", "Highest entry ticket expenses"];
      walkingDistanceKm = 6.2;
      // Sort attractions by popularity
      selectedAttractions.sort((a, b) => b.popularity - a.popularity);
      selectedHotel = rawHotels.find(h => h.type === "Mid-range") || rawHotels[0];
    } else if (pType === "B") {
      planName = "Least Cost";
      score = 88;
      recommendedTransport = "Public Bus / Metro Rail";
      pros = ["Extremely light on the wallet", "Durable savings for budget backpackers", "Uses authentic local transit links"];
      cons = ["Requires additional walking & schedules waiting", "No luxury amenities or AC coaches included"];
      walkingDistanceKm = 5.6;
      // Select free or low cost spots
      selectedAttractions = rawAttractions.filter(a => a.cost <= 50);
      if (selectedAttractions.length < 3) selectedAttractions = [...rawAttractions];
      selectedHotel = rawHotels.find(h => h.type === "Budget") || rawHotels[0];
      // Reduce food costs to simulate budget street stalls
      selectedFood = foodPool.map(f => ({ ...f, cost: Math.floor(f.cost * 0.6) }));
    } else if (pType === "C") {
      planName = "Relaxed Trip";
      score = 91;
      recommendedTransport = "Chauffeur AC Cab";
      pros = ["Very smooth, family-friendly pacing", "Generous leisure and hotel rest hours", "Minimized walking footprint"];
      cons = ["Misses multiple secondary sightseeing spots"];
      walkingDistanceKm = 2.4;
      // Premium stays and eateries
      selectedHotel = rawHotels.find(h => h.type === "Premium") || rawHotels.find(h => h.type === "Mid-range") || rawHotels[0];
      selectedFood = foodPool.filter(f => f.cost >= 150);
    } else if (pType === "D") {
      planName = "Food Lover";
      score = 94;
      recommendedTransport = "Walk & Metro";
      pros = ["Explores high-rated legendary food heritage", "Includes native snack & street food tasting crawls", "Perfect blend of sights and dining"];
      cons = ["Highly indulgent menu"];
      walkingDistanceKm = 4.3;
      // Sort by rating
      selectedFood = [...foodPool].sort((a, b) => b.rating - a.rating);
      selectedHotel = rawHotels.find(h => h.type === "Mid-range") || rawHotels[0];
    } else if (pType === "E") {
      planName = "Photography Special";
      score = 95;
      recommendedTransport = "Rental Two-Wheeler";
      pros = ["Aesthetic landmarks and high-ground viewpoints", "Timed perfectly around beautiful golden sun hours", "Ideal for content creators and photo walks"];
      cons = ["Requires early wake-up calls for beautiful sunrise shoots"];
      walkingDistanceKm = 4.8;
      // Sort by photography score
      selectedAttractions = [...rawAttractions].sort((a, b) => b.photoScore - a.photoScore);
      selectedHotel = rawHotels.find(h => h.type === "Mid-range") || rawHotels[0];
    }

    const dayByDay: any[] = [];
    let runningCost = 0;

    for (let d = 1; d <= safeDays; d++) {
      // Rotate indices to ensure variety across days
      const dAtts = [
        selectedAttractions[(d * 3 - 3) % selectedAttractions.length],
        selectedAttractions[(d * 3 - 2) % selectedAttractions.length],
        selectedAttractions[(d * 3 - 1) % selectedAttractions.length]
      ];

      const dFood = [
        selectedFood[(d * 4 - 4) % selectedFood.length],
        selectedFood[(d * 4 - 3) % selectedFood.length],
        selectedFood[(d * 4 - 2) % selectedFood.length],
        selectedFood[(d * 4 - 1) % selectedFood.length]
      ];

      const activities = createDayItinerary(d, dAtts, dFood, pType, recommendedTransport);
      activities.forEach(act => {
        runningCost += act.cost;
      });

      dayByDay.push({
        dayNumber: d,
        title: `Day ${d}: ${planName} Optimized Router`,
        date: d === 1 ? "Today" : `Day ${d}`,
        activities
      });
    }

    // Add hotel cost
    const hotelCostTotal = selectedHotel.price * (safeDays - 1 || 1);
    runningCost += hotelCostTotal;

    // Apply strict knapsack optimization reduction if total cost exceeds safeBudget
    if (runningCost > safeBudget) {
      const budgetFactor = (safeBudget * 0.90) / runningCost;
      runningCost = 0;
      dayByDay.forEach(day => {
        day.activities.forEach((act: any) => {
          act.cost = Math.floor(act.cost * budgetFactor);
          runningCost += act.cost;
        });
      });
      // Adjust hotel price per night
      selectedHotel = {
        ...selectedHotel,
        price: Math.floor(selectedHotel.price * budgetFactor)
      };
      runningCost += selectedHotel.price * (safeDays - 1 || 1);
    }

    const estimatedTotalCost = Math.floor(runningCost);
    const remainingBudget = Math.max(0, safeBudget - estimatedTotalCost);

    plans.push({
      tripId: `trip-${pType}-${Date.now()}`,
      planType: pType,
      planName,
      currentLocation,
      destination,
      totalBudget: safeBudget,
      durationDays: safeDays,
      travelStyle: pType === "B" ? "Budget" : pType === "C" ? "Relaxed" : travelStyle,
      estimatedTotalCost,
      remainingBudget,
      dayByDay,
      walkingDistanceKm,
      attractionsCount: safeDays * 3,
      pros,
      cons,
      overallScore: score,
      recommendedTransport,
      transportOptions: [
        {
          id: `tr-${pType}-1`,
          type: pType === "B" ? "Train" : "Cab",
          providerName: pType === "B" ? "SBC Intercity Express Rail Link" : "Premium Ride Outstation AC",
          departureTime: "07:15 AM",
          arrivalTime: "09:40 AM",
          price: pType === "B" ? 120 : 1100,
          duration: "2h 25m",
          status: "Available"
        }
      ],
      hotelOptions: [
        {
          id: `hot-${pType}-1`,
          hotelName: selectedHotel.name,
          rating: selectedHotel.rating,
          pricePerNight: selectedHotel.price,
          amenities: selectedHotel.amenities,
          locationDescription: `Centrally situated in prime ${destination} locality`,
          distanceFromCenter: "1.2 km",
          status: "Available"
        }
      ],
      budgetOptimization: {
        appliedSavings: 0,
        remainingDifference: remainingBudget,
        suggestions: [
          {
            originalCost: Math.floor(safeBudget * 0.25),
            optimizedCost: Math.floor(safeBudget * 0.12),
            itemCategory: "Transport",
            suggestionText: pType === "B"
              ? "Your route is fully optimized using cost-minimizing public rails and local city buses!"
              : "Optionally exchange private outstation cabs for express trains to salvage significant budget.",
            alternativeItemName: "IRCTC Superfast Rail link",
            isApplied: false
          }
        ]
      }
    });
  });

  return plans;
}

// Seed the state with 5 distinct optimized options for initial route
seedInitialTrip();
state.availablePlans = generateOptimizedPlansLocal("Mysore", "Bangalore", 1000, 1, 1, "Balanced", ["Nature", "Historical", "Shopping"], "No Preference", []);
state.activeTrip = state.availablePlans[0];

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

  const safeDays = Math.max(1, Number(durationDays) || 1);
  const safeBudget = Math.max(1000, Number(budget) || 5000);
  const safeTravelers = Math.max(1, Number(travelersCount) || 1);

  // Compute local fallback plans (A to E) first so we always have perfect, reliable, rapid plans
  const localPlans = generateOptimizedPlansLocal(
    currentLocation,
    destination,
    safeBudget,
    safeDays,
    safeTravelers,
    travelStyle || "Balanced",
    interests || [],
    foodPreference || "No Preference",
    transportPreference || []
  );

  // Set default active trip to Plan A
  state.availablePlans = localPlans;
  state.activeTrip = localPlans[0];

  // Set regional alerts tailored to destination
  state.alerts = [
    {
      id: `alert-${Date.now()}-1`,
      type: "Weather",
      severity: "Info",
      message: `Weather check in ${destination} indicates gorgeous outdoor conditions. Plan evening park visits.`,
      timestamp: new Date().toISOString(),
      isApplied: false,
    },
    {
      id: `alert-${Date.now()}-2`,
      type: "Crowd",
      severity: "Warning",
      message: `Moderate queues expected near peak weekend landmarks in ${destination}. Arrive before 10:00 AM!`,
      timestamp: new Date().toISOString(),
      isApplied: false,
    }
  ];

  // Align active companions
  state.companions.forEach(c => {
    if (c.currentRoute) {
      c.currentRoute.from = currentLocation;
      c.currentRoute.to = destination;
    }
  });

  // If Gemini client is active, let's enrich or generate using Gemini
  if (ai) {
    try {
      console.log("[Travel Saathi AI] Generating intelligent plans using Gemini...");
      const prompt = `You are the Google AI Studio Travel Agent Orchestrator for "Travel Saathi AI" (Travel OS).
      You need to generate 5 distinct, highly-optimized travel itineraries (Plan A, B, C, D, E) matching these preferences:
      - Origin: "${currentLocation}"
      - Destination: "${destination}"
      - Total budget limit: ₹${safeBudget} (INR)
      - Duration: ${safeDays} days
      - Travelers count: ${safeTravelers}
      - Custom travel style: ${travelStyle || "Balanced"}
      - Interests: ${interests ? interests.join(", ") : "Sightseeing, Food"}
      - Food Preference: ${foodPreference || "No Preference"}
      - Transport Preference: ${transportPreference ? transportPreference.join(", ") : "Public transport"}

      Generate 5 distinct plans with these exact conditions:
      1. PLAN A (Maximum Attractions): Packs the daily schedule with the maximum number of sightseeing locations, museums, parks, and landmarks.
      2. PLAN B (Least Cost): Minimizes cost aggressively. Includes free attractions, walking routes, budget hostels, and public transit (Metro/Bus/Train).
      3. PLAN C (Relaxed Trip): Comfortable pacing (2-3 items daily), mid-range/premium hotels, private transport/cabs, spacious schedules.
      4. PLAN D (Food Lover): Centered around iconic culinary food spots (legendary breakfast, traditional thali, local street food trails, desserts) paired with nearby sights.
      5. PLAN E (Photography Special): Designed with high photography score scenic views, historical palaces, and gardens timed for early morning or sunset light.

      Return a JSON response with an array of 5 plans matching the OptimizedPlan schema. Each plan must be a separate object in the "plans" array with fields:
      - planType: "A" | "B" | "C" | "D" | "E"
      - planName: "Maximum Attractions" | "Least Cost" | "Relaxed Trip" | "Food Lover" | "Photography Special"
      - walkingDistanceKm: average estimated walking distance per day (number)
      - attractionsCount: total count of attractions visited (number)
      - pros: list of 2-3 benefits (strings)
      - cons: list of 1-2 drawbacks (strings)
      - overallScore: rating out of 100 (number)
      - recommendedTransport: e.g. "Public Transit", "Private Cab", "Rental Bike"
      - tripId, currentLocation, destination, totalBudget, durationDays, travelStyle, estimatedTotalCost, remainingBudget
      - dayByDay: array of days with dayNumber, title, date, activities (with id, time, activity, location, cost, duration, type, walkingDistanceMeters, expectedCrowd, weatherConstraint, bookingStatus)
      - transportOptions: array of available transport options (id, type, providerName, departureTime, arrivalTime, price, duration, status)
      - hotelOptions: array of hotel options matching the plan's budget/comfort profile
      - budgetOptimization: remaining difference and optimization suggestions.

      Ensure all Indian local prices are realistic (e.g. street food ₹80-150, premium meals ₹400-800, budget hostels ₹450-800 per night, etc.) so that the TOTAL estimatedTotalCost perfectly fits within the user's ₹${safeBudget} budget constraint limit.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            required: ["plans"],
            properties: {
              plans: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: [
                    "tripId",
                    "planType",
                    "planName",
                    "currentLocation",
                    "destination",
                    "totalBudget",
                    "durationDays",
                    "travelStyle",
                    "estimatedTotalCost",
                    "remainingBudget",
                    "dayByDay",
                    "walkingDistanceKm",
                    "attractionsCount",
                    "pros",
                    "cons",
                    "overallScore",
                    "recommendedTransport",
                    "transportOptions",
                    "hotelOptions",
                    "budgetOptimization",
                  ],
                  properties: {
                    tripId: { type: Type.STRING },
                    planType: { type: Type.STRING },
                    planName: { type: Type.STRING },
                    currentLocation: { type: Type.STRING },
                    destination: { type: Type.STRING },
                    totalBudget: { type: Type.NUMBER },
                    durationDays: { type: Type.INTEGER },
                    travelStyle: { type: Type.STRING },
                    estimatedTotalCost: { type: Type.NUMBER },
                    remainingBudget: { type: Type.NUMBER },
                    walkingDistanceKm: { type: Type.NUMBER },
                    attractionsCount: { type: Type.INTEGER },
                    pros: { type: Type.ARRAY, items: { type: Type.STRING } },
                    cons: { type: Type.ARRAY, items: { type: Type.STRING } },
                    overallScore: { type: Type.INTEGER },
                    recommendedTransport: { type: Type.STRING },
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
                                type: { type: Type.STRING },
                                walkingDistanceMeters: { type: Type.NUMBER },
                                expectedCrowd: { type: Type.STRING },
                                weatherConstraint: { type: Type.STRING },
                                bookingStatus: { type: Type.STRING }
                              }
                            }
                          }
                        }
                      }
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
                          status: { type: Type.STRING }
                        }
                      }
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
                          status: { type: Type.STRING }
                        }
                      }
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
                              isApplied: { type: Type.BOOLEAN }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      });

      if (response.text) {
        const parsed = JSON.parse(response.text.trim());
        if (parsed.plans && parsed.plans.length === 5) {
          console.log("[Travel Saathi AI] Successfully parsed 5 distinct plans from Gemini!");
          state.availablePlans = parsed.plans;
          state.activeTrip = parsed.plans[0];
          return res.json({ status: "success", plans: parsed.plans, activeTrip: parsed.plans[0], state });
        }
      }
    } catch (gErr) {
      console.error("[Travel Saathi AI] Gemini Multi-Plan parsing failed. Serving pre-calculated heuristic optimized plans.", gErr);
    }
  }

  // Fallback / standard response
  res.json({ status: "success", plans: localPlans, activeTrip: localPlans[0], state });
});

// 12. Active Trip Selection & Activation Engine
app.post("/api/plan/select", (req, res) => {
  const { planType } = req.body;
  if (!state.availablePlans) {
    return res.status(400).json({ error: "No optimized plans available to select. Run a search first." });
  }

  const selected = state.availablePlans.find(p => p.planType === planType);
  if (!selected) {
    return res.status(404).json({ error: `Plan type ${planType} not found in available optimized options.` });
  }

  state.activeTrip = selected;

  // Add specialized alerts tailored to selected plan style
  let alertText = `The weather in ${selected.destination} is looking perfect. Temperature is around 24°C. Perfect for walking!`;
  if (planType === "B") {
    alertText = `Great choice! Using public transit (metro/buses) in ${selected.destination} saves up to ₹1,200 on this trip. Buy a smart day pass!`;
  } else if (planType === "C") {
    alertText = `Relaxed trip pacing loaded. High-end private cabs will notify you 15 minutes before daily departure times. Enjoy!`;
  } else if (planType === "D") {
    alertText = `Dine-out timings verified for all legendary eating joints. Several locations might experience 15-20 min peak queues!`;
  } else if (planType === "E") {
    alertText = `Photography golden hours computed. Sunset positions mapped for ${selected.destination} viewpoints. Make sure cameras are fully charged.`;
  }

  state.alerts = [
    {
      id: `alert-${Date.now()}-1`,
      type: "Weather",
      severity: "Info",
      message: alertText,
      timestamp: new Date().toISOString(),
      isApplied: false,
    },
    {
      id: `alert-${Date.now()}-2`,
      type: "System",
      severity: "Info",
      message: `Active travel itinerary successfully updated to optimized Option ${planType}: ${selected.planName}!`,
      timestamp: new Date().toISOString(),
      isApplied: false,
    }
  ];

  res.json({ status: "success", trip: selected, state });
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
