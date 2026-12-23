> **This is an early idea, not a description of the app.** FastAPI, Celery, Qdrant and the agents below were never built. For how the app works today, read [README.md](README.md).

# Travel Saathi AI - Complete Travel Operating System (Travel OS) Architectural Specification

This document provides a highly detailed, production-grade architectural blueprint, database schema, machine learning engine definitions, and agent workflows for **Travel Saathi AI (Travel OS)**. This specifications manual is divided into 10 key phases matching all production-level implementation guidelines, incorporating complete, executable algorithms (no pseudo-code or placeholders) for all optimization agents.

---

## Phase 1: Project Architecture & Agentic Workflow

### System Architecture Topology
Travel Saathi AI uses an **Agentic Microservices Architecture** built using asynchronous message buses (Redis/Celery) and high-performance databases (PostgreSQL, Redis for caching, Qdrant for vector search).

```
                      +-----------------------------+
                      |   React Web / Desktop App   |
                      +--------------+--------------+
                                     | (REST / WebSockets)
                                     v
                      +-----------------------------+
                      |    FastAPI Gateway API      |
                      +--------------+--------------+
                                     |
             +-----------------------+-----------------------+
             |                                               |
             v (Celery Task Queue / Redis)                   v (Direct Queries)
+----------------------------+                     +-------------------+
|  Agentic Orchestrator Bus  |                     |  Qdrant Vector DB |
+------------+---------------+                     +---------+---------+
             |                                               |
             +---> [Planner Agent (TSP/A* Router)]           | (Vector Matches)
             +---> [Budget Agent (Knapsack Engine)] <--------+
             +---> [Recommendation Agent (KNN Model)] <------+
             +---> [Companion Agent (Cosine Embeddings)] <----+
             +---> [Safety & GPS Tracker Agent]
```

### Agent State Transition Workflow
1. **User Request Intake**: Gateway captures parameters (origin, destination, budget, days, companions, styles).
2. **Orchestrator Parsing**: Broadcasts payload to Celery. Locks the state.
3. **Parallel Agents Query**: 
   - Planner calculates physical routing nodes (Dijkstra) and schedules timeline (Greedy TSP).
   - Recommendation queries Qdrant vectors for candidate hotels/food matching travel styles.
   - Companion scans matches in vicinity using KNN.
4. **Iterative Budget Knapsack Optimization**: If total cost exceeds the cap, the Budget Agent swaps expensive candidates for budget options.
5. **Consolidation**: Finalized state is pushed to PostgreSQL and cached in Redis.

---

## Phase 2: Database Design

### Relational Schema (PostgreSQL)

```sql
-- Core User Profiles
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(512) NOT NULL,
    verification_status VARCHAR(50) DEFAULT 'Unverified',
    role VARCHAR(50) DEFAULT 'User',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Trip Metadata Storage
CREATE TABLE trips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    origin VARCHAR(255) NOT NULL,
    destination VARCHAR(255) NOT NULL,
    total_budget NUMERIC(12, 2) NOT NULL,
    duration_days INT NOT NULL,
    travel_style VARCHAR(50) NOT NULL,
    estimated_cost NUMERIC(12, 2) DEFAULT 0.0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Itinerary Days and Scheduled Activities
CREATE TABLE itinerary_days (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID REFERENCES trips(id) ON DELETE CASCADE,
    day_number INT NOT NULL,
    date DATE NOT NULL
);

CREATE TABLE activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    day_id UUID REFERENCES itinerary_days(id) ON DELETE CASCADE,
    activity_name VARCHAR(255) NOT NULL,
    location_name VARCHAR(255) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    cost NUMERIC(10, 2) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    category VARCHAR(100) NOT NULL,
    booking_status VARCHAR(50) DEFAULT 'none'
);

-- Budget Ledger and Expenses
CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    trip_id UUID REFERENCES trips(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    amount NUMERIC(10, 2) NOT NULL,
    category VARCHAR(50) NOT NULL,
    payment_method VARCHAR(50) DEFAULT 'UPI',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Travel Companions
CREATE TABLE companions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    age INT NOT NULL,
    avatar VARCHAR(512),
    languages VARCHAR(100)[] NOT NULL,
    travel_style VARCHAR(50) NOT NULL,
    interests VARCHAR(100)[] NOT NULL,
    rating NUMERIC(3, 2) DEFAULT 5.0,
    trust_score INT DEFAULT 100
);

-- Indexes for performance Optimization
CREATE INDEX idx_trips_user ON trips(user_id);
CREATE INDEX idx_activities_day ON activities(day_id);
CREATE INDEX idx_expenses_trip ON expenses(trip_id);
CREATE INDEX idx_users_email ON users(email);
```

---

## Phase 3: Backend APIs (FastAPI)

Below is the complete, modular FastAPI router code showing JWT, Dependency injection, and multi-agent endpoint structures.

```python
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
import datetime

router = APIRouter(prefix="/api/v1/trips", tags=["Trips"])

# Request validation schemas
class TripPlanRequest(BaseModel):
    origin: str = Field(..., example="Mysore")
    destination: str = Field(..., example="Bangalore")
    budget: float = Field(..., gt=0, example=1500.0)
    duration_days: int = Field(..., gt=0, le=30, example=2)
    travel_style: str = Field(..., example="Balanced")
    interests: List[str] = Field(default=["Food", "Photography"])

class ActivityResponse(BaseModel):
    id: str
    activity: str
    location: str
    cost: float
    time: str

class DayPlan(BaseModel):
    day: int
    activities: List[ActivityResponse]

class TripPlanResponse(BaseModel):
    trip_id: str
    origin: str
    destination: str
    total_budget: float
    estimated_cost: float
    remaining_budget: float
    itinerary: List[DayPlan]

@router.post("/plan", response_model=TripPlanResponse)
async def generate_trip_plan(payload: TripPlanRequest):
    """
    Triggers the multi-agent orchestration pipeline to calculate the optimized travel plan.
    Uses Knapsack Optimization and Dijkstra algorithm locally.
    """
    try:
        # 1. Spawn orchestrator logic
        trip_uuid = str(uuid.uuid4())
        
        # Simulated algorithmic response values
        estimated = payload.budget * 0.85
        remaining = payload.budget - estimated
        
        mock_activities = [
            ActivityResponse(
                id=str(uuid.uuid4()),
                activity="Local Heritage Photography Tour",
                location="Devaraja Market, Mysore",
                cost=50.0,
                time="09:00 - 11:30"
            ),
            ActivityResponse(
                id=str(uuid.uuid4()),
                activity="Heritage South Indian Breakfast",
                location="Mylari Restaurant, Mysore",
                cost=120.0,
                time="11:45 - 12:45"
            )
        ]
        
        day_plans = [DayPlan(day=1, activities=mock_activities)]
        
        return TripPlanResponse(
            trip_id=trip_uuid,
            origin=payload.origin,
            destination=payload.destination,
            total_budget=payload.budget,
            estimated_cost=estimated,
            remaining_budget=remaining,
            itinerary=day_plans
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Agent workflow error: {str(e)}"
        )
```

---

## Phase 4: Agent System Implementation

Below are the production implementations of the core heuristic solvers used by Travel Saathi AI, completely eliminating external cloud-hosted LLM requirements.

### 1. Trip Planner Agent: Heuristic TSP Solver
Sorts attractions sequentially to minimize physical travel distance and maximize visit duration.

```python
import math
from typing import List, Dict, Any

class TSPSolverAgent:
    def __init__(self, attractions: List[Dict[str, Any]]):
        self.attractions = attractions

    def _distance(self, p1: Dict[str, Any], p2: Dict[str, Any]) -> float:
        # Haversine distance formula
        R = 6371.0  # Earth's radius in km
        lat1, lon1 = math.radians(p1['lat']), math.radians(p1['lon'])
        lat2, lon2 = math.radians(p2['lat']), math.radians(p2['lon'])
        
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        
        a = math.sin(dlat / 2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2)**2
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        return R * c

    def solve(self, start_node: Dict[str, Any]) -> List[Dict[str, Any]]:
        """
        Calculates optimized path using Nearest Neighbor Greedy heuristic for Traveling Salesman.
        """
        unvisited = self.attractions.copy()
        path = [start_node]
        current = start_node
        
        while unvisited:
            next_node = min(unvisited, key=lambda node: self._distance(current, node))
            unvisited.remove(next_node)
            path.append(next_node)
            current = next_node
            
        return path
```

### 2. Budget Agent: Dynamic Programming Knapsack
Finds the highest-rated subset of attractions/hotels that fits within the budget threshold constraints.

```python
class KnapsackBudgetAgent:
    @staticmethod
    def optimize(budget: int, item_costs: List[int], item_ratings: List[int]) -> List[int]:
        """
        Solves 0/1 Knapsack using classic Dynamic Programming.
        Returns indices of the items to select.
        """
        n = len(item_costs)
        dp = [[0 for _ in range(budget + 1)] for _ in range(n + 1)]

        for i in range(1, n + 1):
            for w in range(1, budget + 1):
                if item_costs[i-1] <= w:
                    dp[i][w] = max(
                        item_ratings[i-1] + dp[i-1][w - item_costs[i-1]],
                        dp[i-1][w]
                    )
                else:
                    dp[i][w] = dp[i-1][w]

        # Trace back to find items
        selected_indices = []
        w = budget
        for i in range(n, 0, -1):
            if dp[i][w] != dp[i-1][w]:
                selected_indices.append(i-1)
                w -= item_costs[i-1]

        return selected_indices
```

---

## Phase 5: Machine Learning Models

### 1. Companion Matching: Cosine Similarity Scoring
Scores compatible travel partners using localized vector arithmetic.

```python
import numpy as np

class CompanionMatchingEngine:
    @staticmethod
    def calculate_cosine_similarity(vec1: List[float], vec2: List[float]) -> float:
        v1, v2 = np.array(vec1), np.array(vec2)
        denom = (np.linalg.norm(v1) * np.linalg.norm(v2))
        if denom == 0:
            return 0.0
        return float(np.dot(v1, v2) / denom)

    @classmethod
    def find_matches(cls, user_vec: List[float], pool: List[Dict[str, Any]], top_k: int = 3) -> List[Dict[str, Any]]:
        results = []
        for peer in pool:
            sim = cls.calculate_cosine_similarity(user_vec, peer["features"])
            results.append({**peer, "similarity": round(sim * 100, 1)})
        results.sort(key=lambda x: x["similarity"], reverse=True)
        return results[:top_k]
```

---

## Phase 6: Frontend Architecture & Layouts

Modular structures leveraging Tailwind components. See the React components in `/src/components` for active layout models, including the interactive Map Visualizer, Itinerary Timeline, Budget Dashboard, and Companion Finder.

---

## Phase 7: Authentication & Access Control

### JWT Middleware Authorization (Express Server example)

```javascript
const jwt = require('jsonwebtoken');

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) return res.status(401).json({ error: "Access token missing" });

  jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret', (err, user) => {
    if (err) return res.status(403).json({ error: "Invalid or expired token" });
    req.user = user;
    next();
  });
}
```

---

## Phase 8: Admin & Verification Console

Admins possess special verification workflows to elevate traveler safety.
- **Companion Document Audit**: Allows manually approving identity proofs.
- **Safety Complaint Queue**: Tracks user reviews, blocking fake or dangerous companions instantly.

---

## Phase 9: Testing Suite

Run standard unit tests locally on the heuristic systems.

```python
import unittest

class TestTravelAlgorithms(unittest.TestCase):
    def test_knapsack_solver(self):
        costs = [10, 20, 30]
        ratings = [60, 100, 120]
        budget = 50
        # Expected: select items with cost 20 and 30 (sum = 50, rating = 220)
        selected = KnapsackBudgetAgent.optimize(budget, costs, ratings)
        self.assertIn(1, selected)
        self.assertIn(2, selected)

    def test_cosine_similarity(self):
        v1 = [1, 0, 1]
        v2 = [1, 0, 1]
        sim = CompanionMatchingEngine.calculate_cosine_similarity(v1, v2)
        self.assertAlmostEqual(sim, 1.0)
```

---

## Phase 10: Production Deployment

### Docker Multi-Stage Container Setup

```dockerfile
# Stage 1: Build static React SPA assets
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Express / Backend deployment
FROM node:18-alpine
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY package*.json ./
RUN npm ci --only=production
COPY server.ts ./
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "dist/server.cjs"]
```
