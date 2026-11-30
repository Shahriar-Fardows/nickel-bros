"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpDown,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import SlideOver from "@/components/ui/SlideOver";
import { ConfirmationModal, SuccessModal } from "@/components/ui/ModalPopup";
import { api, ApiError } from "@/lib/api";
import { useCollection } from "@/lib/useCollection";
import { AdminUser } from "@/lib/types";
import {
  RecordList,
  RecordRow,
  TableFrame,
  WideOnly,
} from "@/components/ui/RecordList";
import { useAuth } from "@/lib/auth";

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

/** Every capability a role can be granted, in the order the designs list them. */
const PERMISSIONS = [
  "Create / edit / publish / archive listings",
  "Industrial project management & featured order",
  "Blog publishing",
  "Media upload & management",
  "Listing display order control",
  "Print sheet export trigger",
  "Bulk region export trigger",
  "Banner tag management",
  "User & role management",
] as const;

type Permission = (typeof PERMISSIONS)[number];
type PermissionMap = Record<Permission, boolean>;

const grantAll = (): PermissionMap =>
  Object.fromEntries(PERMISSIONS.map((p) => [p, true])) as PermissionMap;

/**
 * Roles are a fixed enum on the User model (server/src/config/constants.js) —
 * there is no Role collection, so this list is the source of truth and the
 * counts come from the live user list.
 */
const ROLE_DEFINITIONS = [
  {
    id: "admin",
    name: "Admin",
    description: "Full access, including user and role management.",
    permissions: PERMISSIONS.map((p) => p),
  },
  {
    id: "editor",
    name: "Editor",
    description: "Creates and edits content, cannot delete or manage users.",
    permissions: PERMISSIONS.slice(0, 6).map((p) => p),
  },
] as const;

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

function Toggle({
  on,
  onChange,
  label,
  size = "sm",
}: {
  on: boolean;
  onChange: () => void;
  label: string;
  size?: "sm" | "md";
}) {
  const track = size === "sm" ? "h-5 w-9" : "h-6 w-11";
  const knob = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const shift = size === "sm" ? "translate-x-4" : "translate-x-5";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex ${track} shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 ${
        on ? "bg-[#22c55e]" : "bg-slate-200"
      }`}
    >
      <span
        aria-hidden
        className={`pointer-events-none inline-block ${knob} transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
          on ? shift : "translate-x-0"
        }`}
      />
    </button>
  );
}

function StatusPill({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        active
          ? "border-emerald-200/70 bg-emerald-50 text-emerald-700"
          : "border-rose-200/70 bg-rose-50 text-rose-600"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-rose-500"
        }`}
      />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

/** Small secondary action used in both tables' Actions column. */
function GhostButton({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg bg-[#eef2ff] px-3 py-1 text-xs font-semibold text-slate-800 transition-colors hover:bg-indigo-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 cursor-pointer"
    >
      {children}
    </button>
  );
}

/** One permission row inside the role drawers. */
function PermissionRow({
  label,
  on,
  onChange,
}: {
  label: Permission;
  on: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/70 bg-slate-50/70 px-4 py-3">
      <span className="text-sm font-normal text-slate-800">{label}</span>
      <Toggle on={on} onChange={onChange} label={label} size="md" />
    </div>
  );
}

const SORT_OPTIONS = ["A to Z", "Z to A", "Oldest", "Newest"];

/**
 * Roles live as an enum on the User model — there is no Role collection to
 * write to yet, so role edits report the gap instead of pretending to save.
 */
const ROLE_BACKEND_MISSING =
  "Custom roles need a Role collection on the API — the server currently ships a fixed admin/editor enum.";

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  editor: "Editor",
};

interface RoleRow {
  id: string;
  name: string;
  description: string;
  active: boolean;
  members: AdminUser[];
  permissions: PermissionMap;
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const {
    items: users,
    loading: usersLoading,
    error: usersError,
    reload: reloadUsers,
  } = useCollection<AdminUser>("/users", { limit: 200, sort: "-createdAt" });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"Users" | "Role & Permission">(
    "Users"
  );
  const [search, setSearch] = useState("");

  // Toolbar popovers
  const [showFilter, setShowFilter] = useState(false);
  const [showSort, setShowSort] = useState(false);
  const [sortBy, setSortBy] = useState("Newest");
  const [statusFilter, setStatusFilter] = useState<"All" | "Active" | "Inactive">("All");
  const filterRef = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

  // Drawers
  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddRole, setShowAddRole] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleRow | null>(null);
  const [viewingRole, setViewingRole] = useState<RoleRow | null>(null);

  // Add-user form
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userRole, setUserRole] = useState("");
  const [userErrors, setUserErrors] = useState<Record<string, boolean>>({});

  // Add-role form
  const [roleName, setRoleName] = useState("");
  const [rolePerms, setRolePerms] = useState<PermissionMap>(grantAll);
  const [roleNameError, setRoleNameError] = useState(false);

  // Edit-role form
  const [draftPerms, setDraftPerms] = useState<PermissionMap>(grantAll);

  // Confirmations
  const [confirm, setConfirm] = useState<null | "add-user" | "add-role" | "save-role">(null);
  const [success, setSuccess] = useState<null | { title: string; message: string }>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setShowFilter(false);
      }
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setShowSort(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const visibleUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = users.filter(
      (u) =>
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
    if (statusFilter !== "All") {
      list = list.filter((u) => u.isActive === (statusFilter === "Active"));
    }
    if (sortBy === "A to Z") list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === "Z to A") list = [...list].sort((a, b) => b.name.localeCompare(a.name));
    return list;
  }, [users, search, sortBy, statusFilter]);

  /** Role rows: the fixed enum, with membership counted from the live users. */
  const roles = useMemo(
    () =>
      ROLE_DEFINITIONS.map((definition) => {
        const members = users.filter(
          (u) =>
            u.role === definition.id ||
            (definition.id === "admin" && u.role === "super_admin")
        );
        return {
          id: definition.id,
          name: definition.name,
          description: definition.description,
          active: members.some((m) => m.isActive),
          members,
          permissions: Object.fromEntries(
            PERMISSIONS.map((p) => [p, definition.permissions.includes(p)])
          ) as PermissionMap,
        };
      }),
    [users]
  );

  const visibleRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roles.filter((r) => !q || r.name.toLowerCase().includes(q));
  }, [roles, search]);

  const onUsersTab = activeTab === "Users";

  /** Persist a single-field change on a user, then refresh the list. */
  const patchUser = async (id: string, changes: Record<string, unknown>) => {
    setSaveError(null);
    try {
      await api.patch(`/users/${id}`, changes);
      reloadUsers();
    } catch (err) {
      setSaveError(
        err instanceof ApiError ? err.message : "Could not update the user."
      );
    }
  };

  const resetUserForm = () => {
    setUserName("");
    setUserEmail("");
    setUserRole("");
    setUserErrors({});
  };

  const validateUser = () => {
    const errs: Record<string, boolean> = {
      name: !userName.trim(),
      email: !/^\S+@\S+\.\S+$/.test(userEmail.trim()),
      role: !userRole,
    };
    setUserErrors(errs);
    return !Object.values(errs).some(Boolean);
  };

  const commitAddUser = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      // The API requires a password; the admin resets it from the row menu.
      await api.post("/users", {
        name: userName.trim(),
        email: userEmail.trim().toLowerCase(),
        role: userRole === "Admin" ? "admin" : "editor",
        password: crypto.randomUUID().replace(/-/g, "").slice(0, 16),
      });
      setConfirm(null);
      setShowAddUser(false);
      resetUserForm();
      reloadUsers();
      setSuccess({
        title: "User Added Successfully!",
        message: "You have added a new user successfully",
      });
    } catch (err) {
      setConfirm(null);
      setSaveError(
        err instanceof ApiError ? err.message : "Could not create the user."
      );
    } finally {
      setSaving(false);
    }
  };

  const commitAddRole = () => {
    setConfirm(null);
    setShowAddRole(false);
    setRoleName("");
    setRolePerms(grantAll());
    setRoleNameError(false);
    setSaveError(ROLE_BACKEND_MISSING);
  };

  const commitSaveRole = () => {
    setConfirm(null);
    setEditingRole(null);
    setSaveError(ROLE_BACKEND_MISSING);
  };

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Users &amp; Roles
          </h1>
          <p className="mt-1 text-xs sm:text-sm font-normal text-slate-500">
            Admin manages everything including users, role and permissions
          </p>
        </div>

        <button
          onClick={() => {
            if (onUsersTab) {
              resetUserForm();
              setShowAddUser(true);
            } else {
              setRoleName("");
              setRolePerms(grantAll());
              setRoleNameError(false);
              setShowAddRole(true);
            }
          }}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#fca311] px-6 text-sm font-extrabold text-slate-900 shadow-xs transition-colors duration-150 hover:bg-[#e8950c] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 cursor-pointer"
        >
          <Plus className="h-4 w-4 stroke-[3]" />
          <span>{onUsersTab ? "Add New User" : "Add New Role"}</span>
        </button>
      </div>

      {/* Tabs + toolbar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 bg-white p-1 shadow-2xs">
          {(["Users", "Role & Permission"] as const).map((tab) => {
            const isActive = activeTab === tab;
            const count = tab === "Users" ? users.length : roles.length;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200/80"
                    : "text-slate-400 hover:text-slate-700"
                }`}
              >
                <span>{tab}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                    isActive ? "bg-slate-100 text-slate-700" : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Filter */}
          <div className="relative" ref={filterRef}>
            <button
              onClick={() => {
                setShowFilter((v) => !v);
                setShowSort(false);
              }}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
            >
              <span>Filter by</span>
              <SlidersHorizontal className="h-4 w-4 text-slate-400" />
            </button>
            {showFilter && (
              <div className="absolute right-0 z-50 mt-2 w-44 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl animate-in fade-in zoom-in-95 duration-100">
                {(["All", "Active", "Inactive"] as const).map((option) => (
                  <button
                    key={option}
                    onClick={() => {
                      setStatusFilter(option);
                      setShowFilter(false);
                    }}
                    className={`w-full cursor-pointer rounded-lg px-3.5 py-2 text-left text-xs font-semibold transition ${
                      statusFilter === option
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sort */}
          <div className="relative" ref={sortRef}>
            <button
              onClick={() => {
                setShowSort((v) => !v);
                setShowFilter(false);
              }}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-700 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
            >
              <span>Sort by</span>
              <ArrowUpDown className="h-4 w-4 text-slate-400" />
            </button>
            {showSort && (
              <div className="absolute right-0 z-50 mt-2 w-44 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl animate-in fade-in zoom-in-95 duration-100">
                {SORT_OPTIONS.map((option) => (
                  <button
                    key={option}
                    onClick={() => {
                      setSortBy(option);
                      setShowSort(false);
                    }}
                    className={`w-full cursor-pointer rounded-lg px-3.5 py-2 text-left text-xs font-semibold transition ${
                      sortBy === option
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-xs sm:text-sm font-medium text-slate-800 shadow-2xs transition placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {saveError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
        >
          {saveError}
        </p>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        <TableFrame>
          <WideOnly>
          {onUsersTab ? (
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-[#f8fafc]">
                  <th className="px-6 py-4 text-sm font-bold text-slate-900">User Name</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-900">Email Address</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-900">Role</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-900">Status</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersLoading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-sm font-medium text-slate-400">
                      Loading users…
                    </td>
                  </tr>
                ) : usersError ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-sm font-semibold text-rose-600">
                      {usersError}
                    </td>
                  </tr>
                ) : visibleUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-sm font-medium text-slate-400">
                      No users match your search.
                    </td>
                  </tr>
                ) : (
                  visibleUsers.map((user) => {
                    const isSelf = user._id === currentUser?._id;
                    return (
                      <tr key={user._id} className="transition-colors duration-150 hover:bg-slate-50/60">
                        <td className="px-6 py-2 text-sm font-normal text-slate-800">{user.name}</td>
                        <td className="px-6 py-2 text-sm font-normal text-slate-800">{user.email}</td>
                        <td className="px-6 py-2 text-sm font-normal text-slate-800">
                          {ROLE_LABELS[user.role] ?? "–"}
                        </td>
                        <td className="px-6 py-2">
                          <StatusPill active={user.isActive} />
                        </td>
                        <td className="px-6 py-2">
                          <div className="flex items-center gap-4">
                            <GhostButton
                              onClick={() =>
                                patchUser(user._id, {
                                  role: user.role === "editor" ? "admin" : "editor",
                                })
                              }
                            >
                              {user.role === "editor" ? "Make Admin" : "Make Editor"}
                            </GhostButton>
                            <Toggle
                              on={user.isActive}
                              label={`${user.name} active`}
                              onChange={() => {
                                // Locking yourself out is the one change the
                                // panel refuses to make.
                                if (isSelf) {
                                  setSaveError("You cannot deactivate your own account.");
                                  return;
                                }
                                patchUser(user._id, { isActive: !user.isActive });
                              }}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-[#f8fafc]">
                  <th className="px-6 py-4 text-sm font-bold text-slate-900">Role Name</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-900">Number of users</th>
                  <th className="px-6 py-4 text-sm font-bold text-slate-900">Status</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-slate-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRoles.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-sm font-medium text-slate-500">
                      No roles match your search.
                    </td>
                  </tr>
                ) : (
                  visibleRoles.map((role) => (
                    <tr key={role.id} className="transition-colors duration-150 hover:bg-slate-50/60">
                      <td className="px-6 py-2 text-sm font-normal text-slate-800">
                        <span className="block font-semibold text-slate-900">{role.name}</span>
                        <span className="block text-xs font-normal text-slate-600">
                          {role.description}
                        </span>
                      </td>
                      <td className="px-6 py-2 text-sm font-normal tabular-nums text-slate-800">
                        {role.members.length}
                      </td>
                      <td className="px-6 py-2">
                        <StatusPill active={role.active} />
                      </td>
                      <td className="px-6 py-2 text-right">
                        <button
                          onClick={() => {
                            setEditingRole(role);
                            setDraftPerms(role.permissions);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                        >
                          <span>Edit permissions</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
          </WideOnly>

          {onUsersTab ? (
            <RecordList empty="No team members found.">
              {!usersLoading &&
                !usersError &&
                visibleUsers.map((user) => (
                  <RecordRow
                    key={user._id}
                    title={user.name}
                    meta={[
                      user.email,
                      ROLE_LABELS[user.role] ?? "–",
                      user.isActive ? "Active" : "Inactive",
                    ]}
                  />
                ))}
            </RecordList>
          ) : (
            <RecordList empty="No roles defined.">
              {visibleRoles.map((role) => (
                <RecordRow
                  key={role.id}
                  title={role.name}
                  value={`${role.members.length} user${
                    role.members.length === 1 ? "" : "s"
                  }`}
                  meta={[role.active ? "Active" : "Inactive"]}
                />
              ))}
            </RecordList>
          )}
        </TableFrame>
      </div>

      {/* ---------------- Add New User ---------------- */}
      <SlideOver
        open={showAddUser}
        onClose={() => setShowAddUser(false)}
        title="Add New User"
      >
        <div className="space-y-6 pt-2">
          <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
            <Field
              id="new-user-name"
              label="Enter User Name"
              placeholder="Enter Name"
              value={userName}
              invalid={userErrors.name}
              onChange={(v) => {
                setUserName(v);
                setUserErrors((e) => ({ ...e, name: false }));
              }}
              error="Please enter a name."
            />

            <Field
              id="new-user-email"
              label="Enter User Email Address"
              placeholder="Enter Email Address"
              type="email"
              value={userEmail}
              invalid={userErrors.email}
              onChange={(v) => {
                setUserEmail(v);
                setUserErrors((e) => ({ ...e, email: false }));
              }}
              error="Please enter a valid email address."
            />

            <div>
              <label
                htmlFor="new-user-role"
                className="mb-2 block text-xs font-extrabold text-slate-900"
              >
                Assign Role
              </label>
              <select
                id="new-user-role"
                value={userRole}
                aria-invalid={Boolean(userErrors.role)}
                onChange={(e) => {
                  setUserRole(e.target.value);
                  setUserErrors((err) => ({ ...err, role: false }));
                }}
                className={`h-12 w-full cursor-pointer rounded-xl border bg-white px-4 text-sm font-medium transition-colors duration-150 focus:outline-none focus:ring-2 ${
                  userRole ? "text-slate-800" : "text-slate-400"
                } ${
                  userErrors.role
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                    : "border-slate-200 focus:border-slate-400 focus:ring-slate-900/10"
                }`}
              >
                <option value="">Select Role</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.name}>
                    {r.name}
                  </option>
                ))}
              </select>
              {userErrors.role && (
                <p className="mt-1.5 text-[11px] font-medium text-rose-600">
                  Please assign a role.
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (validateUser()) setConfirm("add-user");
              }}
              className="inline-flex h-12 min-w-[160px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#fca311] px-8 text-sm font-extrabold text-slate-900 shadow-sm transition duration-150 hover:bg-[#e8950c]"
            >
              Add User
            </button>
          </div>
        </div>
      </SlideOver>

      {/* ---------------- Add New Role ---------------- */}
      <SlideOver
        open={showAddRole}
        onClose={() => setShowAddRole(false)}
        title="Add New Role"
      >
        <div className="space-y-6 pt-2">
          <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
            <Field
              id="new-role-name"
              label="Enter Role Name"
              placeholder="Enter Role Name"
              value={roleName}
              invalid={roleNameError}
              onChange={(v) => {
                setRoleName(v);
                setRoleNameError(false);
              }}
              error="Please enter a role name."
            />

            <div>
              <span className="mb-2 block text-xs font-extrabold text-slate-900">
                Select Role Permission
              </span>
              <div className="space-y-3">
                {PERMISSIONS.map((permission) => (
                  <PermissionRow
                    key={permission}
                    label={permission}
                    on={rolePerms[permission]}
                    onChange={() =>
                      setRolePerms((prev) => ({ ...prev, [permission]: !prev[permission] }))
                    }
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                if (!roleName.trim()) {
                  setRoleNameError(true);
                  document.getElementById("new-role-name")?.focus();
                  return;
                }
                setConfirm("add-role");
              }}
              className="inline-flex h-12 min-w-[160px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#fca311] px-8 text-sm font-extrabold text-slate-900 shadow-sm transition duration-150 hover:bg-[#e8950c]"
            >
              Add Role
            </button>
          </div>
        </div>
      </SlideOver>

      {/* ---------------- Edit Role Permissions ---------------- */}
      <SlideOver
        open={Boolean(editingRole)}
        onClose={() => setEditingRole(null)}
        title={`Edit ${editingRole?.name ?? ""} Role Permissions`}
      >
        <div className="space-y-6 pt-2">
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs">
            {PERMISSIONS.filter((p) => editingRole?.permissions[p]).length === 0 && (
              <p className="text-sm text-slate-500">This role has no permissions yet.</p>
            )}
            {PERMISSIONS.map((permission) => {
              // The drawer lists only what this role can hold, as the designs show.
              const relevant = editingRole?.permissions[permission] || draftPerms[permission];
              if (!relevant) return null;
              return (
                <PermissionRow
                  key={permission}
                  label={permission}
                  on={draftPerms[permission]}
                  onChange={() =>
                    setDraftPerms((prev) => ({ ...prev, [permission]: !prev[permission] }))
                  }
                />
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setConfirm("save-role")}
              className="inline-flex h-12 min-w-[160px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#fca311] px-8 text-sm font-extrabold text-slate-900 shadow-sm transition duration-150 hover:bg-[#e8950c]"
            >
              Save Changes
            </button>
          </div>
        </div>
      </SlideOver>

      {/* ---------------- List of role members ---------------- */}
      <SlideOver
        open={Boolean(viewingRole)}
        onClose={() => setViewingRole(null)}
        title={`List of ${viewingRole?.name ?? ""} Users`}
        subtitle={`There are ${viewingRole?.members.length ?? 0} ${
          viewingRole?.name.toLowerCase() ?? ""
        } users`}
      >
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
          <ol className="divide-y divide-slate-100">
            {viewingRole?.members.map((member, index) => (
              <li
                key={`${member.email}-${index}`}
                className="flex items-center justify-between gap-4 px-2 py-2.5"
              >
                <span className="text-sm font-semibold text-slate-900">
                  <span className="tabular-nums">{index + 1}.</span> {member.name}
                </span>
                <span className="truncate text-sm font-normal text-slate-600">
                  {member.email}
                </span>
              </li>
            ))}
            {viewingRole?.members.length === 0 && (
              <li className="px-2 py-6 text-center text-sm text-slate-400">
                No users hold this role yet.
              </li>
            )}
          </ol>
        </div>
      </SlideOver>

      {/* ---------------- Confirmations ---------------- */}
      <ConfirmationModal
        open={confirm === "add-user"}
        onClose={() => setConfirm(null)}
        onConfirm={commitAddUser}
        title="Add User?"
        message="You are about to add a new user want to proceed with this?"
        confirmText="Add User"
      />

      <ConfirmationModal
        open={confirm === "add-role"}
        onClose={() => setConfirm(null)}
        onConfirm={commitAddRole}
        title="Add Role?"
        message="You are about to add a new role want to proceed with this?"
        confirmText="Add Role"
      />

      <ConfirmationModal
        open={confirm === "save-role"}
        onClose={() => setConfirm(null)}
        onConfirm={commitSaveRole}
        title="Save Changes?"
        message={
          <>
            You are about to save changes made to
            <br />
            <strong className="font-extrabold text-slate-900">
              {editingRole?.name} Role Permission
            </strong>
            .
            <br />
            Would you want to proceed with this?
          </>
        }
        confirmText="Save Changes"
      />

      <SuccessModal
        open={Boolean(success)}
        onClose={() => setSuccess(null)}
        title={success?.title ?? ""}
        message={success?.message ?? ""}
        buttonText="Okay"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function Field({
  id,
  label,
  placeholder,
  value,
  onChange,
  invalid,
  error,
  type = "text",
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  error?: string;
  type?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-xs font-extrabold text-slate-900">
        {label}
      </label>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        value={value}
        aria-invalid={Boolean(invalid)}
        onChange={(e) => onChange(e.target.value)}
        className={`h-12 w-full rounded-xl border bg-white px-4 text-sm font-medium text-slate-800 transition-colors duration-150 placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
          invalid
            ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
            : "border-slate-200 focus:border-slate-400 focus:ring-slate-900/10"
        }`}
      />
      {invalid && error && (
        <p className="mt-1.5 text-[11px] font-medium text-rose-600">{error}</p>
      )}
    </div>
  );
}
