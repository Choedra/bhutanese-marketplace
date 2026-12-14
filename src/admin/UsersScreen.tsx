"use client";
import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { AdminPage } from "./AdminPage";
import {
  getUsers,
  getUserStats,
  getUserDetail,
  type UserRow,
} from "./usersApi";
import { useSession } from "@/src/session/useSession";
import { Alert, Avatar, Button, Card, Field, Sheet, Skeleton } from "@/src/ui";
import { LISTING_STATES } from "@/src/features/listing/constants/categories";
import { assetUrl } from "@/src/market/format";
const select =
  "min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm";
function stateName(code: string | null) {
  return LISTING_STATES.find((s) => s.code === code)?.name || "Not provided";
}
export function UsersScreen() {
  const { user } = useSession();
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState({
    q: "",
    state: "",
    accessType: "",
    status: "",
    page: 1,
  });
  const [selected, setSelected] = useState<UserRow | null>(null);
  const users = useQuery({
    queryKey: ["admin-users", user?.id, filters],
    queryFn: ({ signal }) => getUsers(filters, signal),
  });
  const stats = useQuery({
    queryKey: ["admin-user-states", user?.id],
    queryFn: ({ signal }) => getUserStats(signal),
  });
  function search(event: FormEvent) {
    event.preventDefault();
    setFilters((f) => ({ ...f, q: q.trim(), page: 1 }));
  }
  return (
    <AdminPage
      wide
      title="Users"
      description="Accounts, contact details and state statistics. Private contact details are visible here only to authorised admins."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Total accounts", stats.data?.total],
          ["Buyer accounts", stats.data?.buyers],
          ["Lister accounts", stats.data?.listers],
        ].map(([label, value]) => (
          <Card key={label as string}>
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-2 text-3xl font-semibold">
              {value === undefined ? "—" : value.toLocaleString()}
            </p>
          </Card>
        ))}
      </div>
      {stats.isError && <Alert tone="error">{stats.error.message}</Alert>}
      <Card className="space-y-4">
        <h2 className="font-semibold">Accounts by state and territory</h2>
        <p className="text-sm text-muted">
          A person with Buyer and Lister accounts counts as two accounts.
          Existing accounts without a saved state appear as Not provided.
        </p>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
          {stats.data?.states.map((s) => (
            <button
              key={s.state}
              type="button"
              onClick={() =>
                setFilters((f) => ({ ...f, state: s.state, page: 1 }))
              }
              className="rounded-lg border border-line p-3 text-left hover:bg-wash"
            >
              <div className="flex justify-between gap-2 text-sm font-medium">
                <span>{stateName(s.state)}</span>
                <span>{s.total}</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-wash">
                <div
                  className="h-full bg-primary"
                  style={{
                    width: `${stats.data?.total ? Math.max(s.total ? 2 : 0, (s.total / stats.data.total) * 100) : 0}%`,
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-muted">
                {s.buyers} Buyer · {s.listers} Lister
              </p>
            </button>
          ))}
        </div>
      </Card>
      <form
        onSubmit={search}
        className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4 [&>*]:min-w-0"
      >
        <Field
          label="Search accounts"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Name, email or mobile"
          maxLength={200}
        />
        <label className="grid min-w-0 gap-1.5 text-sm font-medium">
          State
          <select
            className={select}
            value={filters.state}
            onChange={(e) =>
              setFilters((f) => ({ ...f, state: e.target.value, page: 1 }))
            }
          >
            <option value="">All states</option>
            {LISTING_STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
            <option value="UNKNOWN">Not provided</option>
          </select>
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-medium">
          Account type
          <select
            className={select}
            value={filters.accessType}
            onChange={(e) =>
              setFilters((f) => ({ ...f, accessType: e.target.value, page: 1 }))
            }
          >
            <option value="">All types</option>
            <option value="BUYER">Buyer</option>
            <option value="LISTER">Lister</option>
          </select>
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-medium">
          Status
          <select
            className={select}
            value={filters.status}
            onChange={(e) =>
              setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))
            }
          >
            <option value="">All statuses</option>
            {[
              "PENDING_VERIFICATION",
              "ACTIVE",
              "LOCKED",
              "SUSPENDED",
              "DELETED",
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
          <Button type="submit">Search</Button>
          <Button
            variant="secondary"
            type="button"
            onClick={() => {
              setQ("");
              setFilters({
                q: "",
                state: "",
                accessType: "",
                status: "",
                page: 1,
              });
            }}
          >
            Reset
          </Button>
        </div>
      </form>
      {users.isPending && <Skeleton className="h-60 w-full" />}
      {users.isError && <Alert tone="error">{users.error.message}</Alert>}
      {users.data && (
        <>
          <p className="text-sm text-muted">
            {users.data.total} matching accounts
          </p>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-left text-sm">
              <thead className="bg-wash text-xs text-muted">
                <tr>
                  {[
                    "User",
                    "Type / status",
                    "State",
                    "Email",
                    "Mobile",
                    "Action",
                  ].map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.data.users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={`${u.firstName} ${u.lastName}`}
                          src={assetUrl(u.profileImageUrl)}
                        />
                        <span className="whitespace-nowrap font-medium">
                          {u.firstName} {u.lastName}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p>{u.accessType}</p>
                      <p className="mt-1 text-muted">{u.status}</p>
                    </td>
                    <td className="px-4 py-3">{u.state || "Not provided"}</td>
                    <td className="px-4 py-3">
                      <p>{u.email}</p>
                      {!u.showEmail && (
                        <p className="mt-1 text-xs text-muted">
                          Hidden publicly
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="whitespace-nowrap">{u.phoneNumber}</p>
                      {!u.showPhoneNumber && (
                        <p className="mt-1 text-xs text-muted">
                          Hidden publicly
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        variant="secondary"
                        onClick={() => setSelected(u)}
                      >
                        View details
                      </Button>
                    </td>
                  </tr>
                ))}
                {users.data.users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-muted">
                      No accounts match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between gap-3">
            <Button
              variant="secondary"
              disabled={filters.page === 1}
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
            >
              Previous
            </Button>
            <span className="text-sm text-muted">
              Page {filters.page} of {Math.max(1, users.data.totalPages)}
            </span>
            <Button
              variant="secondary"
              disabled={filters.page >= users.data.totalPages}
              onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
            >
              Next
            </Button>
          </div>
        </>
      )}
      {selected && (
        <UserDetails id={selected.id} onClose={() => setSelected(null)} />
      )}
    </AdminPage>
  );
}
function UserDetails({ id, onClose }: { id: string; onClose: () => void }) {
  const { user } = useSession();
  const detail = useQuery({
    queryKey: ["admin-user-detail", user?.id, id],
    queryFn: ({ signal }) => getUserDetail(id, signal),
  });
  const d = detail.data;
  const a = d?.account;
  return (
    <Sheet open onClose={onClose} title="Account details">
      {detail.isPending && <Skeleton className="h-64 w-full" />}
      {detail.isError && <Alert tone="error">{detail.error.message}</Alert>}
      {d && a && (
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <Avatar
              name={`${a.firstName} ${a.lastName}`}
              src={assetUrl(a.profileImageUrl)}
            />
            <h2 className="font-semibold">
              {a.firstName} {a.lastName}
            </h2>
          </div>
          <dl className="space-y-3 text-sm">
            {Object.entries({
              "Account ID": a.id,
              Email: a.email,
              Mobile: a.phoneNumber,
              State: stateName(a.state),
              "Account type": a.accessType,
              Status: a.status,
              Roles: d.roles.join(", ") || "None",
              Bio: d.bio || "Not provided",
              Location: d.location || "Not provided",
              Joined: new Date(a.createdAt).toLocaleString(),
              Updated: new Date(d.updatedAt).toLocaleString(),
              "Last login": d.lastLoginAt
                ? new Date(d.lastLoginAt).toLocaleString()
                : "Never",
              "Email verified": a.emailVerifiedAt
                ? new Date(a.emailVerifiedAt).toLocaleString()
                : "Not verified",
              "Phone verified": a.phoneVerifiedAt
                ? new Date(a.phoneVerifiedAt).toLocaleString()
                : "Not verified",
              "Public email": a.showEmail ? "Visible" : "Hidden",
              "Public mobile": a.showPhoneNumber ? "Visible" : "Hidden",
            }).map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-medium text-muted">{label}</dt>
                <dd className="mt-1 whitespace-pre-wrap break-words">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          {a.accessType === "LISTER" && (
            <Link
              href={`/listers/${id}`}
              className="inline-flex min-h-11 items-center font-semibold underline"
            >
              View public lister profile
            </Link>
          )}
        </div>
      )}
    </Sheet>
  );
}
