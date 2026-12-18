<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Http\Resources\ProductResource;
use App\Http\Requests\StoreProductRequest;
use App\Http\Requests\UpdateProductRequest;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class ProductController extends Controller
{
    // GET: Fetch all products from MySQL
    
public function index()
{
    $products = Product::all();

    return ProductResource::collection($products)
        ->additional([
            'status' => 'success',
            'total' => $products->count()
        ]);
}


    // POST: Add a new product to MySQL
    
public function store(StoreProductRequest $request)
{
    $validated = $request->validated();

    // Store uploaded image
    if ($request->hasFile('image')) {
        $path = $request->file('image')->store('products', 'public');

        $validated['image'] = $path;
    }

    // Save product details and image path
    $product = Product::create($validated);

    return (new ProductResource($product))
        ->additional([
            'status' => 'success',
            'message' => 'Product added successfully'
        ])
        ->response()
        ->setStatusCode(201);
}


    // PUT: Update an existing product in MySQL
    
// PUT: Update an existing product in MySQL

public function update(UpdateProductRequest $request, $id)
{
    $product = Product::findOrFail($id);

    $validated = $request->validated();

    // Check whether a new image is uploaded
    if ($request->hasFile('image')) {

        // Delete the old image if it exists
        if ($product->image && Storage::disk('public')->exists($product->image)) {
            Storage::disk('public')->delete($product->image);
        }

        // Store the new image
        $path = $request->file('image')->store('products', 'public');

        // Update image path
        $validated['image'] = $path;
    }

    // Update product details
    $product->update($validated);

    return (new ProductResource($product->fresh()))
        ->additional([
            'status' => 'success',
            'message' => 'Product updated successfully'
        ]);
}


// DELETE: Remove a product and its image from storage

public function destroy($id)
{
    $product = Product::find($id);

    if (!$product) {
        return response()->json([
            'status' => 'error',
            'message' => 'Product not found'
        ], 404);
    }

    // Delete product image from storage
    if ($product->image && Storage::disk('public')->exists($product->image)) {
        Storage::disk('public')->delete($product->image);
    }

    // Delete product from database
    $product->delete();

    Log::info('Product deleted successfully', [
        'product_id' => $product->id,
        'user_id' => auth()->id()
    ]);

    return response()->json([
        'status' => 'success',
        'message' => 'Product deleted successfully',
        'product_id' => (int) $id
    ]);
}

}
