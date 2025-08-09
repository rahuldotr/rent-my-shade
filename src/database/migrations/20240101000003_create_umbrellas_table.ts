import { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('umbrellas', function(table) {
    table.increments('id').primary();
    table.string('serial_number', 100).notNullable().unique();
    table.integer('kiosk_id').unsigned().references('id').inTable('kiosks').onDelete('CASCADE');
    table.enum('status', ['available', 'rented', 'maintenance', 'lost', 'damaged']).defaultTo('available');
    table.string('model', 100).nullable();
    table.string('color', 50).nullable();
    table.text('description').nullable();
    table.date('purchase_date').nullable();
    table.date('last_maintenance_date').nullable();
    table.integer('rental_count').defaultTo(0);
    table.json('specifications').nullable();
    table.timestamps(true, true);
    
    // Indexes
    table.index(['serial_number']);
    table.index(['kiosk_id']);
    table.index(['status']);
    table.index(['model']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTableIfExists('umbrellas');
}
