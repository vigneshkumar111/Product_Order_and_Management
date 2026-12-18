<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    // Admin: View all orders
    public function index()
    {
        $orders = Order::with([
            'user:id,name,email',
            'items.product:id,name,price,image'
        ])
        ->latest()
        ->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Orders retrieved successfully.',
            'total' => $orders->count(),
            'data' => $orders
        ], 200);
    }

    // Customer: View only their own orders
    public function myOrders(Request $request)
    {
        $orders = $request->user()
            ->orders()
            ->with('items.product:id,name,price,image')
            ->latest()
            ->get();

        return response()->json([
            'status' => 'success',
            'message' => 'Your orders retrieved successfully.',
            'total' => $orders->count(),
            'data' => $orders
        ], 200);
    }

    // Customer: Place an order
    public function store(Request $request)
    {
        $validated = $request->validate([
            'items' => 'required_without:product_id|array|min:1',
            'items.*.product_id' => 'required_with:items|integer|exists:products,id',
            'items.*.quantity' => 'required_with:items|integer|min:1',

            // Backward compatibility with the old single-product request
            'product_id' => 'required_without:items|integer|exists:products,id',
            'quantity' => 'required_with:product_id|integer|min:1',
        ]);

        // Convert the old request format into the new cart format
        $items = $validated['items'] ?? [
            [
                'product_id' => $validated['product_id'],
                'quantity' => $validated['quantity'],
            ]
        ];

        // Prevent duplicate product IDs in one cart
        $productIds = array_column($items, 'product_id');

        if (count($productIds) !== count(array_unique($productIds))) {
            throw ValidationException::withMessages([
                'items' => ['A product can only appear once in the cart.'],
            ]);
        }

        return DB::transaction(function () use ($request, $items) {

            $total = 0;
            $orderItems = [];

            // Lock and validate every product before creating the order
            foreach ($items as $item) {

                $product = Product::where('id', $item['product_id'])
                    ->lockForUpdate()
                    ->firstOrFail();

                $quantity = (int) $item['quantity'];

                if ($product->stock < $quantity) {
                    throw ValidationException::withMessages([
                        'items' => [
                            "Insufficient stock for {$product->name}. Available stock: {$product->stock}."
                        ],
                    ]);
                }

                $subtotal = (float) $product->price * $quantity;

                $total += $subtotal;

                $orderItems[] = [
                    'product' => $product,
                    'quantity' => $quantity,
                    'price' => $product->price,
                ];
            }

            // Create one order for the entire cart
            $order = $request->user()->orders()->create([
                'total_amount' => $total,
                'status' => 'pending',
            ]);

            // Create order items and reduce stock
            foreach ($orderItems as $item) {

                $order->items()->create([
                    'product_id' => $item['product']->id,
                    'quantity' => $item['quantity'],
                    'price' => $item['price'],
                ]);

                $item['product']->decrement(
                    'stock',
                    $item['quantity']
                );
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Order placed successfully.',
                'data' => $order->load('items.product'),
            ], 201);
        });
    }
}