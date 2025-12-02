<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Role;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $role = Role::firstOrCreate([
            'name' => 'Admin',
        ], [
            'description' => 'Administrator role',
        ]);

        User::query()->update(['role_id' => null]);

        User::create([
            'full_name' => 'Admin User',
            'email' => 'admin@example.com',
            'password' => 'Password123!',
            'role_id' => $role->id,
        ]);
    }
}
