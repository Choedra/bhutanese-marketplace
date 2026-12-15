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
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  Field,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  Skeleton,
} from "@/src/ui";
import { StatusBadge } from "./Queue";
import { ACCOUNT_STATES, accountStateName } from "@/src/features/listing/constants/categories";
import { assetUrl } from "@/src/market/format";
// Radix Select does not allow an empty value, so "all" stands for no filter.
const ALL = "ALL";
const STATUSES = ["PENDING_VERIFICATION", "ACTIVE", "LOCKED", "SUSPENDED", "DELETED"];
const accountType = (type: string) => (type === "LISTER" ? "Lister" : "Buyer");
const readable = (value: string) =>
  value.charAt(0) + value.slice(1).replaceAll("_", " ").toLowerCase();
const dateTime = (value: string) =>
  new Date(value).toLocaleString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<[value: string, label: string]>;
}) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm font-medium">
      {label}
      <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? "" : v)}>
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(([v, text]) => (
            <SelectItem key={v} value={v}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}
function stateName(code: string | null) {
  return accountStateName(code) || "Not provided";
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
        <h2 className="font-semibold">Accounts by state, territory and Outside Australia</h2>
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
        <FilterSelect
          label="State"
          value={filters.state}
          onChange={(state) => setFilters((f) => ({ ...f, state, page: 1 }))}
          options={[
            [ALL, "All states"],
            ...ACCOUNT_STATES.map((st): [string, string] => [st.code, st.name]),
            ["UNKNOWN", "Not provided"],
          ]}
        />
        <FilterSelect
          label="Account type"
          value={filters.accessType}
          onChange={(accessType) => setFilters((f) => ({ ...f, accessType, page: 1 }))}
          options={[
            [ALL, "All types"],
            ["BUYER", "Buyer"],
            ["LISTER", "Lister"],
          ]}
        />
        <FilterSelect
          label="Status"
          value={filters.status}
          onChange={(status) => setFilters((f) => ({ ...f, status, page: 1 }))}
          options={[[ALL, "All statuses"], ...STATUSES.map((st): [string, string] => [st, readable(st)])]}
        />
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
                  {["User", "Type / status", "State", "Contact"].map((h) => (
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
                        <button
                          type="button"
                          onClick={() => setSelected(u)}
                          className="min-h-11 text-left font-medium underline-offset-4 hover:underline"
                        >
                          {u.firstName} {u.lastName}
                          <span className="sr-only">, view details</span>
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5 whitespace-nowrap">
                        <Badge>{accountType(u.accessType)}</Badge>
                        <StatusBadge status={u.status} />
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">{u.state === "OUTSIDE" ? "Outside Australia" : u.state || "Not provided"}</td>
                    <td className="px-4 py-3">
                      <p className="[overflow-wrap:anywhere]">{u.email}</p>
                      <p className="mt-1 whitespace-nowrap text-muted">{u.phoneNumber ?? "No mobile"}</p>
                      {(!u.showEmail || !u.showPhoneNumber) && (
                        <p className="mt-1 text-xs text-faint">
                          {!u.showEmail && !u.showPhoneNumber
                            ? "Email and mobile hidden publicly"
                            : !u.showEmail
                              ? "Email hidden publicly"
                              : "Mobile hidden publicly"}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
                {users.data.users.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-muted">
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
              "Account type": accountType(a.accessType),
              Status: readable(a.status),
              Roles: d.roles.join(", ") || "None",
              Bio: d.bio || "Not provided",
              Location: d.location || "Not provided",
              Joined: dateTime(a.createdAt),
              Updated: dateTime(d.updatedAt),
              "Last login": d.lastLoginAt
                ? dateTime(d.lastLoginAt)
                : "Never",
              "Email verified": a.emailVerifiedAt
                ? dateTime(a.emailVerifiedAt)
                : "Not verified",
              "Phone verified": a.phoneVerifiedAt
                ? dateTime(a.phoneVerifiedAt)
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
