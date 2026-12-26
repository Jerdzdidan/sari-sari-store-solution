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
        // A store without a fee uses the app for free, and has no due date.
        Schema::table('stores', function (Blueprint $table) {
            $table->decimal('monthly_fee', 10, 2)->nullable();
            $table->date('due_on')->nullable();
        });

        Schema::create('store_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('store_id')->constrained()->restrictOnDelete();
            $table->decimal('amount', 10, 2);
            $table->unsignedTinyInteger('months');
            // The due date it paid for, so an undo can bring exactly that day back.
            $table->date('due_before');
            $table->timestamp('undone_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('store_payments');

        Schema::table('stores', function (Blueprint $table) {
            $table->dropColumn(['monthly_fee', 'due_on']);
        });
    }
};
