<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    protected $fillable = [
        'name',
        'price',
        'stock',
        'image'
    ];

    public function categories(): BelongsToMany 
   {
    return $this->belongsToMany(Category::class);
   }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
    public function comments(): MorphMany
    {
    return $this->morphMany(Comment::class, 'commentable');
    }
    public function orderItems(): HasMany
{
    return $this->hasMany(OrderItem::class);
}
}
