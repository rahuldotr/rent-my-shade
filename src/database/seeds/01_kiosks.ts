import { Knex } from "knex";

export async function seed(knex: Knex): Promise<void> {
  // Deletes ALL existing entries
  await knex('kiosks').del();

  // Inserts seed entries
  await knex('kiosks').insert([
    {
      id: 1,
      name: 'Central Park Kiosk',
      description: 'Main kiosk located at Central Park entrance',
      location: 'Central Park, New York, NY 10024',
      latitude: 40.7829,
      longitude: -73.9654,
      status: 'active',
      total_umbrellas: 50,
      available_umbrellas: 45,
      operating_hours: JSON.stringify({
        monday: { open: '06:00', close: '22:00' },
        tuesday: { open: '06:00', close: '22:00' },
        wednesday: { open: '06:00', close: '22:00' },
        thursday: { open: '06:00', close: '22:00' },
        friday: { open: '06:00', close: '22:00' },
        saturday: { open: '06:00', close: '22:00' },
        sunday: { open: '06:00', close: '22:00' }
      }),
      contact_info: JSON.stringify({
        phone: '+1-555-0123',
        email: 'centralpark@rentmyshade.com'
      }),
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: 2,
      name: 'Times Square Kiosk',
      description: 'Kiosk located in Times Square area',
      location: 'Times Square, New York, NY 10036',
      latitude: 40.7580,
      longitude: -73.9855,
      status: 'active',
      total_umbrellas: 75,
      available_umbrellas: 70,
      operating_hours: JSON.stringify({
        monday: { open: '00:00', close: '23:59' },
        tuesday: { open: '00:00', close: '23:59' },
        wednesday: { open: '00:00', close: '23:59' },
        thursday: { open: '00:00', close: '23:59' },
        friday: {open: '00:00', close: '23:59' },
        saturday: { open: '00:00', close: '23:59' },
        sunday: { open: '00:00', close: '23:59' }
      }),
      contact_info: JSON.stringify({
        phone: '+1-555-0124',
        email: 'timessquare@rentmyshade.com'
      }),
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: 3,
      name: 'Brooklyn Bridge Kiosk',
      description: 'Kiosk near Brooklyn Bridge entrance',
      location: 'Brooklyn Bridge, New York, NY 10038',
      latitude: 40.7061,
      longitude: -73.9969,
      status: 'active',
      total_umbrellas: 40,
      available_umbrellas: 35,
      operating_hours: JSON.stringify({
        monday: { open: '07:00', close: '21:00' },
        tuesday: { open: '07:00', close: '21:00' },
        wednesday: { open: '07:00', close: '21:00' },
        thursday: { open: '07:00', close: '21:00' },
        friday: { open: '07:00', close: '21:00' },
        saturday: { open: '07:00', close: '21:00' },
        sunday: { open: '07:00', close: '21:00' }
      }),
      contact_info: JSON.stringify({
        phone: '+1-555-0125',
        email: 'brooklynbridge@rentmyshade.com'
      }),
      created_at: new Date(),
      updated_at: new Date()
    }
  ]);
}
