<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'product_name' => $this->name,
            'product_price' => (float) $this->price,
            'stock' => (int) $this->stock,

            'image' => $this->image
                ? asset('storage/' . ltrim($this->image, '/'))
                : null,

            'created_at' => $this->whenNotNull(
                $this->created_at?->format('d-m-Y H:i:s')
            ),

            'updated_at' => $this->whenNotNull(
                $this->updated_at?->format('d-m-Y H:i:s')
            ),
        ];
    }
}