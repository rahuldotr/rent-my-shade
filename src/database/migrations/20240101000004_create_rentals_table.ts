import { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('rentals', function(table) {
    table.increments('id').primary();
    table.string('customer_name', 255).notNullable();
    table.integer('umbrella_id').unsigned().references('id').inTable('umbrellas').onDelete('CASCADE');
    table.integer('kiosk_id').unsigned().references('id').inTable('kiosks').onDelete('CASCADE');
    table.timestamp('rental_start').notNullable();
    table.timestamp('expected_return').notNullable();
    table.timestamp('actual_return').nullable();
    table.enum('status', ['active', 'returned', 'overdue', 'cancelled']).defaultTo('active');
    table.decimal('total_amount', 10, 2).notNullable();
    table.decimal('hourly_rate', 8, 2).notNullable();
    table.integer('duration_hours').notNullable();
    table.string('payment_method', 50).notNullable();
    table.decimal('amount_paid', 10, 2).notNullable();
    table.string('return_condition', 50).nullable();
    table.text('notes').nullable();
    table.json('rental_terms').nullable();
    table.timestamps(true, true);
    
    // Indexes
    table.index(['customer_name']);
    table.index(['umbrella_id']);
    table.index(['kiosk_id']);
    table.index(['status']);
    table.index(['rental_start']);
    table.index(['expected_return']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTableIfExists('rentals');
}
