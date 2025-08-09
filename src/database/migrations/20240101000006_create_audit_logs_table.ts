import { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('audit_logs', function(table) {
    table.increments('id').primary();
    table.string('event_type', 100).notNullable(); // 'rental_created', 'rental_returned', 'payment_processed', etc.
    table.string('entity_type', 50).notNullable(); // 'rental', 'payment', 'user', 'umbrella', etc.
    table.integer('entity_id').unsigned().nullable();
    table.integer('user_id').unsigned().references('id').inTable('users').onDelete('SET NULL');
    table.json('old_values').nullable();
    table.json('new_values').nullable();
    table.json('metadata').nullable();
    table.string('ip_address', 45).nullable();
    table.string('user_agent', 500).nullable();
    table.timestamp('occurred_at').notNullable().defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['event_type']);
    table.index(['entity_type', 'entity_id']);
    table.index(['user_id']);
    table.index(['occurred_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTableIfExists('audit_logs');
}
