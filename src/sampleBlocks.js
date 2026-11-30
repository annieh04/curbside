// Placeholder data

// schedule: each part of the day, from 8 am (8) to 10 pm (22)
//   type 'paid'      -> costs `rate` dollars per hour
//   type 'noparking' -> you can't park then
//   type 'free'      -> free parking
export const sampleBlocks = [
  {
    id: 1,
    name: 'Stone Way N',
    walk: '1 min walk',
    limit: '2 hrs',
    limitHours: 2,
    paidHours: '8 am to 8 pm',
    code: '7512',
    spaces: 12,
    availability: 'Limited',
    schedule: [
      { start: 8, end: 11, type: 'paid', rate: 1.0 },
      { start: 11, end: 16, type: 'paid', rate: 1.5 },
      { start: 16, end: 18, type: 'noparking' },
      { start: 18, end: 20, type: 'paid', rate: 2.0 },
      { start: 20, end: 22, type: 'free' },
    ],
  },
  {
    id: 2,
    name: 'N 40th St',
    walk: '3 min walk',
    limit: '2 hrs',
    limitHours: 2,
    paidHours: '8 am to 8 pm',
    code: '7520',
    spaces: 8,
    availability: 'Good',
    schedule: [
      { start: 8, end: 11, type: 'paid', rate: 1.0 },
      { start: 11, end: 20, type: 'paid', rate: 1.5 },
      { start: 20, end: 22, type: 'free' },
    ],
  },
  {
    id: 3,
    name: 'Wallingford Ave N',
    walk: '4 min walk',
    limit: '4 hrs',
    limitHours: 4,
    paidHours: '8 am to 6 pm',
    code: '7533',
    spaces: 10,
    availability: 'Good',
    schedule: [
      { start: 8, end: 11, type: 'paid', rate: 0.5 },
      { start: 11, end: 18, type: 'paid', rate: 1.0 },
      { start: 18, end: 22, type: 'free' },
    ],
  },
]