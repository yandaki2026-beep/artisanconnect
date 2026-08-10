import { readFileSync } from 'fs';
import { join } from 'path';
import { PrismaClient, UserRole, BookingStatus, VerificationStatus, NotificationType } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting seed process...');

  // ==========================================================================
  // 1. CLEANUP
  // ==========================================================================
  console.log('Clearing existing data...');
  // Delete in correct order to avoid FK issues if cascade isn't fully configured
  await prisma.review.deleteMany();
  await prisma.bookingStatusHistory.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.portfolioItem.deleteMany();
  await prisma.artisanServiceArea.deleteMany();
  await prisma.artisanCategory.deleteMany();
  await prisma.artisanSkill.deleteMany();
  await prisma.skill.deleteMany();
  await prisma.category.deleteMany();
  await prisma.address.deleteMany();
  await prisma.city.deleteMany();
  await prisma.state.deleteMany();
  await prisma.customerProfile.deleteMany();
  await prisma.artisanProfile.deleteMany();
  await prisma.user.deleteMany();

  // ==========================================================================
  // 2. LOCATIONS
  // ==========================================================================
  console.log('Seeding locations...');
  const locationsJsonPath = join(__dirname, 'data', 'nigeria-locations.json');
  const locationsJson: Record<string, string[]> = JSON.parse(
    readFileSync(locationsJsonPath, 'utf8')
  );

  const statesWithCities = await prisma.$transaction(async (tx) => {
    const results = [];
    for (const [stateName, lgas] of Object.entries(locationsJson)) {
      const state = await tx.state.upsert({
        where: { name: stateName },
        update: {},
        create: { name: stateName },
      });
      await tx.city.createMany({
        data: lgas.map((name) => ({ name, stateId: state.id })),
        skipDuplicates: true,
      });
      const cities = await tx.city.findMany({
        where: { stateId: state.id },
        orderBy: { name: 'asc' },
      });
      results.push({ state, cities });
    }
    return results;
  });

  const allCities = statesWithCities.flatMap(({ cities }) => cities);

  // ==========================================================================
  // 3. CATEGORIES & SKILLS
  // ==========================================================================
  console.log('Seeding categories and skills...');
  const categoriesData = [
    {
      name: 'Electrician',
      description: 'Electrical repairs, wiring, and appliance installation.',
      skills: ['Wiring', 'Fault Finding', 'Generator Repair', 'Appliance Installation'],
    },
    {
      name: 'Plumber',
      description: 'Pipe installation, leak repairs, and bathroom fittings.',
      skills: ['Pipe Fitting', 'Leak Detection', 'Water Heater Repair'],
    },
    {
      name: 'Carpenter',
      description: 'Furniture making, roofing, and woodwork.',
      skills: ['Furniture Making', 'Roofing', 'Cabinetry'],
    },
    {
      name: 'Welder',
      description: 'Metal fabrication and structural welding.',
      skills: ['Arc Welding', 'Fabrication'],
    },
    {
      name: 'Painter',
      description: 'Interior and exterior painting services.',
      skills: ['Interior Painting', 'Exterior Painting', 'Wallpapering'],
    },
    {
      name: 'Tiler',
      description: 'Floor and wall tiling services.',
      skills: ['Floor Tiling', 'Wall Tiling', 'Marble Installation'],
    }
  ];

  const categories = await Promise.all(
    categoriesData.map((cat) =>
      prisma.category.create({
        data: {
          name: cat.name,
          description: cat.description,
          skills: {
            create: cat.skills.map((skill) => ({ name: skill })),
          },
        },
        include: { skills: true },
      })
    )
  );

  // ==========================================================================
  // 4. USERS (ADMIN, CUSTOMERS, ARTISANS)
  // ==========================================================================
  console.log('Seeding users...');
  const passwordHash = await argon2.hash('Password123!');

  // Admin
  await prisma.user.create({
    data: {
      email: 'admin@artisanconnect.test',
      passwordHash,
      role: UserRole.ADMIN,
      isActive: true,
      isEmailVerified: true,
    },
  });

  // Customers
  const customers = [];
  for (let i = 1; i <= 5; i++) {
    const customer = await prisma.user.create({
      data: {
        email: `customer${i}@artisanconnect.test`,
        phone: `+234801000000${i}`,
        passwordHash,
        role: UserRole.CUSTOMER,
        isEmailVerified: true,
        customerProfile: {
          create: {
            firstName: `CustFirst${i}`,
            lastName: `CustLast${i}`,
          },
        },
      },
      include: { customerProfile: true },
    });
    customers.push(customer);
  }

  // Artisans
  const artisans = [];
  for (let i = 1; i <= 10; i++) {
    const category = categories[i % categories.length];
    const skill = category.skills[0];
    const city = allCities[i % allCities.length];
    
    const artisan = await prisma.user.create({
      data: {
        email: `artisan${i}@artisanconnect.test`,
        phone: `+234802000000${i < 10 ? '0' + i : i}`,
        passwordHash,
        role: UserRole.ARTISAN,
        isEmailVerified: true,
        artisanProfile: {
          create: {
            firstName: `ArtFirst${i}`,
            lastName: `ArtLast${i}`,
            businessName: `Artisan ${i} Services`,
            bio: `Experienced ${category.name} offering quality services.`,
            hourlyRate: 500000, // 5000 NGN (in kobo)
            minimumCharge: 150000,
            maxChargeRate: 2000000,
            yearsOfExperience: (i % 8) + 2,
            preferredContact: 'PHONE',
            phone: `+234802000000${i}`,
            stateId: city.stateId,
            onboardingCompleted: true,
            isVerified: i > 2, // most verified, some not
            categories: {
              create: [{ categoryId: category.id }],
            },
            skills: {
              create: [{ skillId: skill.id }],
            },
            serviceAreas: {
              create: [{ cityId: city.id }],
            },
            portfolio: {
              create: [
                { title: 'Project 1', imageUrl: 'https://placehold.co/600x400' },
                { title: 'Project 2', imageUrl: 'https://placehold.co/600x400' }
              ]
            }
          },
        },
      },
      include: { artisanProfile: true },
    });
    artisans.push(artisan);
  }

  // A pending verification example for an unverified artisan (demonstrates the
  // admin review workflow without real uploaded documents).
  const pendingArtisan = artisans[0].artisanProfile!;
  await prisma.verificationRequest.create({
    data: {
      artisanId: pendingArtisan.id,
      status: 'PENDING',
      documents: {
        create: [
          { type: 'ID_CARD', documentUrl: 'https://placehold.co/300x300' },
          { type: 'UTILITY_BILL', documentUrl: 'https://placehold.co/300x300' },
        ],
      },
    },
  });

  // ==========================================================================
  // 5. BOOKINGS & REVIEWS
  // ==========================================================================
  console.log('Seeding bookings and reviews...');

  let bookingIndex = 0;
  const bookingReference = (i: number): string =>
    `AC-${String(Date.now()).slice(-6)}-${String(i + 1).padStart(3, '0')}`;

  const journeys: Record<BookingStatus, BookingStatus[]> = {
    [BookingStatus.PENDING]: [BookingStatus.PENDING],
    [BookingStatus.ACCEPTED]: [BookingStatus.PENDING, BookingStatus.ACCEPTED],
    [BookingStatus.IN_PROGRESS]: [BookingStatus.PENDING, BookingStatus.ACCEPTED, BookingStatus.IN_PROGRESS],
    [BookingStatus.COMPLETED]: [BookingStatus.PENDING, BookingStatus.ACCEPTED, BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED],
    [BookingStatus.DISPUTED]: [BookingStatus.PENDING, BookingStatus.ACCEPTED, BookingStatus.IN_PROGRESS, BookingStatus.DISPUTED],
    [BookingStatus.CANCELLED]: [BookingStatus.PENDING, BookingStatus.CANCELLED],
    [BookingStatus.REJECTED]: [BookingStatus.PENDING, BookingStatus.REJECTED],
  };

  async function createSeededBooking(customerIdx: number, artisanIdx: number, status: BookingStatus, options?: {
    rating?: number;
    comment?: string;
    daysAgo?: number;
  }): Promise<void> {
    const customer = customers[customerIdx % customers.length];
    const artisan = artisans[artisanIdx % artisans.length];
    const city = allCities[bookingIndex % allCities.length];

    const address = await prisma.address.create({
      data: {
        street: `${bookingIndex + 10} Demo Street`,
        cityId: city.id,
        stateId: city.stateId,
      },
    });

    const journey = journeys[status];

    const booking = await prisma.booking.create({
      data: {
        reference: bookingReference(bookingIndex),
        customerId: customer.customerProfile!.id,
        artisanId: artisan.artisanProfile!.id,
        addressId: address.id,
        status,
        description: `Need help with a job.`,
        scheduledStart: new Date(Date.now() + 86400000 * (bookingIndex + 1)),
        scheduledEnd: null,
        notes: bookingIndex % 2 === 0 ? 'Please confirm if you can do morning hours.' : null,
        estimatedCost: 1500000,
        finalCost: status === BookingStatus.COMPLETED ? 1500000 : null,
        statusHistory: {
          create: journey.map((step, idx) => {
            const actor =
              step === BookingStatus.PENDING ? customer.userId
              : step === BookingStatus.REJECTED ? artisan.userId
              : idx % 2 === 0 ? artisan.userId
              : customer.userId;
            return {
              fromStatus: idx === 0 ? null : journey[idx - 1],
              toStatus: step,
              actorId: actor,
              actorRole: idx === 0 ? UserRole.CUSTOMER : UserRole.ARTISAN,
              reason:
                step === BookingStatus.REJECTED ? 'Current schedule is fully booked.'
                : step === BookingStatus.CANCELLED ? 'No longer required.'
                : null,
              notes:
                idx === 0 ? 'Booking request submitted.'
                : step === BookingStatus.COMPLETED ? 'Job finished successfully.'
                : step === BookingStatus.DISPUTED ? 'Dispute raised by customer.'
                : null,
              createdAt: status === BookingStatus.COMPLETED && idx === journey.length - 1
                ? new Date(Date.now() - (options?.daysAgo ?? 30) * 86400000)
                : undefined,
            };
          }),
        },
      },
    });

    bookingIndex += 1;

    if (status === BookingStatus.COMPLETED && options?.rating) {
      await prisma.review.create({
        data: {
          bookingId: booking.id,
          customerId: customer.customerProfile!.id,
          artisanId: artisan.artisanProfile!.id,
          rating: options.rating,
          comment: options.comment ?? 'Great work, very professional.',
          createdAt: new Date(Date.now() - (options.daysAgo ?? 3) * 86400000),
        },
      });
    }
  }

  const reviewTemplates: Array<{ rating: number; comment: string; daysAgo: number }> = [
    { rating: 5, comment: 'Excellent work, arrived on time and very professional.', daysAgo: 5 },
    { rating: 4, comment: 'Good quality job, very reliable.', daysAgo: 22 },
    { rating: 5, comment: 'Fast, friendly and skilled. Highly recommended!', daysAgo: 45 },
    { rating: 3, comment: 'Decent work but delivery was a bit slow.', daysAgo: 60 },
  ];

  // Give artisans 1–5 a handful of completed bookings so their public profiles
  // have reviews, ratings and a star distribution.
  for (let a = 0; a < 5; a++) {
    for (let b = 0; b < 3; b++) {
      const tmpl = reviewTemplates[(a + b) % reviewTemplates.length];
      await createSeededBooking(a, a, BookingStatus.COMPLETED, tmpl);
    }
  }

  // A few other lifecycle bookings across the demo set for dashboard variety.
  const varietyStatuses: BookingStatus[] = [
    BookingStatus.PENDING,
    BookingStatus.ACCEPTED,
    BookingStatus.IN_PROGRESS,
    BookingStatus.DISPUTED,
    BookingStatus.CANCELLED,
    BookingStatus.REJECTED,
  ];
  for (let i = 0; i < varietyStatuses.length; i++) {
    await createSeededBooking(i, i + 5, varietyStatuses[i]);
  }

  // Keep the artisan aggregates consistent with the seeded reviews
  // (RULE-REV-005: averageRating = SUM(ratings) / COUNT(reviews), rounded to 2dp).
  const artisansWithReviews = await prisma.review.groupBy({
    by: ['artisanId'],
    _avg: { rating: true },
    _count: true,
  });
  for (const row of artisansWithReviews) {
    await prisma.artisanProfile.update({
      where: { id: row.artisanId },
      data: {
        averageRating: Number((row._avg.rating as number).toFixed(2)),
        totalReviews: row._count,
      },
    });
  }

  // ==========================================================================
  // 6. NOTIFICATIONS
  // ==========================================================================
  console.log('Seeding notifications...');
  await prisma.notification.create({
    data: {
      userId: customers[0].id,
      type: NotificationType.SYSTEM,
      title: 'Welcome to ArtisanConnect!',
      message: 'Find the best artisans near you.',
    }
  });

  // ==========================================================================
  // 7. APPLICATION SETTINGS
  // ==========================================================================
  console.log('Seeding application settings...');
  await prisma.applicationSetting.createMany({
    data: [
      {
        key: 'REVIEW_EDIT_WINDOW_HOURS',
        value: '168',
        description: 'Hours a customer may edit their own review after submission.',
      },
    ],
    skipDuplicates: true,
  });

  console.log('Seed process completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
