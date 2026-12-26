<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const array TABLES = ['sales', 'payments', 'store_payments', 'stock_movements', 'products'];

    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // The phone makes one for each form, so a form that is sent twice is saved once.
        foreach (self::TABLES as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->string('request_code', 64)->nullable()->unique();
            });
        }

        // For the cash that was given back on a day.
        Schema::table('sales', function (Blueprint $table) {
            $table->index(['store_id', 'cancelled_at']);
        });
        Schema::table('payments', function (Blueprint $table) {
            $table->index(['store_id', 'undone_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropIndex(['store_id', 'undone_at']);
        });
        Schema::table('sales', function (Blueprint $table) {
            $table->dropIndex(['store_id', 'cancelled_at']);
        });

        foreach (self::TABLES as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropUnique(['request_code']);
                $table->dropColumn('request_code');
            });
        }
    }
};
