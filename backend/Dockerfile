
FROM php:8.5-cli

# Install the MySQL driver for PHP
RUN docker-php-ext-install pdo_mysql

# Copy Composer into this image
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /app
