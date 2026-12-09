import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.companion.count();
  if (existing > 0) {
    console.log("Companions already seeded, skipping.");
    return;
  }

  await prisma.companion.createMany({
    data: [
      {
        name: "Aarav Sharma",
        age: 26,
        gender: "Male",
        avatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=120",
        languagesJson: JSON.stringify(["Hindi", "English", "Kannada"]),
        interestsJson: JSON.stringify(["Photography", "Cafe Hopping", "History"]),
        travelStyle: "Balanced",
        verificationStatus: "Verified",
        rating: 4.8,
        trustScore: 96,
      },
      {
        name: "Priya Nair",
        age: 24,
        gender: "Female",
        avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120",
        languagesJson: JSON.stringify(["Malayalam", "English", "Hindi", "Tamil"]),
        interestsJson: JSON.stringify(["Street Food", "Photography", "Backpacking"]),
        travelStyle: "Budget",
        verificationStatus: "Premium",
        rating: 4.9,
        trustScore: 99,
      },
      {
        name: "Rohan Das",
        age: 29,
        gender: "Male",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120",
        languagesJson: JSON.stringify(["Bengali", "English", "Hindi"]),
        interestsJson: JSON.stringify(["Shopping", "Pubs", "Fine Dining"]),
        travelStyle: "Luxury",
        verificationStatus: "Verified",
        rating: 4.5,
        trustScore: 92,
      },
    ],
  });

  console.log("Seeded 3 companions.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
