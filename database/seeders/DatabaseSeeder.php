<?php

namespace Database\Seeders;

use App\Enums\MovementType;
use App\Enums\Role;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\StockService;
use Carbon\CarbonImmutable;
use Closure;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * In production this only creates the admin, with a random password.
     * Everywhere else it also adds a staff account and demo products.
     */
    public function run(StockService $stock): void
    {
        $live = app()->isProduction();
        $password = $live ? Str::password(16) : 'password';
        $admin = $this->user($live ? 'Admin' : 'Aling Nena', 'admin', $password, Role::Admin);

        $this->command->info("Log in as admin with this password: {$password}");

        if ($live) {
            return;
        }

        $staff = $this->user('Jun Santos', 'staff', $password, Role::Staff);

        mt_srand(26); // The same demo shop every time.

        $products = [];

        // Name, SKU, cost, price, reorder level, opening stock, usual sale
        foreach ([
            ['Lucky Me Pancit Canton 60g', 'NDL-01', 13.25, 16, 24, 96, 16],
            ['Argentina Corned Beef 150g', 'CAN-01', 34.50, 40, 12, 48, 5],
            ['555 Sardines 155g', 'CAN-02', 21.75, 26, 24, 72, 9],
            ['Kopiko Brown Coffee 25g', 'COF-01', 8.10, 10, 30, 140, 22],
            ['Bear Brand Milk 33g', 'MLK-01', 12.40, 15, 24, 72, 11],
            ['Milo Sachet 22g', 'MLK-02', 8.60, 11, 20, 60, 10],
            ['Coke Mismo 290ml', 'DRK-01', 15.50, 20, 24, 96, 15],
            ['Skyflakes Crackers 25g', 'SNK-01', 6.20, 8, 20, 60, 8],
            ['Piattos Cheese 40g', 'SNK-02', 14.80, 18, 12, 40, 7],
            ['Datu Puti Soy Sauce 200ml', 'CND-01', 11.30, 15, 10, 30, 3],
            ['Silver Swan Vinegar 200ml', 'CND-02', 9.90, 13, 10, 30, 3],
            ['Safeguard Bar Soap 60g', 'SOP-01', 23.40, 29, 10, 24, 3],
            ['Surf Powder 65g', 'SOP-02', 6.90, 9, 30, 90, 12],
            ['Itlog, per piece', 'EGG-01', 7.50, 9, 30, 120, 18],
        ] as [$name, $sku, $cost, $price, $reorderLevel, $quantity, $usualSale]) {
            $product = Product::create([
                'name' => $name,
                'sku' => $sku,
                'cost' => $cost,
                'price' => $price,
                'reorder_level' => $reorderLevel,
            ]);
            $products[] = [$product, $quantity, $usualSale];

            $this->at(now()->subDays(61), fn () => $stock->record(
                $product, $admin, MovementType::In, $quantity, StockMovement::OPENING,
            ));
        }

        // Two months of trade. Each product sells every third day and is delivered when it runs low.
        for ($daysAgo = 60; $daysAgo >= 0; $daysAgo--) {
            foreach ($products as $row => [$product, $delivery, $usualSale]) {
                if (($daysAgo + $row) % 3 !== 0) {
                    continue;
                }

                $time = now()->subDays($daysAgo)->subMinutes(200 - $row * 12);
                $left = $product->refresh()->stock;

                // Most deliveries stopped a week ago, so the demo has something to restock.
                if ($left <= $product->reorder_level && ($daysAgo > 8 || $row % 3 === 0)) {
                    $this->at($time->subHour(), fn () => $stock->record(
                        $product, $admin, MovementType::In, $delivery, 'Delivery',
                    ));
                    $left += $delivery;
                }

                $weekend = $time->isWeekend() ? 1.4 : 1;
                $isDamaged = mt_rand(1, 12) === 1;
                $sold = min($left, $isDamaged ? 2 : (int) round($usualSale * $weekend * mt_rand(60, 140) / 100));

                if ($sold > 0) {
                    $this->at($time, fn () => $stock->record(
                        $product, $staff, MovementType::Out, $sold, $isDamaged ? 'Damaged' : 'Sold',
                    ));
                }
            }
        }
    }

    /**
     * @param  Closure(): StockMovement  $callback
     */
    private function at(CarbonImmutable $time, Closure $callback): void
    {
        CarbonImmutable::withTestNow($time, $callback);
    }

    private function user(string $name, string $username, string $password, Role $role): User
    {
        $user = new User(['name' => $name, 'username' => $username, 'password' => $password]);
        $user->role = $role;
        $user->save();

        return $user;
    }
}
