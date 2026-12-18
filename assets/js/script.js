
// API URL
const API_URL = "/api/products";


// Get HTML elements
const productTable = document.getElementById("productTable");

const totalProducts = document.getElementById("totalProducts");

const totalValue = document.getElementById("totalValue");

const productModal = document.getElementById("productModal");

const productForm = document.getElementById("productForm");

const productId = document.getElementById("productId");

const productName = document.getElementById("productName");

const productPrice = document.getElementById("productPrice");

const modalTitle = document.getElementById("modalTitle");

const searchInput = document.getElementById("searchInput");


// Store products received from API
let products = [];


// Format price in Indian currency
function formatPrice(price) {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(price);

}


// Display messages
function showMessage(message) {

    alert(message);

}


// 1. GET - Load all products
async function loadProducts() {

    try {

        const response = await fetch(API_URL);

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load products");
        }

        products = data.products;

        displayProducts(products);

        updateDashboard();

    } catch (error) {

        console.error(error);

        showMessage(error.message);

    }

}


// 2. Display products in HTML table
function displayProducts(productList) {

    productTable.replaceChildren();

    if (productList.length === 0) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 4;

        cell.className = "p-6 text-center text-slate-500";

        cell.textContent = "No products found";

        row.appendChild(cell);

        productTable.appendChild(row);

        return;

    }


    productList.forEach(product => {

        const row = document.createElement("tr");

        row.className = "border-b border-slate-100";


        // Product ID
        const idCell = document.createElement("td");

        idCell.className = "p-4";

        idCell.textContent = product.id;


        // Product name
        const nameCell = document.createElement("td");

        nameCell.className = "p-4 font-medium";

        nameCell.textContent = product.name;


        // Product price
        const priceCell = document.createElement("td");

        priceCell.className = "p-4 text-green-700 font-semibold";

        priceCell.textContent = formatPrice(Number(product.price));


        // Action buttons
        const actionCell = document.createElement("td");

        actionCell.className = "p-4 whitespace-nowrap";


        // Edit button
        const editButton = document.createElement("button");

        editButton.textContent = "Edit";

        editButton.className =
            "bg-blue-100 text-blue-700 px-3 py-2 rounded-lg mr-2 hover:bg-blue-200";

        editButton.addEventListener("click", () => {
            openEditModal(product.id);
        });


        // Delete button
        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";

        deleteButton.className =
            "bg-red-100 text-red-700 px-3 py-2 rounded-lg hover:bg-red-200";

        deleteButton.addEventListener("click", () => {
            deleteProduct(product.id);
        });


        actionCell.appendChild(editButton);

        actionCell.appendChild(deleteButton);


        row.appendChild(idCell);

        row.appendChild(nameCell);

        row.appendChild(priceCell);

        row.appendChild(actionCell);


        productTable.appendChild(row);

    });

}


// 3. Update dashboard information
function updateDashboard() {

    // Calculate total number of products
    totalProducts.textContent = products.length;


    // Calculate total product value
    const total = products.reduce((sum, product) => {

        return sum + Number(product.price);

    }, 0);


    totalValue.textContent = formatPrice(total);

}


// 4. Open Add Product modal
function openAddModal() {

    productForm.reset();

    productId.value = "";

    modalTitle.textContent = "Add Product";

    productModal.classList.remove("hidden");

    productModal.classList.add("flex");

}


// Close modal
function closeModal() {

    productModal.classList.add("hidden");

    productModal.classList.remove("flex");

    productForm.reset();

}


// 5. POST / PUT - Save product
productForm.addEventListener("submit", async function(event) {

    event.preventDefault();


    const id = productId.value;

    const name = productName.value.trim();

    const price = productPrice.value;


    if (!name || price === "" || Number(price) < 0) {

        showMessage("Enter a valid product name and price");

        return;

    }


    const productData = {

        name: name,

        price: Number(price)

    };


    try {

        let response;


        if (id) {

            // PUT - Update existing product

            response = await fetch(`${API_URL}/${id}`, {

                method: "PUT",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(productData)

            });

        } else {

            // POST - Create new product

            response = await fetch(API_URL, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(productData)

            });

        }


        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to save product");
        }


        closeModal();

        showMessage(data.message);

        await loadProducts();


    } catch (error) {

        console.error(error);

        showMessage(error.message);

    }

});


// 6. Open Edit Product modal
function openEditModal(id) {

    const product = products.find(item => Number(item.id) === Number(id));

    if (!product) {

        showMessage("Product not found");

        return;

    }


    productId.value = product.id;

    productName.value = product.name;

    productPrice.value = product.price;

    modalTitle.textContent = "Edit Product";

    productModal.classList.remove("hidden");

    productModal.classList.add("flex");

}


// 7. DELETE - Delete product
async function deleteProduct(id) {

    const confirmed = confirm("Are you sure you want to delete this product?");

    if (!confirmed) {
        return;
    }


    try {

        const response = await fetch(`${API_URL}/${id}`, {

            method: "DELETE"

        });


        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to delete product");
        }


        showMessage(data.message);

        await loadProducts();


    } catch (error) {

        console.error(error);

        showMessage(error.message);

    }

}


// 8. Search products
function searchProducts() {

    const searchText = searchInput.value.toLowerCase().trim();


    const filteredProducts = products.filter(product => {

        return (

            product.name.toLowerCase().includes(searchText) ||

            String(product.id).includes(searchText)

        );

    });


    displayProducts(filteredProducts);

}


// Load products when page opens
loadProducts();
