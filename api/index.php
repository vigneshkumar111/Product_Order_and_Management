<?php

header("Content-Type: application/json");

// Get requested URL path
$path = parse_url($_SERVER["REQUEST_URI"], PHP_URL_PATH);

// Get HTTP method
$method = $_SERVER["REQUEST_METHOD"];

// JSON database location
$file = __DIR__ . "/products.json";


// Read products from JSON file
function getProducts() {

    global $file;

    if (!file_exists($file)) {
        return [];
    }

    $data = file_get_contents($file);

    if ($data === false) {
        throw new RuntimeException("Unable to read products file");
    }

    $products = json_decode($data, true);

    if (!is_array($products)) {
        throw new RuntimeException("Invalid products JSON file");
    }

    return $products;
}


// Save products into JSON file
function saveProducts($products) {

    global $file;

    $json = json_encode(
        $products,
        JSON_PRETTY_PRINT
    );

    if ($json === false) {
        throw new RuntimeException("Unable to encode product data");
    }

    if (file_put_contents($file, $json, LOCK_EX) === false) {
        throw new RuntimeException("Unable to save products");
    }
}


// Validate product name
function validName($name) {

    return is_string($name) && trim($name) !== "";
}


// Validate product price
function validPrice($price) {

    return (
        (is_int($price) || is_float($price) || (is_string($price) && trim($price) !== "" && is_numeric($price)))
        && is_numeric($price)
        && is_finite((float)$price)
        && $price >= 0
    );
}


// Find product index using ID
function findProductIndex($products, $id) {

    foreach ($products as $index => $product) {

        if ($product["id"] === $id) {
            return $index;
        }
    }

    return null;
}


// Read incoming JSON
function getInput() {

    return json_decode(file_get_contents("php://input"), true);
}


try {

    $products = getProducts();


    // GET - Retrieve all products
    if ($path === "/api/products" && $method === "GET") {

        echo json_encode([
            "status" => "success",
            "total" => count($products),
            "products" => $products
        ]);

    }


    // POST - Create new product
    elseif ($path === "/api/products" && $method === "POST") {

        $input = getInput();

        if (
            !is_array($input) ||
            !isset($input["name"], $input["price"]) ||
            !validName($input["name"]) ||
            !validPrice($input["price"])
        ) {

            http_response_code(400);

            echo json_encode([
                "status" => "error",
                "message" => "Valid product name and price are required"
            ]);

        } else {

            // Generate next unique ID
            $newId = 1;

            foreach ($products as $product) {
                $newId = max($newId, $product["id"] + 1);
            }

            // Create product
            $newProduct = [
                "id" => $newId,
                "name" => trim($input["name"]),
                "price" => (float)$input["price"]
            ];

            $products[] = $newProduct;

            saveProducts($products);

            http_response_code(201);

            echo json_encode([
                "status" => "success",
                "message" => "Product created successfully",
                "product" => $newProduct
            ]);
        }

    }


    // GET / PUT / PATCH / DELETE - Product by ID
    elseif (
        preg_match("#^/api/products/([0-9]+)$#", $path, $matches)
    ) {

        $id = (int)$matches[1];

        $productIndex = findProductIndex($products, $id);


        // Check product existence
        if ($productIndex === null) {

            http_response_code(404);

            echo json_encode([
                "status" => "error",
                "message" => "Product not found"
            ]);

        }


        // GET - Retrieve single product
        elseif ($method === "GET") {

            echo json_encode([
                "status" => "success",
                "product" => $products[$productIndex]
            ]);

        }


        // PUT - Replace complete product details
        elseif ($method === "PUT") {

            $input = getInput();

            if (
                !is_array($input) ||
                !isset($input["name"], $input["price"]) ||
                !validName($input["name"]) ||
                !validPrice($input["price"])
            ) {

                http_response_code(400);

                echo json_encode([
                    "status" => "error",
                    "message" => "Valid name and price are required"
                ]);

            } else {

                $products[$productIndex]["name"] = trim($input["name"]);
                $products[$productIndex]["price"] = (float)$input["price"];

                saveProducts($products);

                echo json_encode([
                    "status" => "success",
                    "message" => "Product replaced successfully",
                    "product" => $products[$productIndex]
                ]);
            }

        }


        // PATCH - Update selected fields
        elseif ($method === "PATCH") {

            $input = getInput();

            if (!is_array($input) || count($input) === 0) {

                http_response_code(400);

                echo json_encode([
                    "status" => "error",
                    "message" => "Provide fields to update"
                ]);

            } else {

                $valid = true;
                $errorMessage = "";

                if (array_key_exists("name", $input)) {

                    if (!validName($input["name"])) {

                        $valid = false;
                        $errorMessage = "Invalid product name";
                    }
                }

                if (array_key_exists("price", $input)) {

                    if (!validPrice($input["price"])) {

                        $valid = false;
                        $errorMessage = "Invalid product price";
                    }
                }

                $allowedFields = ["name", "price"];

                foreach ($input as $key => $value) {

                    if (!in_array($key, $allowedFields, true)) {

                        $valid = false;
                        $errorMessage = "Invalid field: " . $key;
                        break;
                    }
                }

                if (!$valid) {

                    http_response_code(400);

                    echo json_encode([
                        "status" => "error",
                        "message" => $errorMessage
                    ]);

                } else {

                    if (array_key_exists("name", $input)) {
                        $products[$productIndex]["name"] = trim($input["name"]);
                    }

                    if (array_key_exists("price", $input)) {
                        $products[$productIndex]["price"] = (float)$input["price"];
                    }

                    saveProducts($products);

                    echo json_encode([
                        "status" => "success",
                        "message" => "Product updated successfully",
                        "product" => $products[$productIndex]
                    ]);
                }
            }

        }


        // DELETE - Remove product
        elseif ($method === "DELETE") {

            $deletedProduct = $products[$productIndex];

            array_splice($products, $productIndex, 1);

            saveProducts($products);

            echo json_encode([
                "status" => "success",
                "message" => "Product deleted successfully",
                "product" => $deletedProduct
            ]);

        }


        // Unsupported method
        else {

            http_response_code(405);

            echo json_encode([
                "status" => "error",
                "message" => "Method not allowed"
            ]);
        }

    }


    // Unknown endpoint
    else {

        http_response_code(404);

        echo json_encode([
            "status" => "error",
            "message" => "Endpoint not found"
        ]);
    }

} catch (Throwable $error) {

    http_response_code(500);

    echo json_encode([
        "status" => "error",
        "message" => "Internal server error"
    ]);
}

?>
