import { Knex } from "knex";

export async function seed(knex: Knex): Promise<void> {
  // Deletes ALL existing entries
  await knex('umbrellas').del();

  const umbrellas: any[] = [];
  const models = ['Standard', 'Premium', 'Compact', 'Golf'];
  const colors = ['Black', 'Blue', 'Red', 'Green', 'Yellow', 'Purple'];

  // Generate umbrellas for Central Park Kiosk (50 umbrellas)
  for (let i = 1; i <= 50; i++) {
    umbrellas.push({
      serial_number: `CP-${String(i).padStart(3, '0')}`,
      kiosk_id: 1,
      status: i <= 45 ? 'available' : 'maintenance',
      model: models[Math.floor(Math.random() * models.length)],
      color: colors[Math.floor(Math.random() * colors.length)],
      description: `Umbrella ${i} for Central Park kiosk`,
      purchase_date: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000),
      last_maintenance_date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
      rental_count: Math.floor(Math.random() * 100),
      specifications: JSON.stringify({
        size: 'Standard',
        material: 'Polyester',
        wind_resistance: 'High',
        uv_protection: 'UPF 50+'
      }),
      created_at: new Date(),
      updated_at: new Date()
    });
  }

  // Generate umbrellas for Times Square Kiosk (75 umbrellas)
  for (let i = 1; i <= 75; i++) {
    umbrellas.push({
      serial_number: `TS-${String(i).padStart(3, '0')}`,
      kiosk_id: 2,
      status: i <= 70 ? 'available' : 'maintenance',
      model: models[Math.floor(Math.random() * models.length)],
      color: colors[Math.floor(Math.random() * colors.length)],
      description: `Umbrella ${i} for Times Square kiosk`,
      purchase_date: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000),
      last_maintenance_date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
      rental_count: Math.floor(Math.random() * 150),
      specifications: JSON.stringify({
        size: 'Standard',
        material: 'Polyester',
        wind_resistance: 'High',
        uv_protection: 'UPF 50+'
      }),
      created_at: new Date(),
      updated_at: new Date()
    });
  }

  // Generate umbrellas for Brooklyn Bridge Kiosk (40 umbrellas)
  for (let i = 1; i <= 40; i++) {
    umbrellas.push({
      serial_number: `BB-${String(i).padStart(3, '0')}`,
      kiosk_id: 3,
      status: i <= 35 ? 'available' : 'maintenance',
      model: models[Math.floor(Math.random() * models.length)],
      color: colors[Math.floor(Math.random() * colors.length)],
      description: `Umbrella ${i} for Brooklyn Bridge kiosk`,
      purchase_date: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000),
      last_maintenance_date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
      rental_count: Math.floor(Math.random() * 80),
      specifications: JSON.stringify({
        size: 'Standard',
        material: 'Polyester',
        wind_resistance: 'High',
        uv_protection: 'UPF 50+'
      }),
      created_at: new Date(),
      updated_at: new Date()
    });
  }

  // Insert all umbrellas
  await knex('umbrellas').insert(umbrellas);
}
