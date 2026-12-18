"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
  type SyntheticEvent,
} from "react";

import { useRouter } from "next/navigation";

import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  ShoppingCart,
  ClipboardList,
  LogOut,
  Search,
  RefreshCcw,
  Plus,
  Minus,
  Trash2,
  IndianRupee,
  User,
  Lock,
  Menu,
  X,
  ArrowRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  Boxes,
  ShieldCheck,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:9000/api";

type Product = {
  id: number;
  product_name: string;
  product_price: number;
  stock: number;
  image: string | null;
};

type UserData = {
  id: number;
  name: string;
  email: string;
  role: string;
};

type CartItem = {
  product_id: number;
  quantity: number;
};

type OrderItem = {
  id: number;
  product_id: number;
  quantity: number;
  price: number;
  product?: {
    id: number;
    name: string;
    price: number;
    image?: string | null;
  } | null;
};

type Order = {
  id: number;
  total_amount: number;
  status: string;
  created_at: string;
  items: OrderItem[];
};

type Page = "dashboard" | "products" | "cart" | "orders" | "password";

const currency = (value: number) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

export default function UserDashboard() {
  const router = useRouter();

  const [user, setUser] = useState<UserData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const [page, setPage] = useState<Page>("dashboard");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  // Password change states
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  // Clear session
  const clearSession = useCallback(() => {
    sessionStorage.removeItem("auth_token");
    sessionStorage.removeItem("auth_user");
    router.replace("/user/login");
  }, [router]);

  // Get authentication headers
  const getHeaders = useCallback(() => {
    const token = sessionStorage.getItem("auth_token");

    return {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    };
  }, []);

  // Load products
  const refreshProducts = useCallback(async () => {
    const token = sessionStorage.getItem("auth_token");

    if (!token) {
      clearSession();
      return;
    }

    try {
      setRefreshing(true);
      setError("");

      const response = await fetch(`${API_URL}/products`, {
        headers: getHeaders(),
        cache: "no-store",
      });

      const data = await response.json().catch(() => null);

      if (response.status === 401) {
        clearSession();
        return;
      }

      if (!response.ok) {
        throw new Error(data?.message || "Unable to load products.");
      }

      // Laravel Resource Collection returns products inside data
      const rows = Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data?.products)
          ? data.products
          : [];

      setProducts(rows);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load products."
      );
    } finally {
      setRefreshing(false);
    }
  }, [clearSession, getHeaders]);

  // Load customer's orders
  const loadOrders = useCallback(async () => {
    const token = sessionStorage.getItem("auth_token");

    if (!token) {
      clearSession();
      return;
    }

    try {
      setOrdersLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/orders`, {
        headers: getHeaders(),
        cache: "no-store",
      });

      const data = await response.json().catch(() => null);

      if (response.status === 401) {
        clearSession();
        return;
      }

      if (!response.ok) {
        throw new Error(data?.message || "Unable to load your orders.");
      }

      setOrders(Array.isArray(data?.data) ? data.data : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load orders."
      );
    } finally {
      setOrdersLoading(false);
    }
  }, [clearSession, getHeaders]);

  // Verify user and load initial data
  useEffect(() => {
    const token = sessionStorage.getItem("auth_token");

    if (!token) {
      router.replace("/user/login");
      return;
    }

    async function initialize() {
      try {
        const response = await fetch(`${API_URL}/user`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          cache: "no-store",
        });

        const data = await response.json().catch(() => null);

        if (response.status === 401) {
          clearSession();
          return;
        }

        if (!response.ok || !data?.user) {
          throw new Error(data?.message || "Unable to verify account.");
        }

        if (data.user.role === "admin") {
          router.replace("/admin");
          return;
        }

        if (data.user.role !== "user") {
          throw new Error("Unsupported account role.");
        }

        setUser(data.user);

        sessionStorage.setItem(
          "auth_user",
          JSON.stringify(data.user)
        );

        // Restore this customer's cart
        const savedCart = localStorage.getItem(
          `producthub_cart_${data.user.id}`
        );

        if (savedCart) {
          try {
            const parsed = JSON.parse(savedCart);

            if (Array.isArray(parsed)) {
              setCart(parsed);
            }
          } catch {
            localStorage.removeItem(
              `producthub_cart_${data.user.id}`
            );
          }
        }

        // Load products
        const productResponse = await fetch(`${API_URL}/products`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
          cache: "no-store",
        });

        const productData = await productResponse.json().catch(() => null);

        if (productResponse.status === 401) {
          clearSession();
          return;
        }

        if (!productResponse.ok) {
          throw new Error(
            productData?.message || "Unable to load products."
          );
        }

        const rows = Array.isArray(productData?.data)
          ? productData.data
          : Array.isArray(productData?.products)
            ? productData.products
            : [];

        setProducts(rows);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load dashboard."
        );
      } finally {
        setLoading(false);
      }
    }

    void initialize();
  }, [router, clearSession]);

  // Automatic product refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (!document.hidden) {
        void refreshProducts();
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [refreshProducts]);

  // Save cart whenever it changes
  useEffect(() => {
    if (!user) return;

    localStorage.setItem(
      `producthub_cart_${user.id}`,
      JSON.stringify(cart)
    );
  }, [cart, user]);

  // Cart details
  const cartDetails = useMemo(() => {
    return cart
      .map((item) => {
        const product = products.find(
          (p) => p.id === item.product_id
        );

        if (!product) return null;

        return {
          ...product,
          quantity: item.quantity,
          subtotal: product.product_price * item.quantity,
        };
      })
      .filter((item) => item !== null);
  }, [cart, products]);

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cartDetails.reduce(
    (total, item) => total + item.subtotal,
    0
  );

  const filteredProducts = useMemo(() => {
    return products.filter((item) =>
      item.product_name
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [products, search]);

  // Add product to cart
  function addToCart(product: Product) {
    if (product.stock <= 0) {
      setError("This product is currently out of stock.");
      return;
    }

    const existing = cart.find(
      (item) => item.product_id === product.id
    );

    if (existing && existing.quantity >= product.stock) {
      setError(`Only ${product.stock} units are available.`);
      return;
    }

    setError("");
    setSuccess(`${product.product_name} added to cart.`);

    setCart((previous) => {
      const found = previous.find(
        (item) => item.product_id === product.id
      );

      if (found) {
        return previous.map((item) =>
          item.product_id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...previous,
        { product_id: product.id, quantity: 1 },
      ];
    });
  }

  // Increase cart quantity
  function increaseQuantity(productId: number) {
    const product = products.find((p) => p.id === productId);

    if (!product) return;

    setCart((previous) =>
      previous.map((item) => {
        if (item.product_id !== productId) return item;

        if (item.quantity >= product.stock) return item;

        return {
          ...item,
          quantity: item.quantity + 1,
        };
      })
    );
  }

  // Decrease cart quantity
  function decreaseQuantity(productId: number) {
    setCart((previous) =>
      previous
        .map((item) =>
          item.product_id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  // Remove item from cart
  function removeFromCart(productId: number) {
    setCart((previous) =>
      previous.filter((item) => item.product_id !== productId)
    );
  }

  // Place order
  async function placeOrder() {
    if (cart.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    // Check currently available stock before sending
    for (const item of cart) {
      const product = products.find(
        (p) => p.id === item.product_id
      );

      if (!product || item.quantity > product.stock) {
        setError(
          `Stock is insufficient for ${product?.product_name || "a product"}. Please update your cart.`
        );
        return;
      }
    }

    const token = sessionStorage.getItem("auth_token");

    if (!token) {
      clearSession();
      return;
    }

    setCheckoutLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: cart.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await response.json().catch(() => null);

      if (response.status === 401) {
        clearSession();
        return;
      }

      if (!response.ok) {
        const validationErrors = data?.errors
          ? Object.values(data.errors).flat().join(" ")
          : "";

        throw new Error(
          validationErrors || data?.message || "Unable to place order."
        );
      }

      // Clear cart only after successful checkout
      setCart([]);

      if (user) {
        localStorage.removeItem(`producthub_cart_${user.id}`);
      }

      setSuccess(
        `Order #${data?.data?.id || ""} placed successfully!`
      );

      // Refresh products and order history
      await refreshProducts();
      await loadOrders();

      setPage("orders");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to place order."
      );
    } finally {
      setCheckoutLoading(false);
    }
  }

  // Logout
  async function logout() {
    const token = sessionStorage.getItem("auth_token");

    if (token) {
      await fetch(`${API_URL}/logout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      }).catch(() => undefined);
    }

    clearSession();
  }

  // Change password
  async function handleChangePassword(
    event: SyntheticEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setPasswordError("");
    setPasswordSuccess("");

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    const token = sessionStorage.getItem("auth_token");

    if (!token) {
      clearSession();
      return;
    }

    setPasswordLoading(true);

    try {
      const response = await fetch(`${API_URL}/change-password`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          old_password: oldPassword,
          new_password: newPassword,
          new_password_confirmation: confirmPassword,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const validationErrors = data.errors
          ? Object.values(data.errors).flat().join(" ")
          : "";

        throw new Error(
          validationErrors || data.message || "Unable to change password."
        );
      }

      setPasswordSuccess(
        "Password changed successfully. Redirecting to login..."
      );

      setTimeout(() => {
        clearSession();
      }, 1200);
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : "Unable to change password."
      );
    } finally {
      setPasswordLoading(false);
    }
  }

  // Navigation
  function navigate(nextPage: Page) {
    setPage(nextPage);
    setMobileMenu(false);
    setError("");
    setSuccess("");

    if (nextPage === "orders") {
      void loadOrders();
    }

    if (nextPage === "products") {
      void refreshProducts();
    }
  }

  // Sidebar item
  function NavItem({
    id,
    label,
    icon,
    badge,
  }: {
    id: Page;
    label: string;
    icon: ReactNode;
    badge?: number;
  }) {
    const active = page === id;

    return (
      <button
        onClick={() => navigate(id)}
        className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-medium transition ${
          active
            ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
            : "text-slate-400 hover:bg-slate-800 hover:text-white"
        }`}
      >
        <span className="flex items-center gap-3">
          {icon}
          {label}
        </span>

        {badge !== undefined && badge > 0 && (
          <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-blue-700">
            {badge}
          </span>
        )}
      </button>
    );
  }

  function ProductCard({ product }: { product: Product }) {
    const inCart =
      cart.find((item) => item.product_id === product.id)?.quantity || 0;

    return (
      <div className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl">
        <div className="relative flex h-52 items-center justify-center overflow-hidden bg-slate-100">
          {product.image ? (
            <img
              src={product.image}
              alt={product.product_name}
              className="h-full w-full object-contain p-4 transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-300">
              <Package size={65} strokeWidth={1.2} />
            </div>
          )}

          <span
            className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold ${
              product.stock > 0
                ? "bg-emerald-100 text-emerald-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {product.stock > 0
              ? `${product.stock} in stock`
              : "Out of stock"}
          </span>

          {inCart > 0 && (
            <span className="absolute right-3 top-3 rounded-full bg-blue-600 px-3 py-1 text-xs font-bold text-white">
              {inCart} in cart
            </span>
          )}
        </div>

        <div className="p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Product #{product.id}
          </p>

          <h3 className="mt-2 min-h-12 text-lg font-bold text-slate-900">
            {product.product_name}
          </h3>

          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-xl font-extrabold text-blue-700">
              {currency(product.product_price)}
            </p>

            <button
              onClick={() => addToCart(product)}
              disabled={product.stock <= 0}
              className="flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Plus size={16} />
              Add
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Page headings
  const pageTitles: Record<Page, string> = {
    dashboard: "Dashboard",
    products: "Explore Products",
    cart: "Shopping Cart",
    orders: "My Orders",
    password: "Account Security",
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />
          <p className="mt-4 text-sm font-medium text-slate-300">
            Loading your ProductHub account...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <div className="flex min-h-screen">

        {/* Desktop Sidebar */}
        <aside className="hidden w-72 shrink-0 flex-col bg-slate-950 text-white lg:flex">
          <div className="flex h-24 items-center gap-3 border-b border-slate-800 px-7">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 shadow-lg shadow-blue-950/40">
              <ShoppingBag size={25} />
            </div>

            <div>
              <h1 className="text-xl font-extrabold tracking-tight">
                ProductHub
              </h1>
              <p className="text-xs text-slate-400">
                Customer Store
              </p>
            </div>
          </div>

          <div className="px-5 py-7">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400">
                  <User size={21} />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {user?.name || "Customer"}
                  </p>
                  <p className="truncate text-xs text-slate-400">
                    {user?.email}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs text-emerald-400">
                <ShieldCheck size={14} />
                Verified customer account
              </div>
            </div>
          </div>

          <nav className="flex-1 space-y-2 px-5">
            <p className="mb-4 px-3 text-xs font-bold uppercase tracking-widest text-slate-500">
              Main Menu
            </p>

            <NavItem
              id="dashboard"
              label="Dashboard"
              icon={<LayoutDashboard size={19} />}
            />

            <NavItem
              id="products"
              label="Products"
              icon={<Package size={19} />}
            />

            <NavItem
              id="cart"
              label="Shopping Cart"
              icon={<ShoppingCart size={19} />}
              badge={cartCount}
            />

            <NavItem
              id="orders"
              label="My Orders"
              icon={<ClipboardList size={19} />}
            />

            <div className="my-6 border-t border-slate-800" />

            <p className="mb-4 px-3 text-xs font-bold uppercase tracking-widest text-slate-500">
              Account
            </p>
            <NavItem
              id="password"
              label="Change Password"
              icon={<Lock size={19} />}
            />
          </nav>

          <div className="border-t border-slate-800 p-5">
            <button
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/10"
            >
              <LogOut size={19} />
              Logout
            </button>

            <p className="mt-4 text-center text-xs text-slate-600">
              ProductHub © 2026
            </p>
          </div>
        </aside>

        {/* Mobile Menu */}
        {mobileMenu && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="w-72 max-w-[85%] bg-slate-950 p-5 text-white shadow-2xl">
              <div className="mb-8 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-blue-600 p-3">
                    <ShoppingBag size={21} />
                  </div>
                  <span className="text-lg font-bold">ProductHub</span>
                </div>

                <button onClick={() => setMobileMenu(false)}>
                  <X size={23} />
                </button>
              </div>

              <div className="mb-6 rounded-xl bg-slate-900 p-4">
                <p className="font-bold">{user?.name}</p>
                <p className="mt-1 break-all text-xs text-slate-400">
                  {user?.email}
                </p>
              </div>

              <div className="space-y-2">
                <NavItem
                  id="dashboard"
                  label="Dashboard"
                  icon={<LayoutDashboard size={19} />}
                />
                <NavItem
                  id="products"
                  label="Products"
                  icon={<Package size={19} />}
                />
                <NavItem
                  id="cart"
                  label="Shopping Cart"
                  icon={<ShoppingCart size={19} />}
                  badge={cartCount}
                />
                <NavItem
                  id="orders"
                  label="My Orders"
                  icon={<ClipboardList size={19} />}
                />
                <NavItem
                  id="password"
                  label="Change Password"
                  icon={<Lock size={19} />}
                />

                <button
                  onClick={logout}
                  className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-red-400 hover:bg-slate-900"
                >
                  <LogOut size={19} />
                  Logout
                </button>
              </div>
            </div>

            <button
              className="flex-1 bg-black/60"
              aria-label="Close menu"
              onClick={() => setMobileMenu(false)}
            />
          </div>
        )}

        {/* Main Content */}
        <main className="min-w-0 flex-1">

          {/* Header */}
          <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur md:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenu(true)}
                className="rounded-xl border border-slate-200 p-2.5 lg:hidden"
              >
                <Menu size={21} />
              </button>

              <div>
                <h2 className="text-lg font-extrabold text-slate-900 md:text-xl">
                  {pageTitles[page]}
                </h2>
                <p className="hidden text-xs text-slate-500 sm:block">
                  Welcome back, {user?.name}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate("cart")}
                className="relative rounded-xl border border-slate-200 p-3 text-slate-700 transition hover:border-blue-300 hover:text-blue-600"
                title="Shopping Cart"
              >
                <ShoppingCart size={20} />

                {cartCount > 0 && (
                  <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-xs font-bold text-white">
                    {cartCount}
                  </span>
                )}
              </button>

              <div className="hidden items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 sm:flex">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <User size={17} />
                </div>
                <span className="max-w-32 truncate text-sm font-semibold">
                  {user?.name}
                </span>
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">

            {/* Notifications */}
            {error && (
              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <AlertCircle size={19} className="mt-0.5 shrink-0" />
                <p className="flex-1">{error}</p>
                <button onClick={() => setError("")}>
                  <X size={17} />
                </button>
              </div>
            )}

            {success && (
              <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
                <p className="flex-1">{success}</p>
                <button onClick={() => setSuccess("")}>
                  <X size={17} />
                </button>
              </div>
            )}

            {/* Dashboard */}
            {page === "dashboard" && (
              <>
                <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-slate-950 via-blue-950 to-blue-800 p-7 text-white md:p-10">
                  <div className="relative z-10 max-w-xl">
                    <p className="text-sm font-semibold uppercase tracking-widest text-blue-300">
                      Customer Dashboard
                    </p>
                    <h1 className="mt-3 text-3xl font-extrabold md:text-4xl">
                      Welcome back, {user?.name}!
                    </h1>

                    <p className="mt-3 text-sm leading-6 text-blue-100 md:text-base">
                      Discover products, manage your shopping cart and
                      track all your orders in one place.
                    </p>

                    <button
                      onClick={() => navigate("products")}
                      className="mt-6 flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-800 transition hover:bg-blue-50"
                    >
                      Explore Products
                      <ArrowRight size={17} />
                    </button>
                  </div>

                  <div className="absolute -right-10 -top-16 h-72 w-72 rounded-full border-35 border-white/5" />
                  <div className="absolute -bottom-28 right-32 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
                </div>

                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  <Stat
                    title="Available Products"
                    value={products.length.toString()}
                    icon={<Package size={22} />}
                  />

                  <Stat
                    title="Cart Items"
                    value={cartCount.toString()}
                    icon={<ShoppingCart size={22} />}
                  />

                  <Stat
                    title="My Orders"
                    value={orders.length.toString()}
                    icon={<ClipboardList size={22} />}
                  />

                  <Stat
                    title="Cart Total"
                    value={currency(cartTotal)}
                    icon={<IndianRupee size={22} />}
                  />
                </div>

                <section>
                  <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-extrabold text-slate-900">
                        Featured Products
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        Browse our available products.
                      </p>
                    </div>

                    <button
                      onClick={() => navigate("products")}
                      className="text-sm font-bold text-blue-600 hover:text-blue-800"
                    >
                      View All
                    </button>
                  </div>

                  {products.length === 0 ? (
                    <EmptyState
                      title="No products available"
                      description="Products will appear here when they are added by the administrator."
                      icon={<Boxes size={35} />}
                    />
                  ) : (
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                      {products.slice(0, 3).map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                        />
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}

            {/* Products */}
            {page === "products" && (
              <section>
                <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-900">
                      Product Collection
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                      Find your products and add them to your cart.
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <div className="relative flex-1 md:w-64">
                      <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search products..."
                        className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
                      />
                    </div>

                    <button
                      onClick={() => void refreshProducts()}
                      disabled={refreshing}
                      className="rounded-xl border border-slate-200 bg-white px-4 text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                      title="Refresh products"
                    >
                      <RefreshCcw
                        size={18}
                        className={refreshing ? "animate-spin" : ""}
                      />
                    </button>
                  </div>
                </div>

                {filteredProducts.length === 0 ? (
                  <EmptyState
                    title="No products found"
                    description="Try a different search or check back later."
                    icon={<Search size={35} />}
                  />
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {filteredProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Shopping Cart */}
            {page === "cart" && (
              <section>
                <div className="mb-6">
                  <h1 className="text-2xl font-extrabold text-slate-900">
                    Your Shopping Cart
                  </h1>
                  <p className="mt-1 text-sm text-slate-500">
                    Review your items before placing your order.
                  </p>
                </div>

                {cartDetails.length === 0 ? (
                  <EmptyState
                    title="Your cart is empty"
                    description="Explore our products and add something you like."
                    icon={<ShoppingCart size={35} />}
                    action={
                      <button
                        onClick={() => navigate("products")}
                        className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
                      >
                        Browse Products
                      </button>
                    }
                  />
                ) : (
                  <div className="grid gap-6 xl:grid-cols-[1fr_350px]">
                    <div className="space-y-4">
                      {cartDetails.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
                        >
                          <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 sm:w-28">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.product_name}
                                className="h-full w-full object-contain p-2"
                              />
                            ) : (
                              <Package
                                size={38}
                                className="text-slate-300"
                              />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-slate-400">
                              Product #{item.id}
                            </p>

                            <h3 className="mt-1 font-bold text-slate-900">
                              {item.product_name}
                            </h3>

                            <p className="mt-1 font-bold text-blue-700">
                              {currency(item.product_price)}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              Available stock: {item.stock}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                            <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-1">
                              <button
                                onClick={() => decreaseQuantity(item.id)}
                                className="rounded-lg p-2 hover:bg-slate-100"
                              >
                                <Minus size={15} />
                              </button>

                              <span className="min-w-5 text-center text-sm font-bold">
                                {item.quantity}
                              </span>

                              <button
                                onClick={() => increaseQuantity(item.id)}
                                disabled={item.quantity >= item.stock}
                                className="rounded-lg p-2 hover:bg-slate-100 disabled:opacity-30"
                              >
                                <Plus size={15} />
                              </button>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="font-extrabold text-slate-900">
                                {currency(item.subtotal)}
                              </span>

                              <button
                                onClick={() => removeFromCart(item.id)}
                                className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                                title="Remove item"
                              >
                                <Trash2 size={17} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="h-fit rounded-2xl border border-slate-200 bg-white p-6">
                      <h3 className="text-lg font-extrabold text-slate-900">
                        Order Summary
                      </h3>

                      <div className="mt-5 space-y-3 text-sm">
                        <div className="flex justify-between text-slate-500">
                          <span>Total items</span>
                          <span>{cartCount}</span>
                        </div>

                        <div className="flex justify-between text-slate-500">
                          <span>Subtotal</span>
                          <span>{currency(cartTotal)}</span>
                        </div>

                        <div className="border-t border-slate-200 pt-4">
                          <div className="flex justify-between text-base font-extrabold text-slate-900">
                            <span>Total</span>
                            <span>{currency(cartTotal)}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={placeOrder}
                        disabled={checkoutLoading}
                        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-4 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {checkoutLoading ? (
                          <>
                            <RefreshCcw
                              size={17}
                              className="animate-spin"
                            />
                            Placing Order...
                          </>
                        ) : (
                          <>
                            <ShoppingBag size={17} />
                            Place Order
                          </>
                        )}
                      </button>

                      <p className="mt-4 text-center text-xs leading-5 text-slate-400">
                        Stock will be updated after your order is
                        successfully placed.
                      </p>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* My Orders */}
            {page === "orders" && (
              <section>
                <div className="mb-6 flex items-center justify-between gap-3">
                  <div>
                    <h1 className="text-2xl font-extrabold text-slate-900">
                      My Orders
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                      Track your purchase history.
                    </p>
                  </div>

                  <button
                    onClick={() => void loadOrders()}
                    disabled={ordersLoading}
                    className="rounded-xl border border-slate-200 bg-white p-3 hover:bg-slate-100"
                  >
                    <RefreshCcw
                      size={18}
                      className={ordersLoading ? "animate-spin" : ""}
                    />
                  </button>
                </div>

                {ordersLoading ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500">
                    Loading your orders...
                  </div>
                ) : orders.length === 0 ? (
                  <EmptyState
                    title="No orders yet"
                    description="Your completed purchases will appear here."
                    icon={<ClipboardList size={35} />}
                    action={
                      <button
                        onClick={() => navigate("products")}
                        className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
                      >
                        Start Shopping
                      </button>
                    }
                  />
                ) : (
                  <div className="space-y-5">
                    {orders.map((order) => (
                      <div
                        key={order.id}
                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 p-5">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                              Order Number
                            </p>
                            <h3 className="mt-1 text-lg font-extrabold text-slate-900">
                              #{order.id}
                            </h3>
                          </div>

                          <div className="text-right">
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold capitalize text-amber-700">
                              <Clock size={13} />
                              {order.status}
                            </span>

                            <p className="mt-2 text-lg font-extrabold text-blue-700">
                              {currency(order.total_amount)}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-3 p-5">
                          {order.items?.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-3 text-sm"
                            >
                              <div>
                                <p className="font-semibold text-slate-800">
                                  {item.product?.name ||
                                    `Product #${item.product_id}`}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  Quantity: {item.quantity} ×{" "}
                                  {currency(Number(item.price))}
                                </p>
                              </div>

                              <p className="font-bold text-slate-800">
                                {currency(
                                  Number(item.price) * item.quantity
                                )}
                              </p>
                            </div>
                          ))}
                        </div>

                        <div className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
                          Order ID: #{order.id}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Change Password */}
            {page === "password" && (
              <section className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 md:p-8">
                <div className="mb-6 flex items-center gap-4">
                  <div className="rounded-2xl bg-blue-50 p-4 text-blue-600">
                    <Lock size={25} />
                  </div>

                  <div>
                    <h3 className="text-xl font-extrabold text-slate-900">
                      Change Password
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Keep your account secure.
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleChangePassword}
                  className="space-y-5"
                >
                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Current Password
                    </label>

                    <input
                      type="password"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      New Password
                    </label>

                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Confirm New Password
                    </label>

                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                    />
                  </div>

                  {passwordError && (
                    <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                      {passwordError}
                    </p>
                  )}

                  {passwordSuccess && (
                    <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
                      {passwordSuccess}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={passwordLoading}
                    className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {passwordLoading
                      ? "Updating..."
                      : "Update Password"}
                  </button>
                </form>
              </section>
            )}

            <footer className="border-t border-slate-200 pt-5 text-center text-xs text-slate-400">
              ProductHub Customer Portal · Secure Shopping Experience
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}

// Reusable statistic card
function Stat({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-500">{title}</p>

        <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
          {icon}
        </div>
      </div>

      <h3 className="mt-4 wrap-break-word text-2xl font-extrabold text-slate-900">
        {value}
      </h3>
    </div>
  );
}

// Empty state
function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        {icon}
      </div>

      <h3 className="mt-5 text-lg font-bold text-slate-800">
        {title}
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {description}
      </p>

      {action}
    </div>
  );
}
