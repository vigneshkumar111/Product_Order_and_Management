<?php

namespace Database\Seeders;
use App\Models\Product;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
     public function run(): void
    {
       
Product::updateOrCreate(
    ['name' => 'Samsung Mobile'],
    ['price' => 25000]
);

Product::updateOrCreate(
    ['name' => 'Dell Monitor'],
    ['price' => 12000]
);

Product::updateOrCreate(
    ['name' => 'Lenovo Keyboard'],
    ['price' => 2000]
);

    }
}
