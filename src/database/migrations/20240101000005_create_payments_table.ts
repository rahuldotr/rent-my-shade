import { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  return knex.schema.createTable('payments', function(table) {
    table.increments('id').primary();
    table.integer('rental_id').unsigned().references('id').inTable('rentals').onDelete('CASCADE');
    table.string('customer_name', 255).notNullable();
    table.string('payment_method', 50).notNullable(); // 'credit_card', 'debit_card', 'cash', 'mobile_payment', 'upi'
    table.string('transaction_id', 255).unique();
    table.decimal('amount', 10, 2).notNullable();
    table.enum('status', ['pending', 'completed', 'failed', 'refunded', 'cancelled']).defaultTo('pending');
    table.string('currency', 3).defaultTo('USD');
    table.json('payment_details').nullable();
    table.timestamp('processed_at').nullable();
    table.text('failure_reason').nullable();
    table.json('gateway_response').nullable();
    table.timestamps(true, true);
    
    // Indexes
    table.index(['rental_id']);
    table.index(['customer_name']);
    table.index(['transaction_id']);
    table.index(['status']);
    table.index(['processed_at']);
  });
}

export async function down(knex: Knex): Promise<void> {
  return knex.schema.dropTableIfExists('payments');
}
