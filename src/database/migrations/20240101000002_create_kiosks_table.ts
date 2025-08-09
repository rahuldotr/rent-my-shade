import { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('kiosks', function(table) {
    table.increments('id').primary();
    table.string('name', 255).notNullable();
    table.text('description').nullable();
    table.string('location', 500).notNullable();
    table.decimal('latitude', 10, 8).nullable();
    table.decimal('longitude', 11, 8).nullable();
    table.enum('status', ['active', 'inactive', 'maintenance']).defaultTo('active');
    table.integer('total_umbrellas').defaultTo(0);
    table.integer('available_umbrellas').defaultTo(0);
    table.json('operating_hours').nullable();
    table.json('contact_info').nullable();
    table.timestamps(true, true);
    
    // Indexes
    table.index(['status']);
    table.index(['latitude', 'longitude']);
    table.index(['location']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTableIfExists('kiosks');
}
