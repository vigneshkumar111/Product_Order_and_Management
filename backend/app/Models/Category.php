<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class Category extends Model
{
    protected $fillable = ['name'];

    // Many-to-Many relationship
    public function products(): BelongsToMany
    {
        return $this->belongsToMany(Product::class);
    }

    // Polymorphic relationship
    public function comments(): MorphMany
    {
        return $this->morphMany(Comment::class, 'commentable');
    }
}