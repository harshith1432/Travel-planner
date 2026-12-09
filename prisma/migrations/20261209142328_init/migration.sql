-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "verificationStatus" TEXT NOT NULL DEFAULT 'Unverified',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Trip" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "currentLocation" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "totalBudget" REAL NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "travelersCount" INTEGER NOT NULL DEFAULT 1,
    "travelStyle" TEXT NOT NULL,
    "pace" TEXT NOT NULL DEFAULT 'Moderate',
    "wakeTimePreference" TEXT NOT NULL DEFAULT 'Standard',
    "arrivalTime" TEXT,
    "departureTime" TEXT,
    "mobilityConstraint" TEXT NOT NULL DEFAULT 'None',
    "mustSeeJson" TEXT NOT NULL DEFAULT '[]',
    "safetyFlag" BOOLEAN NOT NULL DEFAULT false,
    "indoorOutdoorTolerance" TEXT NOT NULL DEFAULT 'No Preference',
    "foodPreference" TEXT NOT NULL DEFAULT 'No Preference',
    "hotelPreference" TEXT NOT NULL DEFAULT 'No Preference',
    "transportPreferenceJson" TEXT NOT NULL DEFAULT '[]',
    "interestsJson" TEXT NOT NULL DEFAULT '[]',
    "planType" TEXT NOT NULL DEFAULT 'A',
    "planName" TEXT NOT NULL DEFAULT 'Maximum Attractions',
    "estimatedTotalCost" REAL NOT NULL DEFAULT 0,
    "remainingBudget" REAL NOT NULL DEFAULT 0,
    "walkingDistanceKm" REAL NOT NULL DEFAULT 0,
    "attractionsCount" INTEGER NOT NULL DEFAULT 0,
    "prosJson" TEXT NOT NULL DEFAULT '[]',
    "consJson" TEXT NOT NULL DEFAULT '[]',
    "overallScore" INTEGER NOT NULL DEFAULT 0,
    "recommendedTransport" TEXT NOT NULL DEFAULT 'Cab',
    "transportOptionsJson" TEXT NOT NULL DEFAULT '[]',
    "hotelOptionsJson" TEXT NOT NULL DEFAULT '[]',
    "budgetOptimizationJson" TEXT NOT NULL DEFAULT '{}',
    "alternativePlansJson" TEXT NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Trip_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Day" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tripId" TEXT NOT NULL,
    "dayNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    CONSTRAINT "Day_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Activity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dayId" TEXT NOT NULL,
    "time" TEXT NOT NULL,
    "activity" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "cost" REAL NOT NULL,
    "duration" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "walkingDistanceMeters" REAL,
    "expectedCrowd" TEXT,
    "weatherConstraint" TEXT,
    "bookingStatus" TEXT NOT NULL DEFAULT 'not_required',
    "bookingId" TEXT,
    "openingHours" TEXT,
    "transportFromPreviousJson" TEXT NOT NULL DEFAULT 'null',
    "bufferMinutesAfter" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "Activity_dayId_fkey" FOREIGN KEY ("dayId") REFERENCES "Day" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "referenceNumber" TEXT NOT NULL,
    "cost" REAL NOT NULL,
    "bookingTime" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "detailsJson" TEXT NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'Planned',
    "bookingLinkUrl" TEXT,
    CONSTRAINT "Booking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Booking_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Expense" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "tripId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "category" TEXT NOT NULL,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paymentMethod" TEXT NOT NULL DEFAULT 'Cash',
    CONSTRAINT "Expense_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Expense_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Companion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "gender" TEXT NOT NULL,
    "avatar" TEXT NOT NULL,
    "languagesJson" TEXT NOT NULL DEFAULT '[]',
    "interestsJson" TEXT NOT NULL DEFAULT '[]',
    "travelStyle" TEXT NOT NULL,
    "verificationStatus" TEXT NOT NULL,
    "rating" REAL NOT NULL,
    "trustScore" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "Match" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "companionId" TEXT NOT NULL,
    "matchPercentage" INTEGER NOT NULL,
    "sharedInterestsJson" TEXT NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'none',
    CONSTRAINT "Match_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Match_companionId_fkey" FOREIGN KEY ("companionId") REFERENCES "Companion" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "companionId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Message_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Message_companionId_fkey" FOREIGN KEY ("companionId") REFERENCES "Companion" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SafetyProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "isSOSActive" BOOLEAN NOT NULL DEFAULT false,
    "sosTriggerTime" DATETIME,
    "liveLocationShared" BOOLEAN NOT NULL DEFAULT false,
    "nearestSafeZone" TEXT NOT NULL DEFAULT '',
    "contactsJson" TEXT NOT NULL DEFAULT '[]',
    CONSTRAINT "SafetyProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Alert" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tripId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "affectedActivityId" TEXT,
    "suggestedAlternative" TEXT,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isApplied" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Alert_tripId_fkey" FOREIGN KEY ("tripId") REFERENCES "Trip" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Match_userId_companionId_key" ON "Match"("userId", "companionId");

-- CreateIndex
CREATE UNIQUE INDEX "SafetyProfile_userId_key" ON "SafetyProfile"("userId");
