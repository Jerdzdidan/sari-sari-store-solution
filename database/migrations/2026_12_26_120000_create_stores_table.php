<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('stores', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->timestamps();
        });

        // Only the owner of the whole system has no store.
        foreach (['users', 'products', 'stock_movements'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->foreignId('store_id')->nullable()->constrained()->restrictOnDelete();
            });
        }

        // Everything saved before there were stores belongs to the one shop that used the app.
        if (DB::table('users')->exists()) {
            $store = DB::table('stores')->insertGetId([
                'name' => config('app.name'),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            foreach (['users', 'products', 'stock_movements'] as $name) {
                DB::table($name)->update(['store_id' => $store]);
            }
        }

        Schema::table('products', function (Blueprint $table) {
            $table->foreignId('store_id')->nullable(false)->change();
            $table->dropUnique(['sku']);
            $table->unique(['store_id', 'sku']);
        });

        Schema::table('stock_movements', function (Blueprint $table) {
            $table->foreignId('store_id')->nullable(false)->change();
            $table->dropIndex(['created_at']);
            $table->index(['store_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations. It stops when two stores use the same SKU.
     */
    public function down(): void
    {
        // The keys first, because MySQL keeps an index that a key still needs.
        foreach (['users', 'products', 'stock_movements'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropForeign(['store_id']);
            });
        }

        Schema::table('products', function (Blueprint $table) {
            $table->dropUnique(['store_id', 'sku']);
            $table->unique('sku');
        });

        Schema::table('stock_movements', function (Blueprint $table) {
            $table->dropIndex(['store_id', 'created_at']);
            $table->index('created_at');
        });

        foreach (['users', 'products', 'stock_movements'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropColumn('store_id');
            });
        }

        Schema::dropIfExists('stores');
    }
};
