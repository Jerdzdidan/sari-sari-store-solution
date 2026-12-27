<?php

namespace Database\Seeders;

use App\Enums\LaundryStatus;
use App\Enums\LaundryUnit;
use App\Enums\MovementType;
use App\Enums\PaidWith;
use App\Enums\Role;
use App\Enums\StoreType;
use App\Models\Customer;
use App\Models\LaundryPrice;
use App\Models\StockMovement;
use App\Models\Store;
use App\Models\User;
use App\Services\LaundryService;
use App\Services\SaleService;
use App\Services\StockService;
use Carbon\CarbonImmutable;
use Closure;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * In production this only creates the owner, with a random password.
     * Everywhere else it also adds a demo store with an admin, a staff account and two months of sales,
     * and a demo laundry shop with two weeks of orders.
     */
    public function run(StockService $stock, SaleService $sales, LaundryService $laundry): void
    {
        $live = app()->isProduction();
        $password = $live ? Str::password(16) : 'password';
        $this->user('Owner', 'owner', $password, Role::Owner);

        $this->command->info("Log in as owner with this password: {$password}");

        if ($live) {
            return;
        }

        // One transaction is many times faster than one for each sale.
        DB::transaction(function () use ($stock, $sales, $laundry, $password): void {
            mt_srand(26); // The same demo every time.
            $this->demoStore($stock, $sales, $password);
            $this->demoLaundry($laundry, $password);
        });
    }

    private function demoStore(StockService $stock, SaleService $sales, string $password): void
    {
        $store = Store::create(['name' => 'Tindahan ni Aling Nena']);
        $admin = $this->user('Aling Nena', 'admin', $password, Role::Admin, $store);
        $staff = $this->user('Jun Santos', 'staff', $password, Role::Staff, $store);

        $customers = array_map(function (array $row) use ($store): Customer {
            $customer = new Customer(['name' => $row[0], 'opening_balance' => $row[1]]);
            $customer->store_id = $store->id;
            $customer->save();

            return $customer;
        }, [['Mang Tonyo', 150], ['Ate Baby', 0], ['Kuya Rey', 85.50], ['Aling Marites', 0]]);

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
            $product = $store->products()->create([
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
            $day = now()->subDays($daysAgo);
            $toSell = [];

            foreach ($products as $row => [$product, $delivery, $usualSale]) {
                if (($daysAgo + $row) % 3 !== 0) {
                    continue;
                }

                $left = $product->refresh()->stock;

                // Most deliveries stopped a week ago, so the demo has something to restock.
                if ($left <= $product->reorder_level && ($daysAgo > 8 || $row % 3 === 0)) {
                    $this->at($day->subHours(5), fn () => $stock->record(
                        $product, $admin, MovementType::In, $delivery, 'Delivery',
                    ));
                    $left += $delivery;
                }

                if ($left > 2 && mt_rand(1, 12) === 1) {
                    $this->at($day->subHours(4), fn () => $stock->record(
                        $product, $staff, MovementType::Out, 2, 'Damaged',
                    ));

                    continue;
                }

                $weekend = $day->isWeekend() ? 1.4 : 1;
                $toSell[$product->id] = min($left, (int) round($usualSale * $weekend * mt_rand(60, 140) / 100));
            }

            // One neighbor after another, each with one to three products.
            for ($minute = 200; $toSell = array_filter($toSell); $minute -= 7) {
                $basket = [];

                foreach (array_slice(array_keys($toSell), mt_rand(0, count($toSell) - 1), mt_rand(1, 3)) as $id) {
                    $basket[$id] = min($toSell[$id], mt_rand(1, 5));
                    $toSell[$id] -= $basket[$id];
                }

                $customer = mt_rand(1, 8) === 1 ? $customers[mt_rand(0, 3)] : null;
                $this->at($day->subMinutes(max(1, $minute)), fn () => $sales->record($staff, $basket, $customer));
            }

            // Payday is every 15 days. Most of the utang is paid then.
            if ($daysAgo % 15 === 4) {
                foreach ($customers as $customer) {
                    $owed = (int) Customer::query()->withBalance()->findOrFail($customer->id)->balance;

                    if ($owed > 20) {
                        $this->at($day, fn () => $sales->pay($customer, $admin, (string) intdiv($owed * 4, 5)));
                    }
                }
            }
        }
    }

    private function demoLaundry(LaundryService $laundry, string $password): void
    {
        $store = Store::create(['name' => 'Bula Laundry', 'type' => StoreType::Laundry]);
        $admin = $this->user('Liza Reyes', 'laundry', $password, Role::Admin, $store);
        $staff = $this->user('Carlo Dizon', 'laundry-staff', $password, Role::Staff, $store);

        [$perKilo, $perLoad, $comforter, $fabcon, $rush] = array_map(function (array $row) use ($store): int {
            $price = new LaundryPrice(array_combine(['name', 'unit', 'price', 'minimum'], $row));
            $price->store_id = $store->id;
            $price->save();

            return $price->id;
        }, [
            ['Wash dry fold', LaundryUnit::Kilo, 60, 5],
            ['Full load 8 kg', LaundryUnit::Load, 220, 0],
            ['Comforter', LaundryUnit::Piece, 180, 0],
            ['Extra fabcon', LaundryUnit::Piece, 15, 0],
            ['Rush', LaundryUnit::Piece, 100, 0],
        ]);

        $customers = array_map(function (array $row) use ($store): Customer {
            // Made-up numbers, so a demo never texts a stranger.
            $customer = new Customer(['name' => $row[0], 'mobile' => $row[1], 'opening_balance' => 0]);
            $customer->store_id = $store->id;
            $customer->save();

            return $customer;
        }, [
            ['Maria Santos', '09000000001'], ['Paolo Cruz', '09000000002'], ['Grace Lim', '09000000003'],
            ['Dennis Ramos', '09000000004'], ['Joy Bautista', null], ['Kap Ernesto', '09000000006'],
            ['Tina Flores', '09000000007'], ['Mark Villanueva', '09000000008'],
        ]);
        $notes = [null, null, null, 'Stain on the white polo', 'No bleach', 'Separate the uniforms'];

        for ($hoursAgo = 24 * 14; $hoursAgo > 0; $hoursAgo -= mt_rand(2, 5)) {
            $takenAt = now()->subHours($hoursAgo)->startOfHour();

            // The shop is open from 8 to 8.
            if ($takenAt->hour < 8 || $takenAt->hour >= 20) {
                continue;
            }

            $quantities = match (mt_rand(1, 5)) {
                1 => [$perLoad => (string) mt_rand(1, 3)],
                2 => [$comforter => '1', $fabcon => '1'],
                3 => [$perKilo => (string) (mt_rand(30, 95) / 10), $rush => '1'],
                default => [$perKilo => (string) (mt_rand(35, 120) / 10)],
            };
            $dueAt = $takenAt->addDay()->setTime(17, 0);
            $order = $this->at($takenAt, fn () => $laundry->take($staff, $customers[mt_rand(0, 7)], $quantities, [
                'bags' => mt_rand(1, 3),
                'note' => $notes[mt_rand(0, 5)],
                'due_at' => $dueAt,
            ]));

            if ($paysNow = mt_rand(1, 3) === 1) {
                $this->at($takenAt, fn () => $laundry->pay($order, $staff, $order->total, mt_rand(1, 2) === 1 ? PaidWith::Gcash : PaidWith::Cash));
            }

            // Now and then one gets stuck, so the demo has something that is late.
            if ($hoursAgo > 6) {
                $status = $hoursAgo > 20 && mt_rand(1, 6) > 1 ? LaundryStatus::Ready : LaundryStatus::Washing;
                $this->at($takenAt->addHours(4), fn () => $laundry->move($order, $status));
            }

            // Most people come the next day. A few forget, and one in ten still owes something.
            if ($hoursAgo > 30 && mt_rand(1, 8) > 1) {
                $pays = $paysNow || mt_rand(1, 10) === 1 ? '0' : $order->total;
                $this->at($takenAt->addDay(), fn () => $laundry->claim($order, $admin, $pays));
            }
        }
    }

    /**
     * @template T
     *
     * @param  Closure(): T  $callback
     * @return T
     */
    private function at(CarbonImmutable $time, Closure $callback): mixed
    {
        return CarbonImmutable::withTestNow($time, $callback);
    }

    private function user(string $name, string $username, string $password, Role $role, ?Store $store = null): User
    {
        $user = new User(['name' => $name, 'username' => $username, 'password' => $password]);
        $user->role = $role;
        $user->store_id = $store?->id;
        $user->save();

        return $user;
    }
}
