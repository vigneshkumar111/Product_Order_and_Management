<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('comments', function (Blueprint $table) {
            $table->text('content');

            $table->unsignedBigInteger('commentable_id');
            $table->string('commentable_type');

            $table->index([
                'commentable_type',
                'commentable_id'
            ]);
        });
    }

    public function down(): void
    {
        Schema::table('comments', function (Blueprint $table) {
            $table->dropIndex([
                'commentable_type',
                'commentable_id'
            ]);

            $table->dropColumn([
                'content',
                'commentable_id',
                'commentable_type'
            ]);
        });
    }
};