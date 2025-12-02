<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $query = User::with('role')->orderBy('full_name');
        if ($email = request('email')) {
            $query->where('email', $email);
        }
        if ($name = request('name')) {
            $query->where('full_name', $name);
        }
        return response()->json($query->paginate(20));
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'full_name' => ['required', 'string', 'max:255', 'unique:users,full_name'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'role_id' => ['required', Rule::exists('roles', 'id'), Rule::unique('users', 'role_id')],
        ]);

        $user = User::create([
            'full_name' => $validated['full_name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role_id' => $validated['role_id'],
        ]);

        return response()->json($user->load('role'), 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        $user = User::with('role')->findOrFail($id);
        return response()->json($user);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        $user = User::findOrFail($id);
        $validated = $request->validate([
            'full_name' => ['sometimes', 'required', 'string', 'max:255', Rule::unique('users', 'full_name')->ignore($user->id)],
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
            'password' => ['nullable', 'string', 'min:8', 'confirmed'],
            'role_id' => ['sometimes', 'required', Rule::exists('roles', 'id'), Rule::unique('users', 'role_id')->ignore($user->id)],
        ]);

        if (isset($validated['password']) && $validated['password'] === null) {
            unset($validated['password']);
        }

        $user->update($validated);
        return response()->json($user->load('role'));
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        $user = User::findOrFail($id);
        $user->delete();
        return response()->json(null, 204);
    }

    public function exists(Request $request)
    {
        $emailExists = false;
        $nameExists = false;
        if ($email = $request->query('email')) {
            $emailExists = User::where('email', $email)->exists();
        }
        if ($name = $request->query('name')) {
            $nameExists = User::where('full_name', $name)->exists();
        }
        return response()->json([
            'emailExists' => $emailExists,
            'nameExists' => $nameExists,
        ]);
    }
}
