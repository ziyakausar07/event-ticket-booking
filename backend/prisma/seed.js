const { PrismaClient, Role, EventCategory } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@eventhub.local';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const adminName = process.env.ADMIN_NAME || 'System Admin';

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: Role.ADMIN,
    },
  });

  console.log(`Seeded admin user: ${admin.email} (${admin.role})`);

  const sampleEvents = [
    {
      eventCode: 'TECH-2027-01',
      name: 'Global Cloud & AI Summit 2027',
      description:
        'A full-day engineering conference exploring distributed systems, applied AI, and modern cloud architecture with live workshops and keynotes.',
      venue: 'Moscone Center, San Francisco',
      category: EventCategory.Technology,
      eventDate: new Date('2027-03-15T09:00:00.000Z'),
      eventTime: '09:00',
      ticketPrice: '149.00',
      totalSeats: 300,
      availableSeats: 300,
      imageUrl:
        'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'CONC-2027-02',
      name: 'Midnight Symphony Live',
      description:
        'An evening of contemporary orchestral performances blended with ambient electronic soundscapes in an acoustically engineered hall.',
      venue: 'Royal Concert Hall, London',
      category: EventCategory.Concert,
      eventDate: new Date('2027-04-02T19:30:00.000Z'),
      eventTime: '19:30',
      ticketPrice: '85.00',
      totalSeats: 250,
      availableSeats: 250,
      imageUrl:
        'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'CONF-2027-03',
      name: 'Product & Design Leadership Forum',
      description:
        'Connect with product leaders, design systems architects, and engineering managers for candid case studies and interactive roundtables.',
      venue: 'Javits Center, New York',
      category: EventCategory.Conference,
      eventDate: new Date('2027-04-18T10:00:00.000Z'),
      eventTime: '10:00',
      ticketPrice: '199.00',
      totalSeats: 180,
      availableSeats: 180,
      imageUrl:
        'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'SPRT-2027-04',
      name: 'Metro City Championship Finals',
      description:
        'Witness the decisive championship showdown under the stadium lights featuring top regional contenders and halftime entertainment.',
      venue: 'Metro National Stadium, Chicago',
      category: EventCategory.Sports,
      eventDate: new Date('2027-05-10T18:00:00.000Z'),
      eventTime: '18:00',
      ticketPrice: '65.00',
      totalSeats: 500,
      availableSeats: 500,
      imageUrl:
        'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'WKSP-2027-05',
      name: 'Full-Stack TDD & PostgreSQL Mastery',
      description:
        'Hands-on intensive workshop covering test-driven API design, database transactions, concurrency control, and React testing.',
      venue: 'TechHub Studio, Austin',
      category: EventCategory.Workshop,
      eventDate: new Date('2027-05-24T13:00:00.000Z'),
      eventTime: '13:00',
      ticketPrice: '120.00',
      totalSeats: 40,
      availableSeats: 40,
      imageUrl:
        'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
    },
    {
      eventCode: 'THTR-2027-06',
      name: 'The Glass Horizon — Stage Premiere',
      description:
        'An acclaimed modern drama exploring memory, ambition, and family ties, staged with minimalist lighting and live score.',
      venue: 'Grand Civic Theatre, Boston',
      category: EventCategory.Theatre,
      eventDate: new Date('2027-06-08T20:00:00.000Z'),
      eventTime: '20:00',
      ticketPrice: '72.50',
      totalSeats: 160,
      availableSeats: 160,
      imageUrl:
        'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=80',
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log(`Seeded ${sampleEvents.length} sample upcoming events.`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

