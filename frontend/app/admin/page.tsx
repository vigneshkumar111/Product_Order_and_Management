
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type SubmitEvent,
} from "react";

import { useRouter } from "next/navigation";

import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  X,
  LockKeyhole,
  CalendarDays,
  Sparkles,
  UserCircle,
  ShoppingCart,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:9000/api";

type Product = {
  id: number;
  name: string;
  price: number;
  stock: number;
  image: string | null;
};

type User = {
  id: number;
  name: string;
  email: string;
  role: string;
  created_at: string;
};

type OrderItem = {
  id: number;
  product_id: number;
  quantity: number;
  price: number;
  product: {
    id: number;
    name: string;
    price: number;
  } | null;
};

type Order = {
  id: number;
  user_id: number;
  total_amount: number;
  status: string;
  created_at: string;
  user: {
    id: number;
    name: string;
    email: string;
  } | null;
  items: OrderItem[];
};

type MenuItem =
  | "dashboard"
  | "products"
  | "users"
  | "orders"
  | "settings";

const menuItems: {
  id: MenuItem;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "products", label: "Product Details", icon: Package },
  { id: "users", label: "User Details", icon: Users },
  { id: "orders", label: "Order Details", icon: ShoppingCart },
  { id: "settings", label: "Settings", icon: Settings },
];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-100";

export default function AdminDashboard() {
  const router = useRouter();
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [user, setUser] = useState<User | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const [authStatus, setAuthStatus] = useState<
    "checking" | "allowed" | "denied"
  >("checking");

  const [activeMenu, setActiveMenu] =
    useState<MenuItem>("dashboard");

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [usersLoading, setUsersLoading] = useState(false);
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [deletingUserId, setDeletingUserId] =
    useState<number | null>(null);

  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersLoaded, setOrdersLoaded] = useState(false);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("0");

  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  function authHeaders(token: string) {
    return {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    };
  }

  const clearSession = useCallback(() => {
    sessionStorage.removeItem("auth_token");
    sessionStorage.removeItem("auth_user");
    router.replace("/admin/login");
  }, [router]);

  function getErrorMessage(data: any, fallback: string) {
    const validationErrors = data?.errors
      ? Object.values(data.errors).flat().join(" ")
      : "";

    return validationErrors || data?.message || fallback;
  }

  // Product image preview with URL cleanup.
  useEffect(() => {
    if (!selectedImage) {
      setImagePreview("");
      return;
    }

    const objectUrl = URL.createObjectURL(selectedImage);
    setImagePreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedImage]);

  // Load products, including stock quantity.
  const loadProducts = useCallback(
    async (token: string) => {
      if (!token) {
        clearSession();
        return;
      }

      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_URL}/products`, {
          headers: authHeaders(token),
          cache: "no-store",
        });

        const data = await response.json().catch(() => null);

        if (response.status === 401) {
          clearSession();
          return;
        }

        if (response.status === 403) {
          throw new Error("Only administrators can manage products.");
        }

        if (!response.ok) {
          throw new Error(data?.message || "Unable to load products.");
        }

        const productList: Product[] = (data?.data || []).map(
          (item: any) => ({
            id: item.id,
            name: item.product_name,
            price: Number(item.product_price),
            stock: Number(item.stock ?? 0),
            image: item.image || null,
          })
        );

        setProducts(productList);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load products."
        );
      } finally {
        setLoading(false);
      }
    },
    [clearSession]
  );

  // Load registered users.
  const loadUsers = useCallback(
    async (token: string) => {
      if (!token) {
        clearSession();
        return;
      }

      setUsersLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_URL}/admin/users`, {
          headers: authHeaders(token),
          cache: "no-store",
        });

        const data = await response.json().catch(() => null);

        if (response.status === 401) {
          clearSession();
          return;
        }

        if (response.status === 403) {
          throw new Error("Only administrators can view registered users.");
        }

        if (!response.ok) {
          throw new Error(data?.message || "Unable to load users.");
        }

        setUsers(data?.data || []);
        setUsersLoaded(true);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load users."
        );
      } finally {
        setUsersLoading(false);
      }
    },
    [clearSession]
  );

  // Load all orders for administrator.
  const loadOrders = useCallback(
    async (token: string) => {
      if (!token) {
        clearSession();
        return;
      }

      setOrdersLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_URL}/admin/orders`, {
          headers: authHeaders(token),
          cache: "no-store",
        });

        const data = await response.json().catch(() => null);

        if (response.status === 401) {
          clearSession();
          return;
        }

        if (response.status === 403) {
          throw new Error("Only administrators can view orders.");
        }

        if (!response.ok) {
          throw new Error(data?.message || "Unable to load orders.");
        }

        setOrders(data?.data || []);
        setOrdersLoaded(true);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load orders."
        );
      } finally {
        setOrdersLoading(false);
      }
    },
    [clearSession]
  );

  // Verify administrator account.
  useEffect(() => {
    const token = sessionStorage.getItem("auth_token");

    if (!token) {
      setAuthStatus("denied");
      router.replace("/admin/login");
      return;
    }

    async function verifyAdmin(authToken: string) {
      try {
        const response = await fetch(`${API_URL}/user`, {
          headers: authHeaders(authToken),
          cache: "no-store",
        });

        const data = await response.json().catch(() => null);

        if (response.status === 401) {
          setAuthStatus("denied");
          clearSession();
          return;
        }

        if (!response.ok || !data?.user) {
          throw new Error(
            data?.message || "Unable to verify your account."
          );
        }

        if (data.user.role !== "admin") {
          setAuthStatus("denied");
          router.replace("/user");
          return;
        }

        setUser(data.user);

        sessionStorage.setItem(
          "auth_user",
          JSON.stringify(data.user)
        );

        setAuthStatus("allowed");
        await loadProducts(authToken);
      } catch (err) {
        setAuthStatus("denied");
        setError(
          err instanceof Error
            ? err.message
            : "Unable to verify your account."
        );
        setLoading(false);
      }
    }

    void verifyAdmin(token);
  }, [router, clearSession, loadProducts]);

  const filteredProducts = useMemo(
    () =>
      products.filter((item) =>
        item.name.toLowerCase().includes(search.toLowerCase())
      ),
    [products, search]
  );

  const totalValue = products.reduce(
    (total, item) => total + Number(item.price),
    0
  );

  const totalStock = products.reduce(
    (total, item) => total + Number(item.stock || 0),
    0
  );

  function navigateTo(menu: MenuItem) {
    setActiveMenu(menu);
    setMobileMenuOpen(false);
    setError("");
    setSuccess("");

    const token = sessionStorage.getItem("auth_token");

    if (!token) {
      clearSession();
      return;
    }

    if (menu === "users" && !usersLoaded && !usersLoading) {
      void loadUsers(token);
    }

    if (menu === "orders" && !ordersLoaded && !ordersLoading) {
      void loadOrders(token);
    }
  }

  function resetProductForm() {
    setName("");
    setPrice("");
    setStock("0");
    setSelectedImage(null);

    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }
  }

  function openAdd() {
    setEditing(null);
    resetProductForm();
    setError("");
    setShowModal(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setName(product.name);
    setPrice(String(product.price));
    setStock(String(product.stock));
    setSelectedImage(null);

    if (imageInputRef.current) {
      imageInputRef.current.value = "";
    }

    setError("");
    setShowModal(true);
  }

  // Add or update a product.
  async function saveProduct(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = sessionStorage.getItem("auth_token");

    if (!token) {
      clearSession();
      return;
    }

    if (
      !name.trim() ||
      price === "" ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      stock === "" ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      setError("Enter a valid product name, price and stock quantity.");
      return;
    }

    if (
      selectedImage &&
      !["image/jpeg", "image/png", "image/webp"].includes(
        selectedImage.type
      )
    ) {
      setError("Only JPG, JPEG, PNG and WEBP images are allowed.");
      return;
    }

    if (selectedImage && selectedImage.size > 2 * 1024 * 1024) {
      setError("Image size must not exceed 2 MB.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();

      formData.append("name", name.trim());
      formData.append("price", String(Number(price)));
      formData.append("stock", String(Number(stock)));

      if (selectedImage) {
        formData.append("image", selectedImage);
      }

      if (editing) {
        formData.append("_method", "PUT");
      }

      const response = await fetch(
        editing
          ? `${API_URL}/products/${editing.id}`
          : `${API_URL}/products`,
        {
          method: "POST",
          headers: authHeaders(token),
          body: formData,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        clearSession();
        return;
      }

      if (response.status === 403) {
        throw new Error("Only admins can manage products.");
      }

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Unable to save product.")
        );
      }

      setShowModal(false);
      resetProductForm();

      await loadProducts(token);

      setSuccess(
        editing
          ? "Product updated successfully."
          : "Product added successfully."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save product."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm(`Delete "${product.name}"?`)) return;

    const token = sessionStorage.getItem("auth_token");

    if (!token) {
      clearSession();
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/products/${product.id}`,
        {
          method: "DELETE",
          headers: authHeaders(token),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        clearSession();
        return;
      }

      if (response.status === 403) {
        throw new Error("Only admins can delete products.");
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete product.");
      }

      await loadProducts(token);
      setSuccess("Product deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete product."
      );
    }
  }

  async function deleteUser(registeredUser: User) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${registeredUser.name}'s account?`
    );

    if (!confirmed) return;

    const token = sessionStorage.getItem("auth_token");

    if (!token) {
      clearSession();
      return;
    }

    setDeletingUserId(registeredUser.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/admin/users/${registeredUser.id}`,
        {
          method: "DELETE",
          headers: authHeaders(token),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        clearSession();
        return;
      }

      if (response.status === 403) {
        throw new Error("Only admins can delete user accounts.");
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete user.");
      }

      setUsers((current) =>
        current.filter((item) => item.id !== registeredUser.id)
      );

      setSuccess("User account deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete user."
      );
    } finally {
      setDeletingUserId(null);
    }
  }

  async function logout() {
    const token = sessionStorage.getItem("auth_token");

    if (token) {
      await fetch(`${API_URL}/logout`, {
        method: "POST",
        headers: authHeaders(token),
      }).catch(() => undefined);
    }

    clearSession();
  }

  async function handleChangePassword(
    event: SubmitEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setPasswordError("");
    setPasswordSuccess("");

    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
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
          ...authHeaders(token),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          old_password: oldPassword,
          new_password: newPassword,
          new_password_confirmation: confirmPassword,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        clearSession();
        return;
      }

      if (!response.ok) {
        throw new Error(
          getErrorMessage(data, "Unable to change password.")
        );
      }

      setPasswordSuccess(
        "Password changed successfully. Redirecting to login..."
      );

      sessionStorage.removeItem("auth_token");
      sessionStorage.removeItem("auth_user");

      window.setTimeout(() => {
        router.replace("/admin/login");
      }, 1200);
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : "Unable to change password."
      );
    } finally {
      setPasswordLoading(false);
    }
  }

  if (authStatus === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F4FA]">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100">
            <RefreshCw className="animate-spin text-violet-600" size={30} />
          </div>
          <p className="mt-5 font-semibold text-slate-700">
            Verifying administrator access...
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Please wait a moment
          </p>
        </div>
      </div>
    );
  }

  if (authStatus === "denied") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F4FA] p-5">
        <div className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-xl">
          <AlertCircle className="mx-auto text-red-500" size={42} />
          <h2 className="mt-4 text-2xl font-bold text-slate-900">
            Access Denied
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            {error || "Administrator access could not be verified."}
          </p>
          <button
            onClick={() => router.replace("/admin/login")}
            className="mt-6 rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white hover:bg-violet-700"
          >
            Go to Admin Login
          </button>
        </div>
      </div>
    );
  }

  const pageTitles: Record<MenuItem, string> = {
    dashboard: "Dashboard Overview",
    products: "Product Management",
    users: "Registered Users",
    orders: "Order Details",
    settings: "Account Settings",
  };

  const pageDescriptions: Record<MenuItem, string> = {
    dashboard: "Welcome back! Here's what's happening in your store.",
    products: "Manage your products, images and inventory.",
    users: "View and manage registered customer accounts.",
    orders: "View customer orders and their purchased products.",
    settings: "Manage your administrator account and security.",
  };

  const totalOrderValue = orders.reduce(
    (total, order) => total + Number(order.total_amount || 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#F5F4FA] text-slate-800">
      <div className="flex min-h-screen">

        {/* MOBILE SIDEBAR OVERLAY */}
        {mobileMenuOpen && (
          <button
            aria-label="Close navigation"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 bg-slate-950/50 md:hidden"
          />
        )}

        {/* SIDEBAR */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-67.5 flex-col bg-[#17152D] text-white shadow-2xl transition-transform duration-300 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
            mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-20.5 items-center gap-3 border-b border-white/10 px-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-linear-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-900/40">
              <Package size={23} />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight">
                ProductHub
              </h1>
              <p className="text-[11px] font-medium tracking-widest text-violet-300">
                ADMIN CONSOLE
              </p>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-white/10 md:hidden"
            >
              <X size={19} />
            </button>
          </div>

          <div className="px-5 pt-8">
            <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
              Workspace
            </p>

            <nav className="space-y-2">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const active = activeMenu === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => navigateTo(item.id)}
                    className={`group flex w-full items-center gap-3 rounded-xl px-4 py-3.5 text-left text-sm font-semibold transition-all duration-200 ${
                      active
                        ? "bg-linear-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-950/40"
                        : "text-slate-400 hover:bg-white/[0.07] hover:text-white"
                    }`}
                  >
                    <Icon size={19} />
                    <span>{item.label}</span>

                    {item.id === "users" && usersLoaded && (
                      <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[10px]">
                        {users.length}
                      </span>
                    )}

                    {item.id === "orders" && ordersLoaded && (
                      <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[10px]">
                        {orders.length}
                      </span>
                    )}

                    {active && (
                      <ChevronRight className="ml-auto" size={17} />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="mx-5 mt-8 rounded-2xl border border-violet-400/20 bg-linear-to-br from-violet-600/20 to-indigo-600/10 p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
              <ShieldCheck size={19} />
            </div>
            <p className="mt-3 text-sm font-bold text-white">
              Admin Security
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Your administrator account is protected by authentication.
            </p>
          </div>

          <div className="mt-auto border-t border-white/10 p-5">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-violet-400 to-indigo-600 text-sm font-bold">
                {(user?.name || "A").charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-white">
                  {user?.name || "Administrator"}
                </p>
                <p className="truncate text-xs text-slate-400">
                  {user?.email || ""}
                </p>
              </div>
            </div>

            <button
              onClick={logout}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
            >
              <LogOut size={18} />
              Sign Out
            </button>
          </div>
        </aside>

        {/* MAIN AREA */}
        <main className="min-w-0 flex-1">

          {/* TOP BAR */}
          <header className="sticky top-0 z-30 flex min-h-20.5 items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-xl md:px-9">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-xl border border-slate-200 p-2.5 text-slate-600 md:hidden"
              >
                <Menu size={20} />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold tracking-tight text-[#24213D] md:text-xl">
                    {pageTitles[activeMenu]}
                  </h2>
                  <span className="hidden rounded-full bg-violet-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-violet-700 sm:inline-flex">
                    Admin
                  </span>
                </div>
                <p className="mt-1 hidden text-xs text-slate-400 sm:block">
                  {pageDescriptions[activeMenu]}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 sm:flex">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-semibold text-emerald-700">
                  System Online
                </span>
              </div>

              <button
                onClick={() => navigateTo("settings")}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-600"
                title="Account settings"
              >
                <UserCircle size={21} />
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-375 space-y-7 p-5 md:p-9">

            {/* ALERTS */}
            {error && (
              <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 shadow-sm">
                <AlertCircle size={19} className="mt-0.5 shrink-0" />
                <span className="flex-1">{error}</span>
                <button onClick={() => setError("")}>
                  <X size={18} />
                </button>
              </div>
            )}

            {success && (
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 shadow-sm">
                <CheckCircle2 size={19} />
                <span className="flex-1">{success}</span>
                <button onClick={() => setSuccess("")}>
                  <X size={18} />
                </button>
              </div>
            )}

            {/* DASHBOARD PAGE */}
            {activeMenu === "dashboard" && (
              <section className="space-y-7">

                <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-[#5B43C7] via-[#704BE1] to-[#4F46C8] p-7 text-white shadow-xl shadow-violet-200 md:p-9">
                  <div className="relative z-10 max-w-xl">
                    <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-violet-100">
                      <Sparkles size={14} />
                      Administrator Workspace
                    </div>

                    <h3 className="text-2xl font-extrabold tracking-tight md:text-3xl">
                      Welcome back, {user?.name || "Admin"}!
                    </h3>

                    <p className="mt-2 max-w-md text-sm leading-6 text-violet-100">
                      Manage your products, monitor inventory and keep your
                      product management system organized.
                    </p>

                    <button
                      onClick={() => {
                        navigateTo("products");
                        openAdd();
                      }}
                      className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-violet-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-violet-50"
                    >
                      <Plus size={18} />
                      Add New Product
                    </button>
                  </div>

                  <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border-35 border-white/10" />
                  <div className="pointer-events-none absolute -bottom-32 right-28 h-64 w-64 rounded-full border-35 border-white/10" />
                  <Package className="pointer-events-none absolute bottom-8 right-12 hidden text-white/10 md:block" size={150} />
                </div>

                {/* STATISTICS */}
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  <Stat
                    title="Total Products"
                    value={products.length.toString()}
                    subtitle="Products in inventory"
                    icon={<Package size={22} />}
                    color="violet"
                  />

                  <Stat
                    title="Inventory Value"
                    value={`₹${totalValue.toLocaleString("en-IN")}`}
                    subtitle="Total product price"
                    icon={<CircleDollarSign size={22} />}
                    color="emerald"
                  />

                  <Stat
                    title="Available Stock"
                    value={totalStock.toLocaleString("en-IN")}
                    subtitle="Total units in inventory"
                    icon={<Package size={22} />}
                    color="blue"
                  />

                  <Stat
                    title="Registered Users"
                    value={usersLoaded ? users.length.toString() : "—"}
                    subtitle="Customer accounts"
                    icon={<Users size={22} />}
                    color="orange"
                  />
                </div>

                {/* OVERVIEW + QUICK ACTIONS */}
                <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">

                  <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-100 p-5 md:p-6">
                      <div>
                        <h3 className="font-bold text-[#24213D]">
                          Recent Products
                        </h3>
                        <p className="mt-1 text-xs text-slate-400">
                          Your latest inventory items
                        </p>
                      </div>

                      <button
                        onClick={() => navigateTo("products")}
                        className="flex items-center gap-1 text-xs font-bold text-violet-600 hover:text-violet-800"
                      >
                        View All
                        <ArrowUpRight size={15} />
                      </button>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {loading ? (
                        <p className="p-8 text-center text-sm text-slate-400">
                          Loading products...
                        </p>
                      ) : products.length === 0 ? (
                        <div className="p-8 text-center">
                          <Package className="mx-auto text-slate-300" size={30} />
                          <p className="mt-2 text-sm text-slate-500">
                            No products added yet.
                          </p>
                        </div>
                      ) : (
                        products.slice(0, 5).map((product) => (
                          <div
                            key={product.id}
                            className="flex items-center gap-3 px-5 py-4 transition hover:bg-violet-50/40 md:px-6"
                          >
                            {product.image ? (
                              <img
                                src={product.image}
                                alt={product.name}
                                className="h-11 w-11 rounded-xl border border-slate-100 object-cover"
                              />
                            ) : (
                              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-500">
                                <ImageIcon size={19} />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-slate-800">
                                {product.name}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                Product ID: #{product.id}
                              </p>
                              <p className="mt-1 text-xs font-semibold text-violet-600">
                                Stock: {product.stock} units
                              </p>
                            </div>

                            <p className="text-sm font-bold text-slate-800">
                              ₹{product.price.toLocaleString("en-IN")}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </section>

                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm md:p-6">
                    <h3 className="font-bold text-[#24213D]">
                      Quick Actions
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Common administrative tasks
                    </p>

                    <div className="mt-5 space-y-3">
                      <QuickAction
                        icon={<Plus size={19} />}
                        title="Add New Product"
                        description="Create a product entry"
                        onClick={() => {
                          navigateTo("products");
                          openAdd();
                        }}
                      />

                      <QuickAction
                        icon={<Package size={19} />}
                        title="Manage Products"
                        description="Edit and update inventory"
                        onClick={() => navigateTo("products")}
                      />

                      <QuickAction
                        icon={<Users size={19} />}
                        title="View Registered Users"
                        description="Manage customer accounts"
                        onClick={() => navigateTo("users")}
                      />

                      <QuickAction
                        icon={<LockKeyhole size={19} />}
                        title="Account Security"
                        description="Change administrator password"
                        onClick={() => navigateTo("settings")}
                      />
                    </div>
                  </section>
                </div>

                <div className="rounded-2xl border border-violet-100 bg-violet-50/70 p-5">
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-white p-2.5 text-violet-600 shadow-sm">
                      <ShieldCheck size={21} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#30245E]">
                        Secure Administrator Access
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-violet-800/70">
                        Your admin area is protected using Laravel
                        authentication. Remember to keep your password secure.
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* PRODUCT PAGE */}
            {activeMenu === "products" && (
              <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 md:p-6">
                  <div>
                    <h3 className="font-bold text-[#24213D]">
                      Product Inventory
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      {products.length} products in your inventory
                    </p>
                  </div>

                  <button
                    onClick={openAdd}
                    className="flex items-center gap-2 rounded-xl bg-linear-to-r from-violet-600 to-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 hover:shadow-xl"
                  >
                    <Plus size={18} />
                    Add Product
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-5">
                  <div className="relative min-w-50 flex-1">
                    <Search
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      size={17}
                    />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search products..."
                      className={inputClass + " pl-10"}
                    />
                  </div>

                  <button
                    onClick={() => {
                      const token = sessionStorage.getItem("auth_token");
                      if (token) void loadProducts(token);
                      else clearSession();
                    }}
                    disabled={loading}
                    className="rounded-xl border border-slate-200 p-3 text-slate-500 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-600 disabled:opacity-50"
                    title="Refresh products"
                  >
                    <RefreshCw
                      size={18}
                      className={loading ? "animate-spin" : ""}
                    />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-200 text-left text-sm">
                    <thead className="bg-[#F8F7FC] text-[11px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-4">Product</th>
                        <th className="px-6 py-4">Product ID</th>
                        <th className="px-6 py-4">Price</th>
                        <th className="px-6 py-4">Available Stock</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {loading ? (
                        <tr>
                          <td colSpan={5} className="p-12 text-center text-slate-400">
                            Loading products...
                          </td>
                        </tr>
                      ) : filteredProducts.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-12 text-center text-slate-400">
                            No products found.
                          </td>
                        </tr>
                      ) : (
                        filteredProducts.map((product) => (
                          <tr
                            key={product.id}
                            className="transition hover:bg-violet-50/40"
                          >
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                {product.image ? (
                                  <img
                                    src={product.image}
                                    alt={product.name}
                                    className="h-12 w-12 rounded-xl border border-slate-200 object-cover"
                                  />
                                ) : (
                                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-violet-500">
                                    <ImageIcon size={20} />
                                  </div>
                                )}

                                <span className="font-semibold text-slate-800">
                                  {product.name}
                                </span>
                              </div>
                            </td>

                            <td className="px-6 py-4 text-slate-500">
                              #{product.id}
                            </td>

                            <td className="px-6 py-4 font-bold text-slate-800">
                              ₹{product.price.toLocaleString("en-IN")}
                            </td>

                            <td className="px-6 py-4">
                              <span
                                className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                                  product.stock === 0
                                    ? "bg-red-100 text-red-700"
                                    : product.stock <= 5
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-emerald-100 text-emerald-700"
                                }`}
                              >
                                {product.stock} units
                              </span>
                            </td>

                            <td className="px-6 py-4">
                              <div className="flex justify-end gap-2">
                                <button
                                  onClick={() => openEdit(product)}
                                  className="rounded-xl bg-violet-50 p-2.5 text-violet-600 transition hover:bg-violet-100"
                                  title="Edit product"
                                >
                                  <Pencil size={17} />
                                </button>

                                <button
                                  onClick={() => deleteProduct(product)}
                                  className="rounded-xl bg-red-50 p-2.5 text-red-500 transition hover:bg-red-100"
                                  title="Delete product"
                                >
                                  <Trash2 size={17} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="border-t border-slate-100 px-6 py-4 text-xs text-slate-400">
                  Showing {filteredProducts.length} of {products.length} products
                </div>
              </section>
            )}

            {/* USERS PAGE */}
            {activeMenu === "users" && (
              <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 md:p-6">
                  <div>
                    <h3 className="font-bold text-[#24213D]">
                      Registered Users
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Manage accounts registered in your application
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      const token = sessionStorage.getItem("auth_token");
                      if (token) void loadUsers(token);
                      else clearSession();
                    }}
                    disabled={usersLoading}
                    className="rounded-xl border border-slate-200 p-3 text-slate-500 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-600 disabled:opacity-50"
                    title="Refresh users"
                  >
                    <RefreshCw
                      size={18}
                      className={usersLoading ? "animate-spin" : ""}
                    />
                  </button>
                </div>

                <div className="grid gap-4 border-b border-slate-100 bg-[#FBFAFE] p-5 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-100 bg-white p-4">
                    <p className="text-xs font-semibold text-slate-400">
                      Total Registered Users
                    </p>
                    <p className="mt-2 text-2xl font-extrabold text-[#30245E]">
                      {usersLoaded ? users.length : "—"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-white p-4">
                    <p className="text-xs font-semibold text-slate-400">
                      Account Management
                    </p>
                    <p className="mt-2 text-sm font-bold text-emerald-600">
                      Active
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-187.5 text-left text-sm">
                    <thead className="bg-[#F8F7FC] text-[11px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-4">User</th>
                        <th className="px-6 py-4">Email Address</th>
                        <th className="px-6 py-4">User ID</th>
                        <th className="px-6 py-4">Registered Date</th>
                        <th className="px-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {usersLoading ? (
                        <tr>
                          <td colSpan={5} className="p-12 text-center text-slate-400">
                            Loading registered users...
                          </td>
                        </tr>
                      ) : users.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-12 text-center text-slate-400">
                            No registered users found.
                          </td>
                        </tr>
                      ) : (
                        users.map((registeredUser) => (
                          <tr
                            key={registeredUser.id}
                            className="transition hover:bg-violet-50/40"
                          >
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-violet-100 to-indigo-100 font-bold text-violet-700">
                                  {registeredUser.name.charAt(0).toUpperCase()}
                                </div>
                                <span className="font-semibold text-slate-800">
                                  {registeredUser.name}
                                </span>
                              </div>
                            </td>

                            <td className="px-6 py-4 text-slate-600">
                              <div className="flex items-center gap-2">
                                <Mail size={15} className="text-slate-400" />
                                {registeredUser.email}
                              </div>
                            </td>

                            <td className="px-6 py-4 text-slate-500">
                              #{registeredUser.id}
                            </td>

                            <td className="px-6 py-4 text-slate-600">
                              <div className="flex items-center gap-2">
                                <CalendarDays size={15} className="text-slate-400" />
                                {registeredUser.created_at
                                  ? new Date(
                                      registeredUser.created_at
                                    ).toLocaleDateString("en-IN")
                                  : "—"}
                              </div>
                            </td>

                            <td className="px-6 py-4">
                              <div className="flex justify-end">
                                <button
                                  onClick={() => deleteUser(registeredUser)}
                                  disabled={deletingUserId === registeredUser.id}
                                  className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                                >
                                  <Trash2 size={15} />
                                  {deletingUserId === registeredUser.id
                                    ? "Deleting..."
                                    : "Delete"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="border-t border-slate-100 px-6 py-4 text-xs text-slate-400">
                  Showing {users.length} registered users
                </div>
              </section>
            )}

            {/* ORDERS PAGE */}
            {activeMenu === "orders" && (
              <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">

                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 md:p-6">
                  <div>
                    <h3 className="font-bold text-[#24213D]">
                      Customer Orders
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      View all customer orders and purchased products
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      const token = sessionStorage.getItem("auth_token");
                      if (token) void loadOrders(token);
                      else clearSession();
                    }}
                    disabled={ordersLoading}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-600 disabled:opacity-50"
                  >
                    <RefreshCw
                      size={17}
                      className={ordersLoading ? "animate-spin" : ""}
                    />
                    Refresh Orders
                  </button>
                </div>

                {/* ORDER STATISTICS */}
                <div className="grid gap-4 border-b border-slate-100 bg-[#FBFAFE] p-5 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-100 bg-white p-4">
                    <p className="text-xs font-semibold text-slate-400">
                      Total Orders
                    </p>
                    <p className="mt-2 text-2xl font-extrabold text-[#30245E]">
                      {ordersLoaded ? orders.length : "—"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-white p-4">
                    <p className="text-xs font-semibold text-slate-400">
                      Total Order Value
                    </p>
                    <p className="mt-2 text-2xl font-extrabold text-emerald-600">
                      ₹
                      {ordersLoaded
                        ? totalOrderValue.toLocaleString("en-IN")
                        : "—"}
                    </p>
                  </div>
                </div>

                {/* ORDER TABLE */}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-237.5 text-left text-sm">
                    <thead className="bg-[#F8F7FC] text-[11px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-4">Order ID</th>
                        <th className="px-6 py-4">Customer</th>
                        <th className="px-6 py-4">Products</th>
                        <th className="px-6 py-4">Total Amount</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4">Order Date</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {ordersLoading ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="p-12 text-center text-slate-400"
                          >
                            <RefreshCw
                              size={22}
                              className="mx-auto mb-3 animate-spin text-violet-500"
                            />
                            Loading customer orders...
                          </td>
                        </tr>
                      ) : orders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-12 text-center">
                            <ShoppingCart
                              size={35}
                              className="mx-auto text-slate-300"
                            />
                            <p className="mt-3 font-semibold text-slate-600">
                              No orders found
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              Customer orders will appear here.
                            </p>
                          </td>
                        </tr>
                      ) : (
                        orders.map((order) => (
                          <tr
                            key={order.id}
                            className="align-top transition hover:bg-violet-50/40"
                          >
                            <td className="px-6 py-5 font-bold text-violet-700">
                              #{order.id}
                            </td>

                            <td className="px-6 py-5">
                              <p className="font-semibold text-slate-800">
                                {order.user?.name || "Unknown Customer"}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                {order.user?.email || "—"}
                              </p>
                            </td>

                            <td className="px-6 py-5">
                              <div className="space-y-3">
                                {order.items?.length ? (
                                  order.items.map((item) => (
                                    <div key={item.id}>
                                      <p className="font-semibold text-slate-700">
                                        {item.product?.name || "Product unavailable"}
                                      </p>
                                      <p className="mt-1 text-xs text-slate-400">
                                        Qty: {item.quantity} × ₹
                                        {Number(item.price).toLocaleString("en-IN")}
                                      </p>
                                    </div>
                                  ))
                                ) : (
                                  <span className="text-xs text-slate-400">
                                    No product details
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-6 py-5 font-bold text-slate-800">
                              ₹
                              {Number(order.total_amount).toLocaleString("en-IN")}
                            </td>

                            <td className="px-6 py-5">
                              <span
                                className={`inline-flex rounded-full px-3 py-1 text-xs font-bold capitalize ${
                                  order.status === "completed"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : order.status === "cancelled"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-amber-100 text-amber-700"
                                }`}
                              >
                                {order.status || "Unknown"}
                              </span>
                            </td>

                            <td className="px-6 py-5 text-slate-500">
                              {order.created_at
                                ? new Date(order.created_at).toLocaleDateString("en-IN")
                                : "—"}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="border-t border-slate-100 px-6 py-4 text-xs text-slate-400">
                  Showing {orders.length} orders
                </div>
              </section>
            )}

            {/* SETTINGS PAGE */}
            {activeMenu === "settings" && (
              <section className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">

                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-200">
                    <UserCircle size={28} />
                  </div>

                  <h3 className="mt-5 text-xl font-extrabold text-[#24213D]">
                    Administrator Profile
                  </h3>

                  <p className="mt-1 text-sm text-slate-400">
                    Your account information
                  </p>

                  <div className="mt-7 space-y-5">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Full Name
                      </p>
                      <p className="mt-2 font-semibold text-slate-800">
                        {user?.name || "Administrator"}
                      </p>
                    </div>

                    <div className="h-px bg-slate-100" />

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Email Address
                      </p>
                      <p className="mt-2 break-all font-semibold text-slate-800">
                        {user?.email || "—"}
                      </p>
                    </div>

                    <div className="h-px bg-slate-100" />

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Account Role
                      </p>
                      <span className="mt-2 inline-flex rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-700">
                        Administrator
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm md:p-7">
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                      <LockKeyhole size={23} />
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold text-[#24213D]">
                        Change Password
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-slate-400">
                        Update your password to keep your account secure.
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={handleChangePassword}
                    className="mt-7 space-y-5"
                  >
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Current Password
                      </label>
                      <input
                        type="password"
                        value={oldPassword}
                        onChange={(e) => setOldPassword(e.target.value)}
                        required
                        autoComplete="current-password"
                        className={inputClass}
                        placeholder="Enter current password"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        New Password
                      </label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        className={inputClass}
                        placeholder="Enter new password"
                      />
                      <p className="mt-2 text-[11px] text-slate-400">
                        Use at least 8 characters.
                      </p>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-700">
                        Confirm New Password
                      </label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        className={inputClass}
                        placeholder="Confirm your new password"
                      />
                    </div>

                    {passwordError && (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                        {passwordError}
                      </div>
                    )}

                    {passwordSuccess && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                        {passwordSuccess}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={passwordLoading}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-linear-to-r from-violet-600 to-indigo-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <LockKeyhole size={17} />
                      {passwordLoading
                        ? "Updating Password..."
                        : "Update Password"}
                    </button>
                  </form>

                  <div className="mt-6 flex items-start gap-3 rounded-xl bg-amber-50 p-4">
                    <ShieldCheck
                      className="mt-0.5 shrink-0 text-amber-600"
                      size={19}
                    />
                    <p className="text-xs leading-5 text-amber-800">
                      After a successful password change, your current
                      sessions will be revoked and you will be redirected
                      to the admin login page.
                    </p>
                  </div>
                </div>
              </section>
            )}
          </div>
        </main>
      </div>

      {/* ADD / EDIT PRODUCT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center overflow-y-auto bg-[#17152D]/60 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-lg overflow-hidden rounded-3xl border border-white/50 bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-linear-to-r from-violet-600 to-indigo-600 p-6 text-white">
              <div>
                <h3 className="text-lg font-extrabold">
                  {editing ? "Edit Product" : "Add New Product"}
                </h3>
                <p className="mt-1 text-xs text-violet-100">
                  {editing
                    ? "Update your product information"
                    : "Enter details to create a product"}
                </p>
              </div>

              <button
                onClick={() => {
                  setShowModal(false);
                  resetProductForm();
                }}
                type="button"
                className="rounded-xl bg-white/15 p-2 transition hover:bg-white/25"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveProduct} className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Product Name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  maxLength={255}
                  className={inputClass}
                  placeholder="Enter product name"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Price (₹)
                </label>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                  min="0"
                  step="0.01"
                  className={inputClass}
                  placeholder="Enter product price"
                />
              </div>

              {/* STOCK QUANTITY INPUT */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Stock Quantity
                </label>

                <input
                  type="number"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  required
                  min="0"
                  step="1"
                  className={inputClass}
                  placeholder="Enter available quantity"
                />

                <p className="mt-2 text-xs text-slate-400">
                  Enter the number of units currently available.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Product Image
                </label>

                <input
                  ref={imageInputRef}
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={(e) =>
                    setSelectedImage(e.target.files?.[0] || null)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-violet-100 file:px-4 file:py-2 file:font-semibold file:text-violet-700"
                />

                <p className="mt-2 text-xs text-slate-400">
                  JPG, JPEG, PNG or WEBP. Maximum size: 2 MB.
                  {editing && " Leave empty to keep the existing image."}
                </p>

                {imagePreview && (
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-semibold text-slate-500">
                      Selected image preview
                    </p>
                    <img
                      src={imagePreview}
                      alt="Selected product preview"
                      className="h-28 w-28 rounded-2xl border border-slate-200 object-cover shadow-sm"
                    />
                  </div>
                )}

                {!selectedImage && editing?.image && (
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-semibold text-slate-500">
                      Current image
                    </p>
                    <img
                      src={editing.image}
                      alt={editing.name}
                      className="h-28 w-28 rounded-2xl border border-slate-200 object-cover shadow-sm"
                    />
                  </div>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetProductForm();
                  }}
                  className="flex-1 rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-linear-to-r from-violet-600 to-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-violet-200 transition hover:shadow-xl disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editing
                      ? "Update Product"
                      : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  color: "violet" | "emerald" | "blue" | "orange";
}) {
  const styles = {
    violet: "bg-violet-50 text-violet-600",
    emerald: "bg-emerald-50 text-emerald-600",
    blue: "bg-blue-50 text-blue-600",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <div className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-400">{title}</p>
        <div className={`rounded-xl p-3 ${styles[color]}`}>
          {icon}
        </div>
      </div>

      <h3 className="mt-5 wrap-break-word text-2xl font-extrabold tracking-tight text-[#28243D]">
        {value}
      </h3>

      <p className="mt-2 text-[11px] text-slate-400">
        {subtitle}
      </p>
    </div>
  );
}

function QuickAction({
  icon,
  title,
  description,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-white p-3 text-left transition hover:border-violet-200 hover:bg-violet-50/60"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 transition group-hover:bg-violet-100">
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-slate-800">{title}</p>
        <p className="mt-1 text-[11px] text-slate-400">{description}</p>
      </div>

      <ChevronRight
        size={17}
        className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-violet-600"
      />
    </button>
  );
}
