<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('stores', function (Blueprint $table) {
            $table->string('type', 20)->default('sari-sari');
        });

        Schema::table('customers', function (Blueprint $table) {
            $table->string('mobile', 20)->nullable();
        });

        // The price list. A row can be deleted, because every order keeps its own copy of it.
        Schema::create('laundry_prices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_id')->constrained()->restrictOnDelete();
            $table->string('name');
            $table->string('unit', 20);
            $table->decimal('price', 10, 2);
            $table->decimal('minimum', 8, 2)->default(0);
            $table->timestamps();

            $table->unique(['store_id', 'name']);
        });

        Schema::create('laundry_orders', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_id')->constrained()->restrictOnDelete();
            // The claim number. It starts at 1 in every shop.
            $table->unsignedInteger('number');
            $table->foreignId('customer_id')->index()->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->unsignedTinyInteger('bags');
            $table->string('note')->nullable();
            $table->decimal('total', 10, 2);
            $table->string('status', 20);
            // Not a timestamp, because MySQL can change the first one of those by itself on every update.
            $table->dateTime('due_at');
            $table->timestamp('ready_at')->nullable();
            $table->timestamp('claimed_at')->nullable();
            $table->foreignId('claimed_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->string('request_code', 64)->nullable()->unique();
            $table->timestamps();

            $table->unique(['store_id', 'number']);
            $table->index(['store_id', 'status']);
            $table->index(['store_id', 'created_at']);
            $table->index(['store_id', 'claimed_at']);
        });

        Schema::create('laundry_order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('laundry_order_id')->index()->constrained()->restrictOnDelete();
            $table->string('name');
            $table->string('unit', 20);
            $table->decimal('quantity', 8, 2);
            $table->decimal('price', 10, 2);
            $table->decimal('amount', 10, 2);
        });

        Schema::table('payments', function (Blueprint $table) {
            // Without an order it is paid on utang.
            $table->foreignId('laundry_order_id')->nullable()->index()->constrained()->restrictOnDelete();
            $table->string('paid_with', 20)->default('cash');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            // The key first, because MySQL keeps an index that a key still needs.
            $table->dropForeign(['laundry_order_id']);
            $table->dropIndex(['laundry_order_id']);
            $table->dropColumn(['laundry_order_id', 'paid_with']);
        });

        Schema::dropIfExists('laundry_order_items');
        Schema::dropIfExists('laundry_orders');
        Schema::dropIfExists('laundry_prices');

        Schema::table('customers', function (Blueprint $table) {
            $table->dropColumn('mobile');
        });
        Schema::table('stores', function (Blueprint $table) {
            $table->dropColumn('type');
        });
    }
};
